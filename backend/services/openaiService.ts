import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export interface VisionResult {
  description: string;
  severity: 'low' | 'medium' | 'high';
  category: string;
  confidence: number;
}

export async function analyzeWithOpenAI(imageUrl: string, description: string): Promise<VisionResult> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this plumbing damage image. User description: "${description}". 
              Provide JSON response with: description, severity (low/medium/high), category, confidence (0-1).`
            },
            {
              type: "image_url",
              image_url: { url: imageUrl }
            }
          ]
        }
      ],
      max_tokens: 500
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error('No response from OpenAI');

    return JSON.parse(content);
  } catch (error) {
    console.error('OpenAI Vision error:', error);
    throw new Error('Failed to analyze image with OpenAI');
  }
}
