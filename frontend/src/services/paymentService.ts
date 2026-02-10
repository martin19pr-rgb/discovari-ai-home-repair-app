import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

export const paymentService = {
  // Process payment for a job
  async processPayment(
    jobId: string, 
    paymentMethod: 'card' | 'paypal' | 'bank',
    paymentDetails: any
  ) {
    try {
      const response = await fetch('/api/payments/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${await this.getAuthToken()}`
        },
        body: JSON.stringify({
          jobId,
          paymentMethod,
          ...paymentDetails
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Payment processing failed');
      }

      const { clientSecret } = await response.json();
      
      if (paymentMethod === 'card') {
        const stripe = await stripePromise;
        if (!stripe) throw new Error('Stripe failed to initialize');
        
        const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: paymentDetails.cardElement,
            billing_details: {
              name: paymentDetails.cardholderName,
            },
          },
          setup_future_usage: paymentDetails.saveCard ? 'off_session' : undefined,
        });

        if (error) {
          throw new Error(error.message || 'Payment failed');
        }

        return paymentIntent;
      } else if (paymentMethod === 'paypal') {
        // Handle PayPal payment
        // This would typically redirect to PayPal for authentication
        window.location.href = `/api/payments/paypal/create?jobId=${jobId}&clientSecret=${clientSecret}`;
        return null;
      } else if (paymentMethod === 'bank') {
        // Handle bank transfer
        const response = await fetch('/api/payments/bank-transfer', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${await this.getAuthToken()}`
          },
          body: JSON.stringify({
            jobId,
            ...paymentDetails,
            clientSecret
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Bank transfer setup failed');
        }

        return await response.json();
      }
    } catch (error) {
      console.error('Payment error:', error);
      throw error;
    }
  },

  // Get payment history for a user
  async getPaymentHistory(userId: string) {
    const response = await fetch(`/api/payments/history?userId=${userId}`, {
      headers: {
        'Authorization': `Bearer ${await this.getAuthToken()}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch payment history');
    }

    return response.json();
  },

  // Get payment details for a specific job
  async getPaymentDetails(jobId: string) {
    const response = await fetch(`/api/payments/details?jobId=${jobId}`, {
      headers: {
        'Authorization': `Bearer ${await this.getAuthToken()}`
      }
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch payment details');
    }

    return response.json();
  },

  // Request a refund for a payment
  async requestRefund(paymentIntentId: string, reason: string) {
    const response = await fetch('/api/payments/refund', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await this.getAuthToken()}`
      },
      body: JSON.stringify({
        paymentIntentId,
        reason
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Refund request failed');
    }

    return response.json();
  },

  // Helper function to get auth token
  private async getAuthToken(): Promise<string> {
    // Get the current session from Supabase
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || '';
  }
};

// Make supabase available for the getAuthToken method
import { supabase } from '../lib/supabaseClient';
