import { Router, Request, Response } from "express";
import Stripe from "stripe";
import { supabaseAdmin } from "../services/supabaseAdmin";
import express from "express";

const router = Router();

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2023-10-16",
});

// Create payment intent
router.post("/create-intent", async (req: Request, res: Response) => {
  try {
    const { bookingId, amountCents } = req.body;

    if (!bookingId || !amountCents) {
      return res.status(400).json({ error: "Booking ID and amount required" });
    }

    // Verify booking exists
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .select("*")
      .eq("id", bookingId)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    // Create Stripe payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountCents,
      currency: "zar", // South African Rand
      metadata: {
        bookingId,
        homeownerId: booking.homeowner_id,
        contractorId: booking.contractor_id,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    // Save payment record
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("payments")
      .insert({
        booking_id: bookingId,
        stripe_intent_id: paymentIntent.id,
        amount_cents: amountCents,
        status: "pending",
      })
      .select()
      .single();

    if (paymentError) throw paymentError;

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentId: payment.id,
    });
  } catch (error: any) {
    console.error("Create payment intent error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Confirm payment (webhook from Stripe)
router.post("/stripe-webhook", async (req: Request, res: Response) => {
  const sig = req.headers["stripe-signature"]!;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.log(`Webhook signature verification failed.`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;
      case "payment_intent.payment_failed":
        await handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error("Webhook processing error:", error);
    res.status(500).json({ error: error.message });
  }
});

async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  const { bookingId } = paymentIntent.metadata;

  // Update payment status
  const { error: paymentError } = await supabaseAdmin
    .from("payments")
    .update({
      status: "succeeded",
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_intent_id", paymentIntent.id);

  if (paymentError) throw paymentError;

  // Update booking payment status
  const { error: bookingError } = await supabaseAdmin
    .from("bookings")
    .update({
      payment_status: "paid",
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId);

  if (bookingError) throw bookingError;

  console.log(`Payment succeeded for booking ${bookingId}`);
}

async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  const { bookingId } = paymentIntent.metadata;

  // Update payment status
  const { error: paymentError } = await supabaseAdmin
    .from("payments")
    .update({
      status: "failed",
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_intent_id", paymentIntent.id);

  if (paymentError) throw paymentError;

  // Update booking payment status
  const { error: bookingError } = await supabaseAdmin
    .from("bookings")
    .update({
      payment_status: "failed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId);

  if (bookingError) throw bookingError;

  console.log(`Payment failed for booking ${bookingId}`);
}

// Get payment status
router.get("/:paymentId", async (req: Request, res: Response) => {
  try {
    const { paymentId } = req.params;

    const { data: payment, error } = await supabaseAdmin
      .from("payments")
      .select(
        `
        *,
        booking:bookings(id, status, homeowner_id, contractor_id)
      `,
      )
      .eq("id", paymentId)
      .single();

    if (error) throw error;

    if (!payment) {
      return res.status(404).json({ error: "Payment not found" });
    }

    res.json({ payment });
  } catch (error: any) {
    console.error("Get payment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get payments for booking
router.get("/booking/:bookingId", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;

    const { data: payments, error } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("booking_id", bookingId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ payments: payments || [] });
  } catch (error: any) {
    console.error("Get booking payments error:", error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/payments/history/:userId - Get payment history for user
router.get("/history/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { type = "made" } = req.query; // 'made' = homeowner paying, 'received' = contractor receiving

    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    let query = supabaseAdmin.from("payments").select("*");

    if (type === "made") {
      query = query.eq("homeowner_id", userId);
    } else if (type === "received") {
      query = query.eq("contractor_id", userId);
    }

    const { data, error } = await query.order("created_at", {
      ascending: false,
    });

    if (error) throw error;

    res.json({ payments: data || [] });
  } catch (error: any) {
    console.error("Payment history error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/payments/webhook - Stripe webhook
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response) => {
    const sig = req.headers["stripe-signature"] as string;
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET || "",
      );
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle payment_intent.succeeded event
    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      console.log("Payment intent succeeded:", paymentIntent.id);

      try {
        const { bookingId } = paymentIntent.metadata;

        // Update booking status to completed
        const { error } = await supabaseAdmin
          .from("bookings")
          .update({
            status: "completed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", bookingId);

        if (error) throw error;

        console.log("Booking completed:", bookingId);
      } catch (error: any) {
        console.error("Webhook processing error:", error);
      }
    }

    res.json({ received: true });
  },
);

export default router;
