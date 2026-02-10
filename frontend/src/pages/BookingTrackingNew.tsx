import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth, SignedIn } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  useRealtimeBookings,
  useContractorTracking,
} from "@/hooks/useRealtime";
import VoiceAssistantEnhanced from "@/components/VoiceAssistantEnhanced";
import {
  MapPin,
  Clock,
  User,
  Phone,
  Star,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface BookingDetails {
  id: string;
  status: "requested" | "accepted" | "in_progress" | "completed" | "cancelled";
  homeowner_id: string;
  contractor_id: string;
  appointment_slot?: string;
  quote_amount?: number;
  homeowner?: {
    name: string;
    phone: string;
    address: string;
  };
  contractor?: {
    user_id: string;
    status: string;
    current_location?: {
      lat: number;
      lng: number;
      timestamp: string;
    };
    user?: {
      name: string;
      phone: string;
      email: string;
    };
    rating?: number;
    total_jobs?: number;
  };
}

export default function BookingTracking() {
  return (
    <SignedIn>
      <BookingTrackingContent />
    </SignedIn>
  );
}

function BookingTrackingContent() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const authResult = useAuth() as { user?: { id: string; fullName?: string } };
  const { user } = authResult;
  const { toast } = useToast();
  const [userRole, setUserRole] = useState<"homeowner" | "contractor" | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [eta, setEta] = useState<number | null>(null);

  // Fetch user role
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const { data, error } = await supabase
          .from("users")
          .select("role")
          .eq("clerk_user_id", user?.id)
          .single();

        if (error) throw error;
        setUserRole(data.role);
      } catch (error: Error | unknown) {
        console.error("User fetch error:", error);
        toast({
          title: "Error",
          description: "Failed to load user info",
          variant: "destructive",
        });
      }
    };

    if (user?.id) {
      fetchUserRole();
    }
  }, [user?.id, toast]);

  // Fetch initial booking details
  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingId) return;

      try {
        const { data, error } = await supabase
          .from("bookings")
          .select(
            `
            *,
            homeowner:users!homeowner_id(name, phone, address),
            contractor:contractor_profiles!contractor_id(
              *,
              user:users(id, name, phone, email)
            )
          `,
          )
          .eq("id", bookingId)
          .single();

        if (error) throw error;
        setBooking(data);
      } catch (error: Error | unknown) {
        console.error("Booking fetch error:", error);
        toast({
          title: "Error",
          description: "Failed to load booking details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [bookingId, toast]);

  // Subscribe to realtime booking updates
  const { bookings } = useRealtimeBookings(user?.id || "");

  useEffect(() => {
    if (bookings.length > 0 && bookingId) {
      const realtimeBooking = bookings.find((b) => b.id === bookingId);
      if (realtimeBooking) {
        setBooking((prev) =>
          prev
            ? { ...prev, ...(realtimeBooking as BookingDetails) }
            : (realtimeBooking as BookingDetails),
        );
      }
    }
  }, [bookings, bookingId]);

  // Track contractor location and calculate distance
  const { contractor: trackedContractor, location } = useContractorTracking(
    bookingId || "",
  );

  useEffect(() => {
    if (trackedContractor && booking?.homeowner?.address) {
      // Update contractor info
      setBooking((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          contractor: {
            user_id: trackedContractor.user_id,
            status: trackedContractor.status,
            current_location: trackedContractor.current_location
              ? {
                  lat: trackedContractor.current_location.lat,
                  lng: trackedContractor.current_location.lng,
                  timestamp: new Date().toISOString(),
                }
              : undefined,
            user: {
              name: trackedContractor.user?.name || "",
              phone: trackedContractor.user?.phone || "",
              email: trackedContractor.user?.email || "",
            },
            rating: trackedContractor.rating,
            total_jobs: trackedContractor.total_jobs,
          },
        };
      });

      // Calculate distance (simplified - would use Google Maps in production)
      if (location) {
        // Mock distance calculation (in real app, use Google Maps Distance Matrix API)
        const mockDistance = Math.random() * 10 + 2; // 2-12 km
        setDistance(mockDistance);

        // Calculate ETA (15 km/h average speed in traffic)
        const mockEta = Math.ceil((mockDistance / 15) * 60);
        setEta(mockEta);
      }
    }
  }, [trackedContractor, location, booking?.homeowner?.address]);

  // Handle voice commands
  const handleVoiceCommand = (command: {
    action: string;
    parameters?: Record<string, string | number | boolean | null>;
  }) => {
    switch (command.action) {
      case "track_contractor":
        if (location) {
          toast({
            title: "Contractor Location",
            description: `${distance?.toFixed(1)}km away, ETA ${eta} minutes`,
          });
        }
        break;
      case "cancel_booking":
        if (confirm("Are you sure you want to cancel this booking?")) {
          handleCancelBooking();
        }
        break;
      case "rate_contractor":
        // Open rating dialog
        break;
    }
  };

  // Cancel booking
  const handleCancelBooking = async () => {
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "cancelled" })
        .eq("id", bookingId);

      if (error) throw error;

      toast({
        title: "Booking Cancelled",
        description: "The booking has been cancelled",
      });

      navigate("/dashboard");
    } catch (error: Error | unknown) {
      const errorMsg =
        error instanceof Error ? error.message : "Unknown error occurred";
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    }
  };

  // Update booking status (contractor action)
  const handleStatusUpdate = async (newStatus: string) => {
    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: newStatus })
        .eq("id", bookingId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Booking status changed to ${newStatus}`,
      });
    } catch (error: Error | unknown) {
      const errorMsg =
        error instanceof Error ? error.message : "Unknown error occurred";
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-r-transparent rounded-full" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card>
          <CardContent className="pt-6">
            <p className="text-gray-600">Booking not found</p>
            <Button onClick={() => navigate("/dashboard")} className="mt-4">
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isHomeowner = userRole === "homeowner";
  const isContractor = userRole === "contractor";
  const statusSteps = ["requested", "accepted", "in_progress", "completed"];
  const currentStep = statusSteps.indexOf(booking.status);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case "cancelled":
        return <XCircle className="h-5 w-5 text-red-500" />;
      case "in_progress":
        return <Clock className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Voice Assistant */}
        <VoiceAssistantEnhanced
          context="tracking"
          onCommand={handleVoiceCommand}
          onNavigate={navigate}
          defaultPersona="disco"
          autoSpeak={true}
        />

        {/* Header with Status */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                Booking #{booking.id?.slice(0, 8)}
              </h1>
              <p className="text-blue-100">
                Track your repair service in realtime
              </p>
            </div>
            <div className="text-right">
              {getStatusIcon(booking.status)}
              <Badge variant="outline" className="bg-white text-blue-600 mt-2">
                {booking.status.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>

        {/* Progress Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Service Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {statusSteps.map((step, index) => (
                <div key={step} className="flex items-center gap-4 flex-1">
                  <div
                    className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-white ${
                      index <= currentStep ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium capitalize">{step}</p>
                  </div>
                  {index < statusSteps.length - 1 && (
                    <div
                      className={`h-1 flex-1 ${
                        index < currentStep ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Location & Distance Info */}
        {booking.status !== "requested" && (
          <Card className="border-l-4 border-blue-500">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Contractor Location
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {location ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Distance</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {distance?.toFixed(1)}km
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Estimated Arrival</p>
                    <p className="text-2xl font-bold text-blue-600">{eta}min</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Last Update</p>
                    <p className="text-sm text-gray-700">
                      {location?.timestamp
                        ? new Date(location.timestamp).toLocaleTimeString()
                        : "N/A"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-4 bg-yellow-50 rounded text-yellow-800">
                  <AlertCircle className="h-5 w-5" />
                  <p>Waiting for contractor location update...</p>
                </div>
              )}

              {/* Mock Map Placeholder */}
              <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
                <p className="text-gray-600">Map integration coming soon</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Contractor Info */}
        {booking.contractor && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="h-5 w-5" />
                Contractor Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold text-lg mb-2">
                    {booking.contractor.user?.name}
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-gray-500" />
                      <a
                        href={`tel:${booking.contractor.user?.phone}`}
                        className="text-blue-600 hover:underline"
                      >
                        {booking.contractor.user?.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span>
                        {booking.contractor.rating?.toFixed(1) || "N/A"} rating
                      </span>
                    </div>
                    <div className="text-gray-600">
                      {booking.contractor.total_jobs || 0} jobs completed
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">Booking Details</p>
                  <div className="space-y-2">
                    {booking.appointment_slot && (
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">
                          {new Date(booking.appointment_slot).toLocaleString()}
                        </span>
                      </div>
                    )}
                    {booking.quote_amount && (
                      <div className="text-lg font-semibold text-emerald-600">
                        R{booking.quote_amount.toFixed(2)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Homeowner Address (for contractor) */}
        {isContractor && booking.homeowner && (
          <Card className="border-l-4 border-green-500">
            <CardHeader>
              <CardTitle className="text-lg">Service Location</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="font-semibold">{booking.homeowner.name}</p>
                <p className="text-sm text-gray-600 mt-1">
                  <MapPin className="inline h-4 w-4 mr-1" />
                  {booking.homeowner.address}
                </p>
                <p className="text-sm text-gray-600">
                  <Phone className="inline h-4 w-4 mr-1" />
                  {booking.homeowner.phone}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {isHomeowner &&
            booking.status !== "completed" &&
            booking.status !== "cancelled" && (
              <>
                {booking.status === "requested" && (
                  <Button variant="outline" className="w-full">
                    Message Contractor
                  </Button>
                )}
                <Button
                  variant="destructive"
                  onClick={handleCancelBooking}
                  className="w-full"
                >
                  Cancel Booking
                </Button>
              </>
            )}

          {isContractor && (
            <>
              {booking.status === "accepted" && (
                <Button
                  onClick={() => handleStatusUpdate("in_progress")}
                  className="w-full"
                >
                  Start Service
                </Button>
              )}
              {booking.status === "in_progress" && (
                <Button
                  onClick={() => handleStatusUpdate("completed")}
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                >
                  Mark Complete
                </Button>
              )}
            </>
          )}

          {booking.status === "completed" && (
            <Button onClick={() => navigate("/history")} className="w-full">
              View Invoice
            </Button>
          )}

          <Button
            variant="outline"
            onClick={() => navigate("/dashboard")}
            className="w-full"
          >
            Back to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
