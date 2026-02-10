import { useState } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { AlertCircle } from "lucide-react";

interface PaymentFormProps {
  bookingId: string;
  amount: number;
  homeownerId: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function PaymentForm({
  bookingId,
  amount,
  homeownerId,
  onSuccess,
  onError,
}: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!stripe || !elements) {
      setError("Payment system not available");
      return;
    }

    setLoading(true);

    try {
      // 1. Create payment intent on backend
      const intentResponse = await fetch("/api/payments/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          amount,
          userId: homeownerId,
        }),
      });

      if (!intentResponse.ok) {
        throw new Error("Failed to create payment intent");
      }

      const { client_secret, intent_id } = await intentResponse.json();

      // 2. Confirm payment with Stripe
      const result = await stripe.confirmCardPayment(client_secret, {
        payment_method: {
          card: elements.getElement(CardElement)!,
          billing_details: {},
        },
      });

      if (result.error) {
        setError(result.error.message || "Payment failed");
        onError?.(result.error.message || "Payment failed");
      } else if (result.paymentIntent.status === "succeeded") {
        // 3. Confirm payment on backend
        const confirmResponse = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentIntentId: intent_id,
            bookingId,
            userId: homeownerId,
          }),
        });

        if (!confirmResponse.ok) {
          throw new Error("Failed to confirm payment");
        }

        toast({
          title: "Success",
          description: "Payment confirmed successfully",
        });

        onSuccess?.();
      }
    } catch (err: any) {
      const errorMessage = err.message || "Payment processing failed";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
      onError?.(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Details</CardTitle>
        <CardDescription>
          Pay R{amount.toFixed(2)} to confirm your booking
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Error Message */}
          {error && (
            <div className="flex gap-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          {/* Card Element */}
          <div className="p-4 border border-gray-300 rounded-lg">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: "16px",
                    color: "#424770",
                    "::placeholder": {
                      color: "#aab7c4",
                    },
                  },
                  invalid: {
                    color: "#9e2146",
                  },
                },
              }}
            />
          </div>

          {/* Summary */}
          <div className="space-y-2 p-4 bg-gray-50 rounded-lg">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Amount</span>
              <span className="font-semibold">R{amount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Currency</span>
              <span className="font-semibold">ZAR (South African Rand)</span>
            </div>
          </div>

          {/* Info */}
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
            <p>Your payment is secure and encrypted using Stripe.</p>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={!stripe || loading}
            className="w-full"
            size="lg"
          >
            {loading ? "Processing Payment..." : `Pay R${amount.toFixed(2)}`}
          </Button>

          {/* Test Card Info */}
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600">
            <p className="font-semibold mb-1">Test Card (Stripe Testing):</p>
            <p>Card: 4242 4242 4242 4242</p>
            <p>Exp: Any future date (e.g., 12/25)</p>
            <p>CVC: Any 3 digits (e.g., 123)</p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      className="mb-3 h-6 w-6"
                    >
                      <rect width="20" height="14" x="2" y="5" rx="2" />
                      <path d="M2 10h20" />
                    </svg>
                    Card
                  </Label>
                </div>
                <div>
                  <RadioGroupItem value="paypal" id="paypal" className="peer sr-only" />
                  <Label
                    htmlFor="paypal"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="mb-3 h-6 w-6 text-blue-600"
                    >
                      <path d="M7.5 3.25c-3.31 0-6 2.69-6 6 0 2.45 1.5 4.56 3.6 5.5l-.7 2.8 3.2-1.9c.5.15 1 .25 1.5.25 3.31 0 6-2.69 6-6s-2.69-6-6-6z" />
                      <path d="M12 1.5c-4.14 0-7.5 3.36-7.5 7.5s3.36 7.5 7.5 7.5 7.5-3.36 7.5-7.5-3.36-7.5-7.5-7.5z" opacity=".3" />
                    </svg>
                    PayPal
                  </Label>
                </div>
                <div>
                  <RadioGroupItem value="bank" id="bank" className="peer sr-only" />
                  <Label
                    htmlFor="bank"
                    className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      className="mb-3 h-6 w-6"
                    >
                      <rect width="20" height="14" x="2" y="5" rx="2" />
                      <path d="M2 10h20" />
                      <path d="M2 17h20" />
                    </svg>
                    Bank Transfer
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {paymentMethod === 'card' && (
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="card-number">Card Number</Label>
                  <div className="rounded-md border border-input px-3 py-2">
                    <CardNumberElement 
                      id="card-number"
                      options={{
                        style: {
                          base: {
                            fontSize: '16px',
                            color: '#424770',
                            '::placeholder': {
                              color: '#aab7c4',
                            },
                          },
                          invalid: {
                            color: '#9e2146',
                          },
                        },
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="expiry">Expiry Date</Label>
                    <div className="rounded-md border border-input px-3 py-2">
                      <CardExpiryElement 
                        id="expiry"
                        options={{
                          style: {
                            base: {
                              fontSize: '16px',
                              color: '#424770',
                              '::placeholder': {
                                color: '#aab7c4',
                              },
                            },
                          },
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="cvc">CVC</Label>
                    <div className="rounded-md border border-input px-3 py-2">
                      <CardCvcElement 
                        id="cvc"
                        options={{
                          style: {
                            base: {
                              fontSize: '16px',
                              color: '#424770',
                              '::placeholder': {
                                color: '#aab7c4',
                              },
                            },
                          },
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="save-card"
                    checked={saveCard}
                    onChange={(e) => setSaveCard(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <Label htmlFor="save-card" className="text-sm">
                    Save card for future payments
                  </Label>
                </div>
              </div>
            )}

            {paymentMethod === 'paypal' && (
              <div className="rounded-md border p-6 text-center">
                <p>You'll be redirected to PayPal to complete your payment securely.</p>
                <Button type="button" variant="outline" className="mt-4 w-full max-w-xs">
                  Continue with PayPal
                </Button>
              </div>
            )}

            {paymentMethod === 'bank' && (
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label htmlFor="account-number">Account Number</Label>
                  <Input id="account-number" placeholder="Enter account number" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="routing-number">Routing Number</Label>
                  <Input id="routing-number" placeholder="Enter routing number" />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="account-name">Account Holder Name</Label>
                  <Input id="account-name" placeholder="Enter account holder name" />
                </div>
              </div>
            )}

            <div className="pt-4">
              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>$120.00</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Fee</span>
                  <span>$15.00</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Total</span>
                  <span className="text-lg">$135.00</span>
                </div>
              </div>

              <Button type="submit" className="mt-6 w-full" size="lg">
                Pay $135.00
              </Button>

              <p className="mt-4 text-center text-sm text-muted-foreground">
                Your payment is secure and encrypted. We do not store your payment details.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
