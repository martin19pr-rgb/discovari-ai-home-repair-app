const express = require('express');
const router = express.Router();
const { supabase } = require('../supabase');
const { calc } = require('../utils/priceCalculator');

// POST /api/ai/analyze
router.post('/analyze', async (req, res) => {
  try {
    const { imageBase64, imageUrl, description, insurance = false } = req.body || {};
    if (!description || (!imageBase64 && !imageUrl)) {
      return res.status(400).json({ error: 'description and one of imageBase64 or imageUrl are required' });
    }

    const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_API_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY not set' });

    const systemPrompt = `Analyze plumbing damage image (Limpopo, ZA rates 2026). JSON only:\n{\n  "damage_type": "Indoor leak|Outdoor drainage|Pipe burst",\n  "severity": "low|medium|high",\n  "cause": "string",\n  "risks": ["array"],\n  "steps": ["1. Isolate water", "2. Replace fitting"],\n  "labor_hours": 2.5,\n  "materials_zar": {"min":1200, "max":2500},\n  "total_zar": {"min":3500, "max":6500, "avg":5000}\n}\nLabor R450/hr avg, VAT 15%. Minor: R1.5k-4k; Major: R6k-15k+.`;

    const messages = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: `Describe and price this plumbing issue for Louis Trichardt (Limpopo). Description: ${description}` },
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
      body: JSON.stringify({ model: 'gpt-4o', messages, max_tokens: 600, temperature: 0.2 }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenAI error: ${response.status} ${text}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '';

    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch {
      analysis = { damage_type: 'unknown', severity: 'medium', materials_zar: { min: 0, max: 0 }, labor_hours: 1, raw: content };
    }

    const price = calc({
      labor_hours: Number(analysis.labor_hours || 1),
      materials_zar: analysis.materials_zar || { min: 0, max: 0 },
      severity: analysis.severity,
      insurance,
    });

    return res.json({ analysis, price });
  } catch (err) {
    console.error('AI analyze error:', err);
    return res.status(500).json({ error: 'Failed to analyze image' });
  }
});

module.exports = router;
