import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ParsedWorkflowCommand {
  intent:
    | "scan"
    | "report"
    | "match"
    | "book"
    | "check_status"
    | "help"
    | "unknown";
  parameters: {
    damageType?: string;
    location?: { lat: number; lng: number };
    urgency?: string;
    contractorPreferences?: string;
  };
  chainedActions: string[];
  confidence: number;
  reasoning: string;
  nextStep?: string;
}

/**
 * Parse natural language voice input into structured workflow commands
 * Uses GPT-4 to understand user intent and extract parameters
 */
export async function parseVoiceWorkflowCommand(
  transcript: string,
  userContext?: {
    userId: string;
    previousDamageReport?: boolean;
    userLocation?: { lat: number; lng: number };
  },
): Promise<ParsedWorkflowCommand> {
  const systemPrompt = `You are a natural language understanding system for a home repair assistance app (Discovari AI).
  
Parse voice commands from homeowners and extract:
1. Primary intent - what action they want to take
2. Parameters - specific details (damage type, location, urgency)
3. Chained actions - sequence of automated actions to execute
4. Confidence score (0-1) - how confident you are in the interpretation

Possible intents:
- "scan": Capture and analyze damage with camera
- "report": Manual damage report submission
- "match": Find available contractors
- "book": Schedule appointment with contractor
- "check_status": Check booking/job status
- "help": Show help information
- "unknown": Cannot determine intent

Output JSON with this exact structure:
{
  "intent": "scan|report|match|book|check_status|help|unknown",
  "parameters": {
    "damageType": "description or category if mentioned",
    "location": null or {"lat": number, "lng": number},
    "urgency": "low|medium|high|emergency",
    "contractorPreferences": "any preferences mentioned"
  },
  "chainedActions": ["camera_capture", "ai_analysis", "location_match", "book_contractor"],
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation of interpretation",
  "nextStep": "Short sentence for the user (e.g. Opening camera to scan damage, then matching contractors.)"
}

For compound commands like "Scan damage and match contractor", return:
- intent: "scan" (primary action)
- chainedActions: ["camera_capture", "ai_analysis", "location_match", "book_contractor"]
- nextStep: "Opening camera to scan damage, then matching contractors."

Allowed chainedActions (use exactly these): camera_capture, ai_analysis, location_match, contractor_notify, auto_report, book_contractor.
Map user intent to these: "scan" -> camera_capture + ai_analysis; "match/find contractor" -> location_match + book_contractor; "report damage" -> auto_report; "book" -> book_contractor.

Always try to extract useful parameters even if intent is partially unclear. Include "nextStep" in JSON: a short user-facing sentence.`;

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
          content: `User said: "${transcript}"${
            userContext?.userLocation
              ? `\nUser location: lat ${userContext.userLocation.lat}, lng ${userContext.userLocation.lng}`
              : ""
          }${
            userContext?.previousDamageReport
              ? "\nUser has previous damage reports"
              : ""
          }`,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Could not extract JSON from response");

    const parsed = JSON.parse(jsonMatch[0]) as ParsedWorkflowCommand;

    // Log the parsed command
    if (userContext?.userId) {
      try {
        await supabaseAdmin.from("voice_commands").insert({
          user_id: userContext.userId,
          transcribed_text: transcript,
          parsed_intent: parsed.intent,
          parameters: parsed.parameters,
          workflow_actions: parsed.chainedActions,
          confidence_score: parsed.confidence,
          status: "pending",
        });
      } catch (err) {
        console.error("Failed to log voice command:", err);
      }
    }

    return parsed;
  } catch (error) {
    console.error("Error parsing voice workflow command:", error);
    return {
      intent: "unknown",
      parameters: {},
      chainedActions: [],
      confidence: 0,
      reasoning: "Failed to parse command",
    };
  }
}

/**
 * Execute a parsed workflow command by orchestrating multiple actions
 */
export async function executeWorkflowCommand(
  command: ParsedWorkflowCommand,
  userId: string,
  executionContext: {
    damageReportId?: string;
    images?: string[];
    cameraCapture?: () => Promise<Blob>;
  },
): Promise<{
  success: boolean;
  executedActions: string[];
  results: Record<string, unknown>;
  nextSteps: string[];
}> {
  const results: Record<string, unknown> = {};
  const executedActions: string[] = [];
  const nextSteps: string[] = [];

  try {
    // Execute each chained action in sequence
    for (const action of command.chainedActions) {
      switch (action) {
        case "scan":
          if (executionContext.cameraCapture) {
            const imageBlob = await executionContext.cameraCapture();
            results.scannedImage = {
              size: imageBlob.size,
              type: imageBlob.type,
            };
            executedActions.push("scan");
            nextSteps.push("Camera image captured - analyzing damage...");
          }
          break;

        case "analyze":
          if (executionContext.damageReportId) {
            // Trigger damage analysis
            results.analysis = {
              status: "analyzing",
              reportId: executionContext.damageReportId,
            };
            executedActions.push("analyze");
            nextSteps.push("AI analysis in progress - assessing severity...");
          }
          break;

        case "match_contractors":
          if (command.parameters.location) {
            results.matchedContractors = {
              location: command.parameters.location,
              radius: 25, // km
            };
            executedActions.push("match_contractors");
            nextSteps.push("Finding available contractors near you...");
          }
          break;

        case "suggest_booking":
          nextSteps.push("Ready to book an appointment");
          executedActions.push("suggest_booking");
          break;

        default:
          console.log(`Unsupported workflow action: ${action}`);
      }
    }

    // Update voice command execution status
    try {
      await supabaseAdmin
        .from("voice_commands")
        .update({
          executed_actions: executedActions,
          status: "completed",
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1);
    } catch (err) {
      console.error("Failed to update command status:", err);
    }

    return {
      success: true,
      executedActions,
      results,
      nextSteps,
    };
  } catch (error) {
    console.error("Error executing workflow command:", error);
    return {
      success: false,
      executedActions,
      results,
      nextSteps: ["An error occurred - please try again"],
    };
  }
}
