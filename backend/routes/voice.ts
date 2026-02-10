import { Router, Request, Response } from "express";
import { reasonWithGroq } from "../services/groqService";

const router = Router();

// Helper function to analyze text with Groq
async function analyzeWithGroq(prompt: string): Promise<string> {
  const result = await reasonWithGroq({ prompt });
  return typeof result === "string" ? result : JSON.stringify(result);
}

interface VoiceAnalysisRequest {
  transcript: string;
}

interface VoiceAnalysisResponse {
  intent: string;
  action?: string;
  response: string;
  confidence: number;
  metadata?: Record<string, unknown>;
}

// Analyze voice input with Groq
router.post("/analyze", async (req: Request, res: Response) => {
  try {
    const { transcript } = req.body;

    if (!transcript || typeof transcript !== "string") {
      return res.status(400).json({
        intent: "error",
        response: "Please provide a valid transcript to analyze",
        confidence: 0,
      });
    }

    // Use Groq to analyze the voice input
    const analysisPrompt = `You are Discovari, a home repair assistant in South Africa specializing in property damage assessment and contractor matching.

User said: "${transcript}"

Analyze this statement and return a JSON response with:
{
  "intent": "one of: describe_damage, find_contractor, book_repair, track_contractor, add_insurance, get_estimate, ask_help",
  "action": "navigation or action to trigger (e.g., 'navigate_to_matching', 'show_insurance', 'start_tracking')",
  "response": "Your conversational response to the user (natural, helpful, South African English)",
  "confidence": 0.0 to 1.0,
  "metadata": {
    "damage_type": "if mentioned",
    "location": "if mentioned",
    "urgency": "if mentioned"
  }
}

Be natural, professional, and helpful. If the user describes property damage, ask clarifying questions. If they want to book a contractor, confirm details. Always respond in South African English and use ZAR for currency.`;

    const groqResponse = await analyzeWithGroq(analysisPrompt);

    // Parse Groq response
    let analysisResult: VoiceAnalysisResponse;

    try {
      // Extract JSON from response
      const jsonMatch = groqResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisResult = JSON.parse(jsonMatch[0]);
      } else {
        analysisResult = {
          intent: "unknown",
          response:
            "I understand. Could you tell me more about what you need help with?",
          confidence: 0.5,
        };
      }
    } catch (parseError) {
      console.error("Failed to parse Groq response:", parseError);
      analysisResult = {
        intent: "unknown",
        response:
          "I got that. How can I help you further with your property repair?",
        confidence: 0.5,
      };
    }

    return res.json(analysisResult);
  } catch (error) {
    console.error("Voice analysis error:", error);
    return res.status(500).json({
      intent: "error",
      response: "I had trouble processing that. Could you say it again?",
      confidence: 0,
    });
  }
});

// Get context-aware suggestions based on conversation history
router.post("/suggestions", async (req: Request, res: Response) => {
  try {
    const { transcripts } = req.body;

    if (!Array.isArray(transcripts) || transcripts.length === 0) {
      return res.status(400).json({
        suggestions: [
          "Tell me about the damage",
          "Find a contractor",
          "Book a repair",
        ],
      });
    }

    const conversationContext = transcripts.join("\n");
    const suggestionPrompt = `Based on this conversation:
${conversationContext}

Provide 3 helpful next-step suggestions for the user as a JSON array of strings. 
Examples: ["Find a contractor nearby", "Get a cost estimate", "Schedule a repair"]

Return ONLY the JSON array, nothing else.`;

    const groqResponse = await analyzeWithGroq(suggestionPrompt);

    try {
      const suggestions = JSON.parse(groqResponse);
      return res.json({ suggestions });
    } catch {
      return res.json({
        suggestions: [
          "Find a contractor nearby",
          "Get a cost estimate",
          "Schedule a repair",
        ],
      });
    }
  } catch (error) {
    console.error("Suggestion generation error:", error);
    return res.status(500).json({
      suggestions: [],
      error: "Failed to generate suggestions",
    });
  }
});

// Validate voice input for intents
router.post("/validate", async (req: Request, res: Response) => {
  try {
    const { transcript } = req.body;

    const validationPrompt = `Is this a valid request for a home repair assistant?
"${transcript}"

Respond with JSON: { "isValid": boolean, "reason": "explanation" }`;

    const groqResponse = await analyzeWithGroq(validationPrompt);

    try {
      const jsonMatch = groqResponse.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const validation = JSON.parse(jsonMatch[0]);
        return res.json(validation);
      }
    } catch {
      // Assume valid if parsing fails
    }

    return res.json({ isValid: true, reason: "Valid request" });
  } catch (error) {
    console.error("Validation error:", error);
    return res.status(500).json({
      isValid: false,
      reason: "Failed to validate",
    });
  }
});

export default router;
