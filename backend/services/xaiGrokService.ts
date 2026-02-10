import dotenv from 'dotenv';
dotenv.config();

interface GrokResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

interface GrokAnalysis {
  interpreted_issue: string;
  severity_level: 'low' | 'medium' | 'high';
  recommended_trade: string;
  insurance_recommended: boolean;
  insurance_reason: string;
  estimated_labor_hours: number;
  base_cost_zar: {
    min: number;
    max: number;
    avg: number;
  };
  notes: string;
}

const GROK_PROMPT = `
You are Grok, a helpful AI built by xAI, acting as a licensed plumber in Louis Trichardt, Limpopo, South Africa (2026 rates).

Given this OpenAI Vision analysis JSON:
{VISION_JSON}

User description: "{DESCRIPTION}"

Provide a refined analysis and return **strictly valid JSON only** (no markdown, no extra text):

{
  "interpreted_issue": "string",
  "severity_level": "low|medium|high",
  "recommended_trade": "string",           // e.g. "Leak Specialist"
  "insurance_recommended": boolean,
  "insurance_reason": "string",
  "estimated_labor_hours": number,
  "base_cost_zar": {"min": number, "max": number, "avg": number},
  "notes": "string"                        // Transparent reasoning, risks, tips
}

Rates guide (conservative):
- Labor: R450/hr average
- Minor leak: R1,500–R4,000
- Pipe replacement: R3,000–R8,000
- Outdoor drainage: R5,000–R15,000+
Add 15% VAT. Be accurate and cautious.
`;

export async function grokReasoning(visionJson: any, description: string = ''): Promise<GrokAnalysis> {
  const apiKey = process.env.XAI_API_KEY;
  
  if (!apiKey) {
    throw new Error('XAI_API_KEY missing in .env');
  }

  try {
    const response = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        messages: [
          {
            role: 'user',
            content: GROK_PROMPT
              .replace('{VISION_JSON}', JSON.stringify(visionJson))
              .replace('{DESCRIPTION}', description)
          }
        ],
        model: 'grok-4-latest',
        stream: false,
        temperature: 0.3,
        max_tokens: 600,
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = (errorData as any)?.error?.message || `HTTP ${response.status}`;
      
      if (response.status === 429) {
        throw new Error('Grok rate limit exceeded');
      }
      if (response.status === 401) {
        throw new Error('Invalid Grok API key');
      }
      throw new Error(`Grok API failed: ${errorMessage}`);
    }

    const data = await response.json() as GrokResponse;
    const content = data.choices[0]?.message?.content?.trim();
    
    if (!content) {
      throw new Error('Empty Grok response');
    }

    // Parse JSON response
    const parsed = JSON.parse(content);
    
    // Validate required fields
    if (!parsed.interpreted_issue || !parsed.severity_level || !parsed.estimated_labor_hours) {
      throw new Error('Invalid Grok response format');
    }

    return parsed;
  } catch (err: any) {
    console.error('xAI Grok error:', err.message);
    
    if (err.message.includes('JSON.parse')) {
      throw new Error('Grok returned invalid JSON');
    }
    
    throw err;
  }
}
