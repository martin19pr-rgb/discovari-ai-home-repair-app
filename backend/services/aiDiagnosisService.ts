import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * AI-Driven Damage Diagnosis and Severity Classification
 */

export interface DamageAssessment {
  damage_type: string;
  severity: "low" | "medium" | "high" | "critical";
  confidence: number;
  estimated_cost_min: number;
  estimated_cost_max: number;
  immediate_actions: string[];
  risk_level: "safe" | "caution" | "urgent" | "emergency";
  recommended_specialists: string[];
}

/**
 * Analyze damage report using OpenAI Vision and create severity assessment
 */
export async function analyzeDamageReport(
  reportId: string,
  imageUrl: string,
  description: string,
): Promise<DamageAssessment | null> {
  try {
    console.log(
      "[ai-diagnosis] 🔍 Analyzing damage report:",
      reportId,
      "Image:",
      imageUrl,
    );

    // Use OpenAI Vision to analyze the image
    const visionResponse = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
              },
            },
            {
              type: "text",
              text: `You are a home damage assessment expert. Analyze this image of home damage and provide:
1. Damage type (e.g., water damage, mold, plumbing, electrical, roof, structural)
2. Severity (low/medium/high/critical)
3. Confidence score (0-1)
4. Estimated repair cost range
5. Immediate actions needed
6. Risk level (safe/caution/urgent/emergency)
7. Recommended specialist types

User description: ${description}

Respond in JSON format:
{
  "damage_type": "string",
  "severity": "low|medium|high|critical",
  "confidence": 0.0-1.0,
  "estimated_cost_min": number,
  "estimated_cost_max": number,
  "immediate_actions": ["action1", "action2"],
  "risk_level": "safe|caution|urgent|emergency",
  "recommended_specialists": ["specialist1", "specialist2"]
}`,
            },
          ],
        },
      ],
      max_tokens: 500,
    });

    const responseText = visionResponse.choices[0].message.content || "{}";
    const assessment = JSON.parse(responseText);

    console.log("[ai-diagnosis] ✅ Assessment complete:", assessment);

    // Store assessment in database
    const { data, error } = await supabaseAdmin
      .from("damage_assessments")
      .insert({
        report_id: reportId,
        damage_type: assessment.damage_type,
        severity: assessment.severity,
        ai_confidence: assessment.confidence,
        estimated_repair_cost_min: assessment.estimated_cost_min,
        estimated_repair_cost_max: assessment.estimated_cost_max,
        immediate_actions: assessment.immediate_actions,
        risk_level: assessment.risk_level,
        recommended_contractors: assessment.recommended_specialists,
        ai_analysis_data: assessment,
      })
      .select()
      .single();

    if (error) throw error;

    return assessment as DamageAssessment;
  } catch (error) {
    console.error("[ai-diagnosis] ❌ Error analyzing damage:", error);
    return null;
  }
}

/**
 * Get immediate emergency recommendations
 */
export function getEmergencyActions(assessment: DamageAssessment): string[] {
  if (
    assessment.risk_level === "emergency" ||
    assessment.severity === "critical"
  ) {
    return [
      "⚠️ EMERGENCY! Call emergency services immediately (911)",
      "🚫 Evacuate the area if safety is at risk",
      "📞 Contact your insurance company",
      ...assessment.immediate_actions,
    ];
  }

  return assessment.immediate_actions;
}

/**
 * Triage damage reports by severity for contractor dashboard
 */
export async function triageDamageReports(limit: number = 50): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("damage_assessments")
      .select(
        `
        id,
        report_id,
        damage_type,
        severity,
        ai_confidence,
        risk_level,
        estimated_repair_cost_min,
        estimated_repair_cost_max,
        immediate_actions,
        created_at,
        reports (
          id,
          user_id,
          description,
          image_url,
          users (
            name,
            email,
            phone
          )
        )
      `,
      )
      .order("severity", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;

    console.log(
      `[ai-diagnosis] 📋 Triaged ${data?.length || 0} damage reports`,
    );
    return data || [];
  } catch (error) {
    console.error("[ai-diagnosis] Error triaging reports:", error);
    return [];
  }
}
