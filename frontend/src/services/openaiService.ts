/**
 * OpenAI Vision API Service
 * Analyzes damage photos using GPT-4o Vision
 */

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || '';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

export interface VisionAnalysis {
  detectedIssues: string[];
  category: 'Indoor Plumbing' | 'Outdoor Plumbing' | 'Other';
  severity: 'Low' | 'Medium' | 'High' | 'Emergency';
  description: string;
  recommendations: string[];
  confidence: number;
}

/**
 * Analyze damage photo using OpenAI Vision API
 */
export async function analyzeDamagePhoto(
  imageBase64: string,
  userDescription: string
): Promise<VisionAnalysis> {
  if (!OPENAI_API_KEY) {
    console.warn('OpenAI API key not configured, using fallback analysis');
    return fallbackAnalysis(userDescription);
  }

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `You are a plumbing expert in South Africa. Analyze home damage photos and identify:
1. Specific plumbing issues (leaky pipe, burst line, drain blockage, geyser problem, etc.)
2. Whether it's indoor or outdoor plumbing
3. Severity (Low/Medium/High/Emergency)
4. Immediate risks and recommendations
5. Confidence level (0-1)

Respond in JSON format:
{
  "detectedIssues": ["issue1", "issue2"],
  "category": "Indoor Plumbing" | "Outdoor Plumbing" | "Other",
  "severity": "Low" | "Medium" | "High" | "Emergency",
  "description": "Detailed description",
  "recommendations": ["rec1", "rec2"],
  "confidence": 0.85
}`
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `User description: "${userDescription}". Analyze this plumbing damage photo and provide assessment.`,
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`,
                },
              },
            ],
          },
        ],
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse JSON response
    try {
      const analysis = JSON.parse(content);
      return {
        detectedIssues: analysis.detectedIssues || [],
        category: analysis.category || 'Other',
        severity: analysis.severity || 'Medium',
        description: analysis.description || userDescription,
        recommendations: analysis.recommendations || [],
        confidence: analysis.confidence || 0.75,
      };
    } catch (parseError) {
      // Fallback if JSON parsing fails
      return parseTextResponse(content, userDescription);
    }
  } catch (error: any) {
    console.error('OpenAI Vision API error:', error);
    // Fallback to rule-based analysis
    return fallbackAnalysis(userDescription);
  }
}

/**
 * Parse text response from OpenAI if JSON parsing fails
 */
function parseTextResponse(content: string, userDescription: string): VisionAnalysis {
  const lower = content.toLowerCase();
  
  let category: 'Indoor Plumbing' | 'Outdoor Plumbing' | 'Other' = 'Other';
  if (lower.includes('indoor') || lower.includes('inside') || lower.includes('kitchen') || lower.includes('bathroom')) {
    category = 'Indoor Plumbing';
  } else if (lower.includes('outdoor') || lower.includes('outside') || lower.includes('garden') || lower.includes('yard')) {
    category = 'Outdoor Plumbing';
  }

  let severity: 'Low' | 'Medium' | 'High' | 'Emergency' = 'Medium';
  if (lower.includes('emergency') || lower.includes('urgent') || lower.includes('flooding')) {
    severity = 'Emergency';
  } else if (lower.includes('severe') || lower.includes('major') || lower.includes('critical')) {
    severity = 'High';
  } else if (lower.includes('minor') || lower.includes('small') || lower.includes('slight')) {
    severity = 'Low';
  }

  return {
    detectedIssues: [userDescription],
    category,
    severity,
    description: content.substring(0, 500),
    recommendations: ['Professional assessment recommended'],
    confidence: 0.7,
  };
}

/**
 * Fallback analysis when OpenAI API is unavailable
 */
function fallbackAnalysis(userDescription: string): VisionAnalysis {
  const lower = userDescription.toLowerCase();
  
  let category: 'Indoor Plumbing' | 'Outdoor Plumbing' | 'Other' = 'Other';
  if (lower.includes('outdoor') || lower.includes('outside') || lower.includes('garden')) {
    category = 'Outdoor Plumbing';
  } else {
    category = 'Indoor Plumbing';
  }

  let severity: 'Low' | 'Medium' | 'High' | 'Emergency' = 'Medium';
  if (lower.includes('emergency') || lower.includes('flooding') || lower.includes('burst')) {
    severity = 'Emergency';
  } else if (lower.includes('severe') || lower.includes('major')) {
    severity = 'High';
  } else if (lower.includes('minor') || lower.includes('small leak')) {
    severity = 'Low';
  }

  const issues: string[] = [];
  if (lower.includes('leak')) issues.push('Water leak detected');
  if (lower.includes('burst') || lower.includes('broken')) issues.push('Pipe damage');
  if (lower.includes('drain') || lower.includes('clog')) issues.push('Drain blockage');
  if (lower.includes('geyser')) issues.push('Geyser issue');
  if (lower.includes('tap') || lower.includes('faucet')) issues.push('Tap/faucet problem');

  return {
    detectedIssues: issues.length > 0 ? issues : ['Plumbing issue'],
    category,
    severity,
    description: userDescription,
    recommendations: [
      'Professional plumber assessment recommended',
      'Turn off water supply if leak is severe',
      'Document damage with photos',
    ],
    confidence: 0.65,
  };
}

/**
 * Convert File/Blob to base64 for API
 */
export async function fileToBase64(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data URL prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
