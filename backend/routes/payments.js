const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const { supabase } = require('../supabase');
const { requireAuth } = require('../middleware/auth');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

async function createPaymentIntentHandler(req, res) {
  try {
    const { jobId, amount, currency = 'ZAR' } = req.body || {};
    if (!jobId || !amount) return res.status(400).json({ error: 'jobId and amount required' });

    // verify job belongs to user
    const { data: job, error: jobErr } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', jobId)
      .single();
    if (jobErr || !job) return res.status(404).json({ error: 'Job not found' });
    if (job.user_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(Number(amount) * 100),
      currency: String(currency).toLowerCase(),
      metadata: { jobId, userId: req.user.id },
      automatic_payment_methods: { enabled: true },
    });

    // save payment record (best-effort)
    await supabase.from('payments').insert({
      job_id: jobId,
      amount: Number(amount),
      currency: String(currency).toUpperCase(),
      status: 'pending',
      payment_intent_id: intent.id,
    });

    return res.json({ clientSecret: intent.client_secret, paymentIntentId: intent.id });
  } catch (err) {
    console.error('Create intent error:', err);
    return res.status(500).json({ error: 'Failed to create payment intent' });
  }
}

// POST /api/payments/intent
router.post('/intent', requireAuth, createPaymentIntentHandler);
// Back-compat alias for existing frontend call
router.post('/create-payment-intent', requireAuth, createPaymentIntentHandler);

module.exports = router;
