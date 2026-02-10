import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * AI-Driven Contractor Matching and Scoring
 */

export interface ContractorMatch {
  contractor_id: string;
  contractor_name: string;
  match_score: number;
  location_score: number;
  expertise_score: number;
  availability_score: number;
  rating_score: number;
  reasoning: string;
  available_slots: any[];
}

/**
 * Get AI-matched contractors for a damage assessment
 */
export async function getAIMatchedContractors(
  assessmentId: string,
  customerLocation: { lat: number; lon: number },
  limit: number = 5,
): Promise<ContractorMatch[]> {
  try {
    const { data: assessment, error: assessError } = await supabaseAdmin
      .from("damage_assessments")
      .select("*")
      .eq("id", assessmentId)
      .single();

    if (assessError) throw assessError;

    return getAIMatchedContractorsByParams(
      customerLocation,
      assessment.damage_type,
      assessment.severity,
      limit,
      assessmentId,
    );
  } catch (error) {
    console.error("[ai-matching] ❌ Error matching contractors:", error);
    return [];
  }
}

/**
 * Get AI-matched contractors by location and damage params (no assessment row required)
 */
export async function getAIMatchedContractorsByParams(
  customerLocation: { lat: number; lon: number },
  damageType: string,
  severity: string = "medium",
  limit: number = 5,
  assessmentId?: string | null,
): Promise<ContractorMatch[]> {
  try {
    console.log(
      "[ai-matching] 🤖 AI scoring contractors for:",
      damageType,
      severity,
      "at",
      customerLocation,
    );

    const { data: contractors, error: contractorError } = await supabaseAdmin
      .from("contractor_profiles")
      .select(
        `
        user_id,
        rating,
        total_jobs,
        completed_jobs,
        latitude,
        longitude,
        plumbing_role,
        users (
          id,
          name,
          email,
          phone
        )
      `,
      )
      .eq("status", "available")
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    if (contractorError) throw contractorError;

    if (!contractors || contractors.length === 0) {
      console.warn("[ai-matching] ⚠️ No available contractors found");
      return [];
    }

    const assessment = { damage_type: damageType, severity };

    const scoredContractors = await Promise.all(
      contractors.map((contractor: any) =>
        scoreContractor(
          contractor,
          assessment,
          customerLocation,
          assessmentId || "",
        ),
      ),
    );

    const sorted = scoredContractors
      .filter((c) => c !== null)
      .sort((a, b) => b!.match_score - a!.match_score)
      .slice(0, limit);

    console.log(`[ai-matching] ✅ Found ${sorted.length} AI-matched contractors`);
    return sorted.filter((c) => c !== null) as ContractorMatch[];
  } catch (error) {
    console.error("[ai-matching] ❌ Error matching contractors:", error);
    return [];
  }
}

/**
 * Score individual contractor using AI
 */
async function scoreContractor(
  contractor: any,
  assessment: any,
  customerLocation: { lat: number; lon: number },
  assessmentId: string,
): Promise<ContractorMatch | null> {
  try {
    // Calculate location score (based on distance)
    const distance = calculateDistance(
      customerLocation.lat,
      customerLocation.lon,
      contractor.latitude || 0,
      contractor.longitude || 0,
    );

    const locationScore = Math.max(0, 1 - distance / 50); // 50km radius

    // Calculate rating score
    const ratingScore = (contractor.rating || 0) / 5;

    // Calculate expertise score using AI
    const completionRate =
      contractor.total_jobs > 0
        ? contractor.completed_jobs / contractor.total_jobs
        : 0;

    const gptResponse = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "user",
          content: `Rate this contractor's expertise match for the following damage assessment on a scale of 0-1:
          
Damage Type: ${assessment.damage_type}
Severity: ${assessment.severity}
Contractor Specialties: ${contractor.plumbing_role || "general"}
Completion Rate: ${(completionRate * 100).toFixed(1)}%
Past Reviews: ${contractor.rating || "No rating"}

Provide a JSON response with:
{
  "expertise_score": 0-1,
  "reasoning": "brief explanation"
}`,
        },
      ],
      max_tokens: 200,
    });

    const scoreData = JSON.parse(
      gptResponse.choices[0].message.content || '{"expertise_score": 0.5}',
    );

    // Get availability
    const availability = await getContractorAvailability(contractor.user_id);
    const availabilityScore = availability.length > 0 ? 1 : 0.3;

    // Calculate final match score
    const weights = {
      location: 0.25,
      expertise: 0.35,
      availability: 0.15,
      rating: 0.25,
    };

    const matchScore =
      locationScore * weights.location +
      scoreData.expertise_score * weights.expertise +
      availabilityScore * weights.availability +
      ratingScore * weights.rating;

    if (assessmentId) {
      await supabaseAdmin.from("contractor_match_scores").insert({
        assessment_id: assessmentId,
        contractor_id: contractor.user_id,
        match_score: matchScore,
        location_score: locationScore,
        expertise_score: scoreData.expertise_score,
        availability_score: availabilityScore,
        rating_score: ratingScore,
        historical_match_score: completionRate,
        ranking: 0,
      });
    }

    return {
      contractor_id: contractor.user_id,
      contractor_name: contractor.users?.name || "Unknown",
      match_score: matchScore,
      location_score: locationScore,
      expertise_score: scoreData.expertise_score,
      availability_score: availabilityScore,
      rating_score: ratingScore,
      reasoning: scoreData.reasoning,
      available_slots: availability,
    };
  } catch (error) {
    console.error("[ai-matching] Error scoring contractor:", error);
    return null;
  }
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Get available time slots for a contractor
 */
async function getContractorAvailability(contractorId: string): Promise<any[]> {
  try {
    // Query contractor's appointment_slots
    const { data: contractor, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("appointment_slots")
      .eq("user_id", contractorId)
      .single();

    if (error) throw error;

    // Parse and filter available slots (future slots only)
    const now = new Date();
    const slots = (contractor?.appointment_slots || []).filter(
      (slot: any) => new Date(slot.time) > now && slot.available,
    );

    return slots;
  } catch (error) {
    console.error("[ai-matching] Error fetching availability:", error);
    return [];
  }
}

/**
 * Auto-book appointment with matched contractor
 */
export async function autoBookAppointment(
  homeownerId: string,
  contractorId: string,
  reportId: string,
  preferredTime?: Date,
): Promise<string | null> {
  try {
    console.log("[ai-matching] 📅 Auto-booking appointment...");

    // Get available slots
    const slots = await getContractorAvailability(contractorId);
    if (slots.length === 0) {
      console.warn("[ai-matching] ⚠️ No available slots");
      return null;
    }

    // Use preferred time if provided, otherwise use first available
    let selectedSlot = slots[0];
    if (preferredTime) {
      selectedSlot =
        slots.find((s) => new Date(s.time) >= preferredTime) || slots[0];
    }

    // Create booking
    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .insert({
        homeowner_id: homeownerId,
        contractor_id: contractorId,
        report_id: reportId,
        appointment_time: selectedSlot.time,
        status: "accepted",
      })
      .select("id")
      .single();

    if (error) throw error;

    console.log(
      "[ai-matching] ✅ Appointment booked:",
      booking.id,
      "at",
      selectedSlot.time,
    );
    return booking.id;
  } catch (error) {
    console.error("[ai-matching] ❌ Error auto-booking appointment:", error);
    return null;
  }
}
