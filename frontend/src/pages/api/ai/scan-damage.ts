import { NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { createApiHandler, ApiRequest } from '@/lib/api/api-utils';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function scanDamage(req: ApiRequest, res: NextApiResponse) {
  const { imageBase64, imageUrl, description, damage_report_id } = req.body || {};

  if (!description || (!imageBase64 && !imageUrl)) {
    return res.status(400).json({ error: 'description and one of imageBase64 or imageUrl are required' });
  }

  const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
  if (!OPENAI_API_KEY) {
    return res.status(500).json({ error: 'Server not configured with OPENAI_API_KEY' });
  }

  try {
    const messages: any[] = [
      {
        role: 'system',
        content:
          'You are a professional building inspector.\n\nAnalyze this image and return JSON with:\n- damage_type\n- severity (low, medium, high)\n- estimated_cost_range (min, max, currency)\n- required_materials\n- recommended_contractor_role\n\nBe accurate and conservative.'
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: `User description: "${description}"` },
          imageBase64
            ? { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
            : { type: 'image_url', image_url: { url: imageUrl } },
        ],
      },
    ];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages,
        max_tokens: 500,
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenAI error: ${response.status} ${text}`);
    }

    const data = await response.json();
    const content: string = data.choices?.[0]?.message?.content || '';

    let analysis: any;
    try {
      analysis = JSON.parse(content);
    } catch {
      // Fallback: try to extract with regex or default
      analysis = {
        damage_type: 'unknown',
        severity: 'medium',
        estimated_cost_range: { min: 0, max: 0, currency: 'USD' },
        required_materials: [],
        recommended_contractor_role: 'general_contractor',
        raw: content,
      };
    }

    // Normalize fields
    const severity = String(analysis.severity || 'medium').toLowerCase();
    const est = analysis.estimated_cost_range || {};
    const price_estimate = {
      base_price: est.min ?? 0,
      min: est.min ?? 0,
      max: est.max ?? 0,
      currency: est.currency || 'USD',
      severity,
      damage_type: analysis.damage_type || 'unknown',
      materials: analysis.required_materials || [],
    };

    let savedDiagnosis: any = null;
    if (damage_report_id) {
      const { data: diag, error } = await supabase
        .from('diagnoses')
        .insert({
          damage_report_id,
          category: analysis.damage_type || 'General',
          severity: severity.charAt(0).toUpperCase() + severity.slice(1),
          description: description,
          recommended_fixes: analysis.required_materials || [],
          price_estimate,
          confidence: 0.8,
          ai_analysis: content,
          vision_analysis: analysis,
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving diagnosis:', error);
      } else {
        savedDiagnosis = diag;
      }
    }

    return res.status(200).json({ analysis, price_estimate, diagnosis: savedDiagnosis });
  } catch (err: any) {
    console.error('scan-damage error:', err);
    return res.status(500).json({ error: 'Failed to analyze image' });
  }
}

export default createApiHandler({ POST: scanDamage });
