import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Enhanced AI Reasoning Service for Damage Diagnosis
 * Uses OpenAI's GPT-4 Turbo with extended thinking for complex analysis
 */

export interface ReasoningStep {
  step: number;
  analysis: string;
  conclusion: string;
}

export interface AISeverityAssessment {
  severityLevel: "Low" | "Medium" | "High" | "Emergency";
  immediateAction: string;
  timeframe: string;
  riskFactors: string[];
  confidenceScore: number;
  reasoningChain: ReasoningStep[];
  estimatedCost: {
    min: number;
    max: number;
    currency: string;
  };
}

export interface WorkflowCommand {
  intent: "scan" | "report" | "match" | "book" | "check_status" | "explain";
  parameters: {
    damageType?: string;
    location?: { lat: number; lng: number };
    urgency?: string;
    immediateActions?: string[];
  };
  chainedActions: string[];
  confidence: number;
  nextStep: string;
}

/**
 * Parse natural language transcript into structured workflow commands
 */
export async function parseWorkflowCommand(
  transcript: string,
  userContext?: {
    location?: { lat: number; lng: number };
    profile?: any;
    previousReports?: any[];
  },
): Promise<WorkflowCommand> {
  try {
    const systemPrompt = `You are an intelligent command parser for a home repair AI assistant.
    Parse the user's speech transcript and extract:
    1. The user's intent (scan, report, match, book, check_status, explain)
    2. Any parameters mentioned (damage type, location, urgency)
    3. A sequence of chained actions to fulfill the request
    4. Confidence score (0-1) of your understanding
    
    Return a JSON response with this structure:
    {
      "intent": "scan|report|match|book|check_status|explain",
      "parameters": {
        "damageType": "string or null",
        "urgency": "low|medium|high|emergency or null",
        "location": {"lat": number, "lng": number} or null,
        "immediateActions": ["action1", "action2"]
      },
      "chainedActions": ["camera_capture", "ai_analysis", "location_match", "contractor_notify"],
      "confidence": 0.0-1.0,
      "nextStep": "Human-readable description of what will happen next"
    }`;

    const userPrompt = `User said: "${transcript}"
    ${
      userContext?.location
        ? `\nUser location: ${userContext.location.lat}, ${userContext.location.lng}`
        : ""
    }
    ${
      userContext?.previousReports?.length
        ? `\nUser has ${userContext.previousReports.length} previous reports`
        : ""
    }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    return JSON.parse(content);
  } catch (error: any) {
    console.error("Error parsing workflow command:", error);
    throw error;
  }
}

/**
 * Enhanced AI reasoning for damage diagnosis with severity assessment
 */
export async function assessDamageSeverity(
  damageDescription: string,
  damageCategory: string,
  visionAnalysis?: any,
  userLocation?: { lat: number; lng: number },
): Promise<AISeverityAssessment> {
  try {
    const systemPrompt = `You are an expert building inspector and AI safety analyst specializing in home damage assessment.
    Analyze the damage and provide a multi-step reasoning process to determine:
    1. Severity level (Low/Medium/High/Emergency)
    2. Immediate actions required
    3. Risk factors involved
    4. Confidence in your assessment
    
    Consider:
    - Safety risks (structural, electrical, water damage)
    - Urgency based on damage progression
    - Location context (climate zone, usage frequency)
    - Cost implications
    
    Return a structured JSON response with the complete reasoning chain.`;

    const userPrompt = `Assess this damage:
    Category: ${damageCategory}
    Description: ${damageDescription}
    ${visionAnalysis ? `\nVision Analysis: ${JSON.stringify(visionAnalysis)}` : ""}
    ${userLocation ? `\nLocation (rough): ${userLocation.lat}, ${userLocation.lng}` : ""}
    
    Respond with:
    {
      "severityLevel": "Low|Medium|High|Emergency",
      "immediateAction": "Clear description of what user should do RIGHT NOW",
      "timeframe": "When action should be taken",
      "riskFactors": ["risk1", "risk2"],
      "confidenceScore": 0.0-1.0,
      "reasoningChain": [
        {
          "step": 1,
          "analysis": "What was observed",
          "conclusion": "What this means"
        }
      ],
      "estimatedCost": {
        "min": number,
        "max": number,
        "currency": "ZAR"
      }
    }`;

    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.5,
      max_tokens: 1500,
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    return JSON.parse(content) as AISeverityAssessment;
  } catch (error: any) {
    console.error("Error assessing damage severity:", error);
    throw error;
  }
}

/**
 * Detect emergency conditions from damage assessment
 */
export function detectEmergency(assessment: AISeverityAssessment): {
  isEmergency: boolean;
  riskLevel: "safe" | "caution" | "warning" | "critical";
  recommendedAction: string;
  shouldNotifyContractors: boolean;
  shouldCallEmergencyServices: boolean;
} {
  const { severityLevel, riskFactors, immediateAction } = assessment;

  const emergencyKeywords = [
    "emergency",
    "call",
    "services",
    "electr",
    "gas",
    "leak",
    "flood",
    "fire",
    "safety",
    "danger",
  ];
  const isEmergencyByKeywords = emergencyKeywords.some((keyword) =>
    immediateAction.toLowerCase().includes(keyword),
  );

  const isEmergency = severityLevel === "Emergency" || isEmergencyByKeywords;
  const shouldCallServices =
    isEmergency && immediateAction.toLowerCase().includes("emergency");

  return {
    isEmergency,
    riskLevel:
      severityLevel === "Emergency"
        ? "critical"
        : severityLevel === "High"
          ? "warning"
          : "caution",
    recommendedAction: immediateAction,
    shouldNotifyContractors:
      severityLevel === "High" || severityLevel === "Emergency",
    shouldCallEmergencyServices: shouldCallServices,
  };
}

/**
 * Generate explanation for diagnosis results
 */
export async function generateDiagnosisExplanation(
  category: string,
  severity: string,
  description: string,
  costEstimate: { min: number; max: number; currency: string },
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a friendly home repair consultant explaining diagnosis results to homeowners. Be empathetic, clear, and actionable.",
        },
        {
          role: "user",
          content: `Explain this damage diagnosis:
          Category: ${category}
          Severity: ${severity}
          Description: ${description}
          Estimated Cost: ${costEstimate.min}-${costEstimate.max} ${costEstimate.currency}
          
          Keep explanation under 2 sentences, friendly tone.`,
        },
      ],
      temperature: 0.7,
      max_tokens: 200,
    });

    return response.choices[0].message.content || "Assessment complete.";
  } catch (error: any) {
    console.error("Error generating explanation:", error);
    return "Assessment complete.";
  }
}

/**
 * Check if damage matches emergency patterns
 */
export function isEmergencyDamage(
  category: string,
  severity: string,
  description: string,
): boolean {
  const emergencyCategories = ["Electrical", "Structural", "Gas", "Fire"];
  const emergencyPatterns = [
    /electr[a-z]*/i,
    /fire/i,
    /flood/i,
    /gas\s*leak/i,
    /structural/i,
    /foundation/i,
    /roof\s*collapse/i,
  ];

  const isEmergencyCategory = emergencyCategories.some((cat) =>
    category.toLowerCase().includes(cat.toLowerCase()),
  );
  const hasEmergencyKeyword = emergencyPatterns.some((pattern) =>
    pattern.test(description),
  );
  const isEmergencySeverity = severity === "High" || severity === "Emergency";

  return isEmergencyCategory || hasEmergencyKeyword || isEmergencySeverity;
}
