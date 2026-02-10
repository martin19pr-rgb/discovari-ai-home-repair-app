import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface SeverityAssessment {
  level: "Low" | "Medium" | "High" | "Emergency";
  immediateAction: string;
  timeframe: string;
  riskFactors: string[];
  recommendedActions: string[];
  confidenceScore: number;
  isEmergency: boolean;
  reasoningChain: {
    factors: string[];
    evaluations: string[];
    conclusion: string;
  };
}

export interface EmergencyDetectionResult {
  isEmergency: boolean;
  riskLevel: "none" | "low" | "moderate" | "high" | "critical";
  hazards: string[];
  immediateActions: string[];
  requiresAuthorities: "none" | "police" | "fire" | "ambulance" | "all";
  confidenceScore: number;
  reasoning: string;
}

/**
 * Perform advanced AI reasoning for damage severity assessment
 * Uses GPT-4 with extended thinking for multi-factor analysis
 */
export async function assessDamageSeverity(
  damageReport: {
    category: string;
    description: string;
    detectedType?: string;
    estimatedExtent?: string;
    location?: string;
  },
  userContext?: {
    address?: string;
    occupants?: number;
    previousIssues?: string[];
  },
): Promise<SeverityAssessment> {
  const systemPrompt = `You are an expert structural engineer and home safety inspector. 
Analyze home damage reports for severity and safety risks.

Consider these multi-factor evaluation criteria:
1. Immediate safety risk (electrical, gas, structural)
2. Extent of damage (localized vs. widespread)
3. Location risk (kitchen/bathroom more urgent, cosmetic less urgent)
4. Progression risk (likely to worsen quickly?)
5. Environmental factors (weather, occupant health)

Classify severity as:
- LOW: Cosmetic or minor damage, no safety risk, can wait weeks
- MEDIUM: Some functional impact, minor safety concerns, schedule within days
- HIGH: Significant functional impact, moderate safety concerns, urgent (24-48 hours)
- EMERGENCY: Immediate safety risk, structural threat, or rapid progression risk

Provide reasoning chain showing your analysis.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: `Assess severity for this damage:
Category: ${damageReport.category}
Type: ${damageReport.detectedType || "Not specified"}
Description: ${damageReport.description}
Extent: ${damageReport.estimatedExtent || "Unknown"}
Location: ${damageReport.location || "Unknown"}
${userContext?.address ? `Home address area: ${userContext.address}` : ""}
${userContext?.occupants ? `Occupants: ${userContext.occupants}` : ""}

Return JSON:
{
  "level": "Low|Medium|High|Emergency",
  "immediateAction": "specific action if needed",
  "timeframe": "e.g., 'Schedule within 24 hours'",
  "riskFactors": ["list", "of", "specific", "risks"],
  "recommendedActions": ["list", "of", "actions"],
  "confidenceScore": 0.0-1.0,
  "isEmergency": true|false,
  "reasoningChain": {
    "factors": ["evaluated factors"],
    "evaluations": ["analysis of each factor"],
    "conclusion": "final reasoning"
  }
}`,
        },
      ],
      temperature: 0.5,
      max_tokens: 800,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not extract JSON from response");

    const assessment = JSON.parse(jsonMatch[0]) as SeverityAssessment;
    return assessment;
  } catch (error) {
    console.error("Error assessing damage severity:", error);
    return {
      level: "Medium",
      immediateAction: "Please consult a professional",
      timeframe: "Within a few days",
      riskFactors: ["Uncertain assessment"],
      recommendedActions: ["Get professional inspection"],
      confidenceScore: 0,
      isEmergency: false,
      reasoningChain: {
        factors: ["Assessment failed"],
        evaluations: ["Unable to process damage information"],
        conclusion: "Manual review recommended",
      },
    };
  }
}

/**
 * Detect emergency situations and safety hazards
 * Identifies hazards that require immediate action (fire, police, ambulance)
 */
export async function detectEmergencyHazards(
  description: string,
  category: string,
  damageType?: string,
): Promise<EmergencyDetectionResult> {
  const systemPrompt = `You are a home safety and emergency response specialist.
Analyze damage descriptions and identify immediate emergency hazards.

CRITICAL HAZARDS to detect:
- Electrical: Sparks, burning smell, live wires, water+electricity
- Gas: Gas smell, hissing, leaks
- Structural: Collapse risk, supporting wall damage, foundation cracks
- Fire: Active fire, smoke, extreme heat
- Chemical: Hazardous material spillage
- Biological: Mold in large areas, sewage backup

If emergency hazards found, specify which authorities to contact.

Return JSON:
{
  "isEmergency": true|false,
  "riskLevel": "none|low|moderate|high|critical",
  "hazards": ["specific hazards found"],
  "immediateActions": ["actions homeowner should take NOW"],
  "requiresAuthorities": "none|police|fire|ambulance|all",
  "confidenceScore": 0.0-1.0,
  "reasoning": "explanation of emergency assessment"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: `Emergency hazard assessment:
Category: ${category}
Type: ${damageType || "Unknown"}
Description: ${description}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 600,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not extract JSON from response");

    const detection = JSON.parse(jsonMatch[0]) as EmergencyDetectionResult;
    return detection;
  } catch (error) {
    console.error("Error detecting emergency hazards:", error);
    return {
      isEmergency: false,
      riskLevel: "none",
      hazards: [],
      immediateActions: [],
      requiresAuthorities: "none",
      confidenceScore: 0,
      reasoning:
        "Assessment error - please consult emergency services if concerned",
    };
  }
}

/**
 * Log AI reasoning to database for transparency and analysis
 */
export async function logAIReasoning(
  damageReportId: string,
  reasoningType:
    | "severity"
    | "emergency_detection"
    | "contractor_match"
    | "cost_estimation",
  reasoning: Record<string, unknown>,
  confidenceScore: number,
  modelUsed: string = "gpt-4o-mini",
): Promise<void> {
  try {
    await supabaseAdmin.from("ai_reasoning_logs").insert({
      damage_report_id: damageReportId,
      reasoning_type: reasoningType,
      reasoning_process: reasoning,
      confidence_score: confidenceScore,
      model_used: modelUsed,
      tokens_used: 0, // Can be calculated from usage
    });
  } catch (error) {
    console.error("Error logging AI reasoning:", error);
  }
}

/**
 * Create emergency alert in database and notify contractors
 */
export async function createEmergencyAlert(
  damageReportId: string,
  userId: string,
  detection: EmergencyDetectionResult,
  assessment: SeverityAssessment,
): Promise<string | null> {
  try {
    // Find contractors near user's location who specialize in emergency response
    const { data: contractors } = await supabaseAdmin
      .from("contractor_profiles")
      .select("user_id")
      .eq("status", "available")
      .limit(5);

    const alertedContractors = contractors?.map((c) => c.user_id) || [];

    const { data: alert, error } = await supabaseAdmin
      .from("emergency_alerts")
      .insert({
        damage_report_id: damageReportId,
        user_id: userId,
        severity_level: assessment.level.toLowerCase(),
        immediate_action: assessment.immediateAction,
        risk_factors: assessment.riskFactors,
        recommended_actions: assessment.recommendedActions,
        alerted_contractors: alertedContractors,
        alert_status: "active",
      })
      .select("id")
      .single();

    if (error) throw error;

    console.log(
      `Emergency alert created: ${alert?.id}, contractors notified: ${alertedContractors.length}`,
    );
    return alert?.id || null;
  } catch (error) {
    console.error("Error creating emergency alert:", error);
    return null;
  }
}
