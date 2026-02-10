import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY!,
});

export interface GroqReasoningResult {
  estimatedHours: number;
  complexity: 'simple' | 'moderate' | 'complex';
  materials: string[];
  urgency: 'low' | 'medium' | 'high';
  reasoning: string;
}

export async function reasonWithGroq(visionResult: any): Promise<GroqReasoningResult> {
  try {
    const prompt = `
      Given this plumbing damage analysis: ${JSON.stringify(visionResult)}
      
      Provide a JSON response with:
      - estimatedHours: number of hours to repair
      - complexity: "simple" | "moderate" | "complex"
      - materials: array of required materials
      - urgency: "low" | "medium" | "high"
      - reasoning: brief explanation of the assessment
    `;

    const response = await groq.chat.completions.create({
      model: "mixtral-8x7b-32768",
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      max_tokens: 500,
      temperature: 0.3
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('No response from Groq');

    // Parse JSON from response (handle potential formatting)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in Groq response');
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error('Groq reasoning error:', error);
    throw new Error('Failed to reason with Groq');
  }
}
