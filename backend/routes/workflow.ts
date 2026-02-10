import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";
import Stripe from "stripe";
import { analyzeWithOpenAI } from "../services/openaiService";
import OpenAI from "openai";

interface AuthRequest extends Request {
  auth?: {
    userId: string;
  };
}

const router = Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-06-20" as any,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

// ==================== DASHBOARD & CONTRACTOR ENDPOINTS ====================

// Get nearby contractors with realtime status (for dashboard)
router.post("/nearby", async (req: AuthRequest, res: Response) => {
  try {
    const { latitude, longitude, radius = 50 } = req.body;

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: "Latitude and longitude required" });
    }

    // Query nearby contractors using Supabase function
    const { data: contractors, error } = await supabaseAdmin.rpc(
      "get_nearby_contractors",
      {
        user_lat: latitude,
        user_lng: longitude,
        radius_km: radius,
      },
    );

    if (error) throw error;

    return res.json({
      success: true,
      contractors: contractors || [],
      totalFound: contractors?.length || 0,
    });
  } catch (error: any) {
    console.error("Get nearby contractors error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update contractor location (for realtime tracking)
router.put("/location", async (req: AuthRequest, res: Response) => {
  try {
    const { userId, latitude, longitude } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({ error: "Latitude and longitude required" });
    }

    // Update contractor profile with current location
    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        current_location: {
          lat: latitude,
          lng: longitude,
          timestamp: new Date().toISOString(),
        },
      })
      .eq("user_id", userId || auth.userId)
      .select();

    if (error) throw error;

    return res.json({
      success: true,
      location: data?.[0]?.current_location,
    });
  } catch (error: any) {
    console.error("Update location error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update contractor status (available/offline/on-site)
router.put("/status", async (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!["available", "offline", "on_site"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    // Get user ID from clerk user ID
    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("clerk_user_id", auth.userId)
      .single();

    if (userError) throw userError;

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({ status })
      .eq("user_id", user.id)
      .select();

    if (error) throw error;

    return res.json({
      success: true,
      status: data?.[0]?.status,
    });
  } catch (error: any) {
    console.error("Update status error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== BOOKING & QUOTE ENDPOINTS ====================

// Request quote from contractor
router.post("/quote", async (req: AuthRequest, res: Response) => {
  try {
    const { reportId, contractorId, insuranceSelected } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get homeowner from user
    const { data: homeowner, error: homeownerError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("clerk_user_id", auth.userId)
      .single();

    if (homeownerError) throw homeownerError;

    // Get report details for context
    const { data: report, error: reportError } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("id", reportId)
      .single();

    if (reportError) throw reportError;

    // Get contractor details
    const { data: contractor, error: contractorError } = await supabaseAdmin
      .from("contractor_profiles")
      .select("*, user:users(id, name, email)")
      .eq("user_id", contractorId)
      .single();

    if (contractorError) throw contractorError;

    // Generate quote using AI (estimate based on diagnosis)
    const quoteAmount = report.price_calc?.total_estimate || 2500;

    // Create booking with quote
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .insert({
        homeowner_id: homeowner.id,
        contractor_id: contractorId,
        report_id: reportId,
        status: "requested",
        insurance_selected: insuranceSelected || false,
        quote_amount: quoteAmount,
        quote_data: {
          estimate_from_report: report.price_calc,
          contractor_name: contractor.user.name,
          requested_at: new Date().toISOString(),
        },
      })
      .select();

    if (bookingError) throw bookingError;

    // Send realtime notification to contractor
    // (subscribed via Supabase realtime channel)

    return res.json({
      success: true,
      booking: booking?.[0],
      quoteAmount,
    });
  } catch (error: any) {
    console.error("Quote request error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Accept/update booking
router.put("/:bookingId", async (req: AuthRequest, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { status, appointmentSlot, notes } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Update booking
    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .update({
        status,
        appointment_slot: appointmentSlot,
        ...(notes && {
          contractor_notes: notes,
        }),
      })
      .eq("id", bookingId)
      .select();

    if (error) throw error;

    return res.json({
      success: true,
      booking: booking?.[0],
    });
  } catch (error: any) {
    console.error("Update booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get booking details with tracking info
router.get("/:bookingId", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .select(
        `
        *,
        homeowner:users!homeowner_id(id, name, phone, address),
        contractor:contractor_profiles!contractor_id(
          user_id,
          status,
          current_location,
          rating,
          total_jobs,
          user:users(id, name, phone, email)
        ),
        report:reports(id, ai_analysis, price_calc)
      `,
      )
      .eq("id", bookingId)
      .single();

    if (error) throw error;

    return res.json({
      success: true,
      booking,
    });
  } catch (error: any) {
    console.error("Get booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== PAYMENT ENDPOINTS ====================

// Create Stripe payment intent
router.post("/intent", async (req: AuthRequest, res: Response) => {
  try {
    const { bookingId, amount } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get booking details
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .single();

    if (bookingError) throw bookingError;

    // Create Stripe intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to cents
      currency: "zar",
      metadata: {
        bookingId,
        homeownerId: booking.homeowner_id,
        contractorId: booking.contractor_id,
      },
    });

    return res.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      intentId: paymentIntent.id,
    });
  } catch (error: any) {
    console.error("Create payment intent error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Confirm payment and update booking
router.post("/confirm", async (req: AuthRequest, res: Response) => {
  try {
    const { bookingId, intentId } = req.body;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Verify payment intent succeeded
    const intent = await stripe.paymentIntents.retrieve(intentId);

    if (intent.status !== "succeeded") {
      return res.status(400).json({ error: "Payment not successful" });
    }

    // Get booking details
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .single();

    if (bookingError) throw bookingError;

    // Get homeowner user
    const { data: homeowner, error: homeownerError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("clerk_user_id", auth.userId)
      .single();

    if (homeownerError) throw homeownerError;

    // Create payment record
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("payments")
      .insert({
        booking_id: bookingId,
        user_id: homeowner.id,
        contractor_id: booking.contractor_id,
        stripe_intent_id: intentId,
        amount_cents: intent.amount,
        currency: intent.currency,
        status: "succeeded",
        payment_method:
          typeof intent.payment_method === "object" &&
          intent.payment_method?.type
            ? intent.payment_method.type
            : null,
      })
      .select();

    if (paymentError) throw paymentError;

    // Update booking payment status
    await supabaseAdmin
      .from("bookings")
      .update({ payment_status: "paid" })
      .eq("id", bookingId);

    return res.json({
      success: true,
      payment: payment?.[0],
    });
  } catch (error: any) {
    console.error("Confirm payment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get payment history (for both homeowners and contractors)
router.get("/history/:role", async (req: AuthRequest, res: Response) => {
  try {
    const { role } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const auth = req.auth;

    if (!auth?.userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    // Get user ID from clerk user ID
    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("clerk_user_id", auth.userId)
      .single();

    if (userError) throw userError;

    // Query payment history based on role
    let query = supabaseAdmin
      .from("payments")
      .select(
        `
        *,
        booking:bookings(id, status, appointment_time),
        contractor:users!payments_contractor_id_fk(name, phone, email)
      `,
      )
      .order("created_at", { ascending: false })
      .range(Number(offset), Number(offset) + Number(limit) - 1);

    if (role === "homeowner") {
      query = query.eq("user_id", user.id);
    } else if (role === "contractor") {
      query = query.eq("contractor_id", user.id);
    }

    const { data: payments, error } = await query;

    if (error) throw error;

    return res.json({
      success: true,
      payments: payments || [],
      total: payments?.length || 0,
    });
  } catch (error: any) {
    console.error("Get payment history error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ==================== VOICE COMMAND PROCESSING ====================

// Process voice transcript to extract intent and parameters
router.post("/process", async (req: AuthRequest, res: Response) => {
  try {
    const { transcript, context } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: "Transcript required" });
    }

    // Use OpenAI to process voice command
    const prompt = `You are Diva, a friendly AI voice assistant for a home repair app in South Africa.
    
User said: "${transcript}"
${context ? `Previous context: ${JSON.stringify(context)}` : ""}

Extract the user's intent and required parameters. Return a JSON object with:
{
  "action": "one of: [report_damage, show_contractors, request_quote, track_booking, pay, view_history, update_status, set_appointment]",
  "parameters": {
    // action-specific parameters (contractor_id, booking_id, amount, etc)
  },
  "response": "Natural conversational response in South African English",
  "confidence": 0.0 to 1.0
}`;

    // Use OpenAI text completion for voice processing
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 500,
    });

    const responseText = response.choices[0]?.message?.content;
    if (!responseText) throw new Error("No response from OpenAI");

    // Parse response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    let result;

    if (jsonMatch) {
      result = JSON.parse(jsonMatch[0]);
    } else {
      result = {
        action: "unknown",
        response: "I didn't quite catch that. Could you repeat?",
        confidence: 0.3,
      };
    }

    return res.json(result);
  } catch (error: any) {
    console.error("Voice process error:", error);
    res.status(500).json({
      action: "error",
      response: "I had trouble processing that.",
      confidence: 0,
      error: error.message,
    });
  }
});

export default router;
