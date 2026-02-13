import OpenAI from "openai";
import Groq from "groq-sdk";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export interface MessageAnalysis {
  category: string;
  urgency: "low" | "medium" | "high" | "critical";
  actionItems: string[];
  requiredContractorSpecialty?: string[];
  estimatedTimeToRespond?: string;
  estimatedTimeOnsite?: string;
  possibleMaterials?: string[];
  safetyConsiderations?: string[];
  summary: string;
}

/**
 * Analyze a chat message using AI to extract actionable insights for contractors
 * Breaks down the message and provides structured guidance before contractor visits
 */
export async function analyzeMessageWithAI(
  message: string,
  conversation: any
): Promise<MessageAnalysis | null> {
  try {
    const systemPrompt = `You are an expert home repair assistant. Analyze the homeowner's message and provide structured guidance for contractors.
    
    Return a JSON object with:
    - category: Type of repair (e.g., "plumbing leak", "electrical", "roofing", etc.)
    - urgency: How urgent (low/medium/high/critical)
    - actionItems: List of immediate steps to take
    - requiredContractorSpecialty: Array of required contractor types
    - estimatedTimeToRespond: How quickly contractor should respond
    - estimatedTimeOnsite: Estimated duration of repair
    - possibleMaterials: What materials might be needed
    - safetyConsiderations: Safety warnings for contractor
    - summary: Brief 1-2 sentence summary of the issue
    
    Be specific, practical, and safety-focused.`;

    // Try using Groq first (faster, cheaper), fall back to OpenAI if needed
    try {
      const groqResponse = await groq.messages.create({
        model: "mixtral-8x7b-32768",
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content: `Analyze this homeowner message and provide guidance: "${message}"`,
          },
        ],
      });

      const content =
        groqResponse.content[0].type === "text"
          ? groqResponse.content[0].text
          : null;

      if (content) {
        // Extract JSON from response (in case there's extra text)
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]) as MessageAnalysis;
        }
      }
    } catch (groqError) {
      console.log("Groq service unavailable, falling back to OpenAI");
    }

    // Fallback to OpenAI
    const openaiResponse = await openai.chat.completions.create({
      model: "gpt-4",
      max_tokens: 1024,
      response_format: { type: "json_object" },
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: `Analyze this homeowner message and provide guidance: "${message}"`,
        },
      ],
    });

    const responseText =
      openaiResponse.choices[0].message.content || "";
    const analysis = JSON.parse(responseText) as MessageAnalysis;

    return analysis;
  } catch (error) {
    console.error("Error analyzing message with AI:", error);
    // Return null if analysis fails - message still sends, just without AI analysis
    return null;
  }
}

/**
 * Generate contractor-focused summary from multiple messages
 * Useful for dashboard to show what homeowner needs at a glance
 */
export async function generateConversationSummary(
  messages: Array<{ text: string; sender: string }>
): Promise<string> {
  try {
    const openaiResponse = await openai.chat.completions.create({
      model: "gpt-4",
      max_tokens: 500,
      system:
        "Summarize this home repair conversation in 2-3 sentences for contractor clarity. Focus on what needs to be done.",
      messages: [
        {
          role: "user",
          content: `Messages:\n${messages.map((m) => `${m.sender}: ${m.text}`).join("\n")}`,
        },
      ],
    });

    return openaiResponse.choices[0].message.content || "Unable to summarize";
  } catch (error) {
    console.error("Error generating summary:", error);
    return "Check full conversation history";
  }
}

/**
 * Extract repair details from unstructured message for job matching
 */
export async function extractRepairDetails(message: string): Promise<{
  repairType: string;
  location?: string;
  materials?: string[];
  urgency?: string;
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4",
      max_tokens: 512,
      response_format: { type: "json_object" },
      system:
        "Extract repair details from this message. Return JSON with: repairType, location, materials (array), urgency",
      messages: [
        {
          role: "user",
          content: message,
        },
      ],
    });

    const result = JSON.parse(
      response.choices[0].message.content || "{}"
    );
    return result;
  } catch (error) {
    console.error("Error extracting repair details:", error);
    return { repairType: "general repair" };
  }
}
