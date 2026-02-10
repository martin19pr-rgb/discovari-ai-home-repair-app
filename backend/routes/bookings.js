const express = require('express');
const router = express.Router();
const { supabase } = require('../supabase');
const { requireAuth } = require('../middleware/auth');

// POST /api/bookings/create
router.post('/create', requireAuth, async (req, res) => {
  try {
    const { contractor_id, title, description, address, scheduled_date, scheduled_time, price, insurance_selected } = req.body || {};

    if (!title || !address) return res.status(400).json({ error: 'title and address required' });

    const insert = {
      user_id: req.user.id,
      contractor_id: contractor_id || null,
      title,
      description: description || null,
      address: address || {},
      status: 'pending',
      scheduled_date: scheduled_date || null,
      scheduled_time: scheduled_time || null,
      price: price || null,
    };

    const { data: job, error } = await supabase.from('jobs').insert(insert).select().single();
    if (error) return res.status(500).json({ error: 'Failed to create booking' });

    // Optionally store insurance flag in a related table or augment job (schema-dependent)
    // For now, echo it back so the client can persist elsewhere if needed
    return res.status(201).json({ job, insurance_selected: !!insurance_selected });
  } catch (err) {
    console.error('Create booking error:', err);
    return res.status(500).json({ error: 'Failed to create booking' });
  }
});

module.exports = router;
