import { useState, useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowLeft,
  MapPin,
  Clock,
  DollarSign,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye,
  CreditCard,
} from "lucide-react";
import { Link } from "react-router-dom";
import homeownerApi from "@/api/homeowner";

interface LocationState {
  reportId?: string;
  contractor?: {
    id: string;
    name: string;
    rating: number;
    quote: number;
    location?: string;
    eta?: number;
    phone?: string;
  };
  booking?: {
    id: string;
    status: string;
  };
  estimatedCost?: number;
  hasInsurance?: boolean;
}

const BookingTrackingPage = () => {
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();
  const { bookingId } = useParams();
  const location = useLocation();
  const { toast } = useToast();

  const [bookingStatus, setBookingStatus] = useState("requested");
  const [paymentStep, setPaymentStep] = useState<
    "quote" | "payment" | "complete" | null
  >(null);
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [processing, setProcessing] = useState(false);

  const state = location.state as LocationState;
  const contractor = state?.contractor;
  const booking = state?.booking;
  const estimatedCost = state?.estimatedCost;

  if (!isSignedIn) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="mb-4 text-lg">Please sign in first</p>
          <Button onClick={() => navigate("/")}>Go to Home</Button>
        </div>
      </div>
    );
  }

  const handleAcceptQuote = () => {
    setPaymentStep("payment");
    toast({
      title: "Quote accepted",
      description: "Proceed to payment to confirm the booking",
    });
  };

  const handlePayment = async () => {
    if (!cardNumber || !cardExpiry || !cardCvc) {
      toast({
        variant: "destructive",
        title: "Missing payment details",
        description: "Please fill in all card fields",
      });
      return;
    }

    setProcessing(true);

    try {
      // Create payment intent
      const intent = await homeownerApi.payment.createPaymentIntent(
        estimatedCost,
        bookingId || `booking_${Date.now()}`,
      );

      // Confirm payment
      await homeownerApi.payment.confirmPayment(intent.id, "pm_mock");

      setPaymentStep("complete");
      setBookingStatus("confirmed");

      toast({
        title: "Payment successful",
        description: "Booking confirmed! Contractor will arrive soon.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Payment failed",
        description:
          error instanceof Error ? error.message : "Failed to process payment",
      });
    } finally {
      setProcessing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "requested":
        return "bg-yellow-50 border-yellow-200 text-yellow-900";
      case "accepted":
        return "bg-blue-50 border-blue-200 text-blue-900";
      case "confirmed":
        return "bg-green-50 border-green-200 text-green-900";
      case "on-site":
        return "bg-purple-50 border-purple-200 text-purple-900";
      default:
        return "bg-gray-50 border-gray-200 text-gray-900";
    }
  };

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4 px-4 py-4 lg:px-8">
          <Link to={`/matching/${state?.reportId || ""}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Booking Tracking</h1>
            <p className="text-sm text-muted-foreground">
              Booking ID: {bookingId}
            </p>
          </div>
        </div>
      </header>

      <main className="px-4 py-8 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Booking Status */}
          <Card className={`border-2 ${getStatusColor(bookingStatus)}`}>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Booking Status</CardTitle>
                  <CardDescription>
                    {contractor?.name} has received your request
                  </CardDescription>
                </div>
                <Badge className="capitalize">{bookingStatus}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {bookingStatus === "requested" && (
                  <div className="flex items-start gap-3">
                    <Loader2 className="h-5 w-5 text-yellow-600 animate-spin flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Waiting for Response</p>
                      <p className="text-sm text-muted-foreground">
                        {contractor?.name} will respond within 1 hour
                      </p>
                    </div>
                  </div>
                )}
                {bookingStatus === "accepted" && (
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Contractor Accepted</p>
                      <p className="text-sm text-muted-foreground">
                        {contractor?.name} is ready. Review the quote below.
                      </p>
                    </div>
                  </div>
                )}
                {bookingStatus === "confirmed" && (
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium">Booking Confirmed</p>
                      <p className="text-sm text-muted-foreground">
                        Payment received. {contractor?.name} will be at your
                        location soon.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Contractor Details */}
          <Card>
            <CardHeader>
              <CardTitle>Your Contractor</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-lg">
                      {contractor?.name}
                    </h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <MapPin className="h-4 w-4" />
                      {contractor?.location}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">ETA:</p>
                    <p className="font-semibold">{contractor?.eta}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <a href={`tel:${contractor?.phone}`}>
                    <Button variant="outline" size="sm" className="gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Call
                    </Button>
                  </a>
                  <Button variant="outline" size="sm" className="gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Message
                  </Button>
                  <Button variant="outline" size="sm" className="gap-2">
                    <Eye className="h-4 w-4" />
                    View Profile
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quote Section */}
          {paymentStep !== "payment" && paymentStep !== "complete" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Repair Quote
                </CardTitle>
                <CardDescription>
                  Final quote from {contractor?.name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Base Cost:</span>
                    <span>R{(estimatedCost * 0.95).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Labor:</span>
                    <span>R{(estimatedCost * 0.05).toLocaleString()}</span>
                  </div>
                  {state?.hasInsurance && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Insurance Discount (20%):</span>
                      <span>-R{(estimatedCost * 0.2).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-2 flex justify-between font-semibold">
                    <span>Total:</span>
                    <span className="text-primary">
                      R{estimatedCost.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900">
                  <p className="font-medium mb-2">Payment Protection</p>
                  <p>
                    Payment will be held securely until you confirm the work is
                    completed to your satisfaction. You have full refund
                    protection.
                  </p>
                </div>

                <Button onClick={handleAcceptQuote} className="w-full">
                  Accept & Proceed to Payment
                  <CreditCard className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Payment Section */}
          {paymentStep === "payment" && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Details</CardTitle>
                <CardDescription>
                  Secure payment via Stripe (Test Mode)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-900">
                  <p className="font-medium mb-1">Test Card Details:</p>
                  <p>Card: 4242 4242 4242 4242</p>
                  <p>Expiry: 12/25 | CVC: 123</p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium block mb-1">
                      Card Number
                    </label>
                    <Input
                      placeholder="4242 4242 4242 4242"
                      value={cardNumber}
                      onChange={(e) =>
                        setCardNumber(
                          e.target.value.replace(/\D/g, "").slice(0, 16),
                        )
                      }
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm font-medium block mb-1">
                        Expiry (MM/YY)
                      </label>
                      <Input
                        placeholder="12/25"
                        value={cardExpiry}
                        onChange={(e) => {
                          let value = e.target.value.replace(/\D/g, "");
                          if (value.length >= 2) {
                            value = value.slice(0, 2) + "/" + value.slice(2, 4);
                          }
                          setCardExpiry(value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium block mb-1">
                        CVC
                      </label>
                      <Input
                        placeholder="123"
                        value={cardCvc}
                        onChange={(e) =>
                          setCardCvc(
                            e.target.value.replace(/\D/g, "").slice(0, 4),
                          )
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4 text-sm text-yellow-900">
                  <p className="font-medium mb-1">Amount to Pay</p>
                  <p className="text-2xl font-bold text-yellow-900">
                    R{estimatedCost.toLocaleString()}
                  </p>
                </div>

                <Button
                  onClick={handlePayment}
                  disabled={processing}
                  className="w-full"
                >
                  {processing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="mr-2 h-4 w-4" />
                      Pay R{estimatedCost.toLocaleString()}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Payment Complete */}
          {paymentStep === "complete" && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-12 pb-12 text-center space-y-4">
                <div className="flex justify-center">
                  <CheckCircle className="h-16 w-16 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-green-900">
                    Payment Confirmed!
                  </h3>
                  <p className="text-muted-foreground mt-2">
                    Your booking is confirmed. {contractor?.name} will be at
                    your location soon.
                  </p>
                </div>
                <Button
                  onClick={() => navigate("/dashboard")}
                  className="mx-auto"
                >
                  Back to Dashboard
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Job Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  { status: "Job Requested", time: "5 mins ago", done: true },
                  {
                    status: "Contractor Response Pending",
                    time: "In progress",
                    done: bookingStatus !== "requested",
                  },
                  {
                    status: "Payment Processing",
                    time: "Next",
                    done: paymentStep === "complete",
                  },
                  {
                    status: "Contractor On The Way",
                    time: "Soon",
                    done: false,
                  },
                  { status: "Work in Progress", time: "Later", done: false },
                  { status: "Job Completed", time: "Later", done: false },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-sm ${
                        item.done
                          ? "bg-green-600 text-white"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {item.done ? "✓" : i + 1}
                    </div>
                    <div className="flex-1 pt-0.5">
                      <p className="font-medium text-sm">{item.status}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default BookingTrackingPage;
