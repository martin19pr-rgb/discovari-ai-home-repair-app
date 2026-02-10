const express = require('express');
const { groq } = require('../services/groq');

const router = express.Router();

// POST /api/pricing/price-damage
router.post('/price-damage', async (req, res) => {
  try {
    const { propertyType, location, description } = req.body || {};

    if (!propertyType || !location || !description) {
      return res.status(400).json({
        error: 'propertyType, location, and description are required',
      });
    }

    const systemPrompt = `You are a professional property damage assessor and cost estimator for South Africa.

Your task is to:
1. Analyze property damage descriptions.
2. Reason step-by-step about the likely cause and severity.
3. Estimate realistic repair costs in ZAR (South African Rand).
4. Suggest required materials and labor.
5. Identify whether insurance coverage is recommended.
6. Output structured JSON ONLY.

Assumptions:
- Pricing should reflect average South African contractor rates.
- Include labor + materials.
- Do not exaggerate costs.
- Be conservative but realistic.`;

    const userPrompt = `Property Type: ${propertyType}
Damage Location: ${location}
Damage Description: ${description}

Rules:
- Classify damage type (plumbing, roofing, electrical, structural, outdoor).
- Determine urgency (low, medium, high, emergency).
- Provide a cost range (min, max, currency = ZAR).
- Include a confidence score (0–1).
- Recommend whether insurance should be offered.
- Suggest contractor trade required.

Return JSON ONLY in this format:

{
  "damageType": "",
  "urgency": "",
  "reasoning": "",
  "costEstimate": {
    "min": 0,
    "max": 0,
    "currency": "ZAR"
  },
  "materials": [],
  "labor": {
    "trade": "",
    "estimatedHours": 0
  },
  "insuranceRecommended": true,
  "confidence": 0.0
}`;

    const completion = await groq.chat.completions.create({
      model: 'llama3-70b-8192',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const content = completion?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from Groq');
    }

    // Allow for JSON inside code fences
    const fencedMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const jsonString = (fencedMatch ? fencedMatch[1] : content).trim();

    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (err) {
      console.error('Groq returned non-JSON content:', content);
      return res.status(502).json({
        error: 'Groq returned non-JSON content',
        raw: content,
      });
    }

    return res.json(parsed);
  } catch (error) {
    console.error('Pricing analysis failed:', error);
    return res.status(500).json({ error: 'Pricing analysis failed' });
  }
});

module.exports = router;
