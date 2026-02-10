import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  // Match installed Stripe typings (v20+)
  apiVersion: '2025-12-15.clover',
});

// POST /api/payments/create-payment-intent - Create a payment intent
export async function createPaymentIntent(req: NextApiRequest, res: NextApiResponse) {
  const { amount, currency = 'usd', jobId } = req.body;
  
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Verify the job exists and belongs to the user
  const { data: job, error: jobError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .eq('user_id', user.id)
    .single();

  if (jobError || !job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  try {
    // Create a PaymentIntent with the order amount and currency
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Amount in cents
      currency: currency.toLowerCase(),
      metadata: { jobId, userId: user.id },
    });

    // Save the payment intent to the database
    const { error: paymentError } = await supabase
      .from('payments')
      .insert([{
        job_id: jobId,
        amount: amount,
        currency: currency.toUpperCase(),
        status: 'pending',
        payment_intent_id: paymentIntent.id,
      }]);

    if (paymentError) {
      console.error('Error saving payment:', paymentError);
      // We don't want to fail the request if we can't save to the DB
    }

    return res.status(200).json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (err) {
    console.error('Error creating payment intent:', err);
    return res.status(500).json({ error: 'Failed to create payment intent' });
  }
}

// Webhook handler for Stripe events
async function handleWebhook(req: NextApiRequest, res: NextApiResponse) {
  const sig = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  
  if (!webhookSecret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set');
    return res.status(500).json({ error: 'Webhook error' });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      webhookSecret
    );
  } catch (err: any) {
    console.error(`Webhook Error: ${err.message}`);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object as Stripe.PaymentIntent;
      await handlePaymentIntentSucceeded(paymentIntent);
      break;
    case 'payment_intent.payment_failed':
      const failedPaymentIntent = event.data.object as Stripe.PaymentIntent;
      await handlePaymentIntentFailed(failedPaymentIntent);
      break;
    // ... handle other event types
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  // Return a 200 response to acknowledge receipt of the event
  res.status(200).json({ received: true });
}

// Helper function to handle successful payment
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const { id: paymentIntentId, metadata, amount } = paymentIntent;
  const jobId = metadata.jobId;
  
  if (!jobId) {
    console.error('No jobId in payment intent metadata');
    return;
  }

  // Update payment status in the database
  const { error: paymentError } = await supabase
    .from('payments')
    .update({
      status: 'succeeded',
      payment_method: paymentIntent.payment_method_types?.[0],
      updated_at: new Date().toISOString(),
    })
    .eq('payment_intent_id', paymentIntentId);

  if (paymentError) {
    console.error('Error updating payment status:', paymentError);
    return;
  }

  // Update job status to 'assigned' if it was pending
  const { error: jobError } = await supabase
    .from('jobs')
    .update({
      status: 'assigned',
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)
    .eq('status', 'pending');

  if (jobError) {
    console.error('Error updating job status:', jobError);
  }
}

// Helper function to handle failed payment
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  const paymentIntentId = paymentIntent.id;
  
  // Update payment status in the database
  const { error } = await supabase
    .from('payments')
    .update({
      status: 'failed',
      updated_at: new Date().toISOString(),
    })
    .eq('payment_intent_id', paymentIntentId);

  if (error) {
    console.error('Error updating failed payment status:', error);
  }
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Check if this is a webhook request
  if (req.headers['stripe-signature']) {
    return handleWebhook(req, res);
  }

  // Otherwise, it's a regular API request
  return createPaymentIntent(req, res);
}

export const config = {
  api: {
    bodyParser: false, // Let the webhook handler parse the raw body
  },
};

export default handler;
