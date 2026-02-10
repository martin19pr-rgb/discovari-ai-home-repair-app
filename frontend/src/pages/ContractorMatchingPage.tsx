import { useState, useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useNavigate, useParams } from "react-router-dom";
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
  ArrowLeft,
  Loader2,
  MapPin,
  Search,
  Zap,
  AlertCircle,
  Map,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useRealtimeContractors } from "@/hooks/useRealtimeContractors";
import { ContractorCard } from "@/components/ContractorCard";
import { SlotPicker } from "@/components/SlotPicker";
import { Input } from "@/components/ui/input";
import { requestQuote, createBooking } from "@/api/bookings";

interface Report {
  id: string;
  ai_analysis: {
    reasoning?: Record<string, unknown>;
  };
  price_calc?: Record<string, unknown>;
}

const ContractorMatchingPage = () => {
  const authResult = useAuth() as {
    isSignedIn: boolean;
    user?: { id: string; fullName?: string };
  };
  const { isSignedIn, user } = authResult;
  const navigate = useNavigate();
  const { reportId } = useParams();
  const { toast } = useToast();

  const [report, setReport] = useState<Report | null>(null);
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [radius, setRadius] = useState(50);
  const [selectedContractor, setSelectedContractor] = useState<string | null>(
    null
  );
  const [showSlotPicker, setShowSlotPicker] = useState(false);
  const [contractorSlots, setContractorSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const { contractors, loading: contractorsLoading, error: contractorsError } =
    useRealtimeContractors(userLocation?.lat, userLocation?.lng, radius);

  // Fetch report and get user location
  useEffect(() => {
    const initPage = async () => {
      if (!isSignedIn || !reportId || !user?.id) {
        navigate("/");
        return;
      }

      try {
        setInitialLoading(true);

        // Fetch report
        const reportResponse = await fetch(`/api/ai/reports/${user.id}`);
        if (!reportResponse.ok) throw new Error("Failed to fetch report");

        const reportData = await reportResponse.json();
        const foundReport = reportData.reports?.find(
          (r: Report) => r.id === reportId
        );

        if (!foundReport) {
          toast({
            variant: "destructive",
            title: "Report not found",
          });
          navigate("/diagnosis");
          return;
        }

        setReport(foundReport);

        // Get user location from browser geolocation
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              setUserLocation({
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              });
            },
            (error) => {
              console.error("Geolocation error:", error);
              // Default to Limpopo, South Africa center if geolocation fails
              setUserLocation({
                lat: -23.8103,
                lng: 29.875,
              });
            }
          );
        }
      } catch (error) {
        console.error("Init error:", error);
        toast({
          variant: "destructive",
          title: "Error loading page",
        });
        navigate("/diagnosis");
      } finally {
        setInitialLoading(false);
      }
    };

    initPage();
  }, [isSignedIn, reportId, user?.id, navigate, toast]);

  const handleRequestQuote = async (contractorId: string) => {
    if (!user?.id || !reportId) return;

    try {
      setLoading(true);
      await requestQuote({
        homeownerId: user.id,
        contractorId,
        reportId,
        message: "Requesting quote for damage report",
      });

      toast({
        title: "Quote requested",
        description: "The contractor will respond with a quote shortly.",
      });

      setSelectedContractor(null);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to request quote",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBookSlot = async (contractorId: string) => {
    const contractor = contractors.find((c) => c.user_id === contractorId);
    if (contractor?.appointment_slots) {
      setSelectedContractor(contractorId);
      setContractorSlots(contractor.appointment_slots);
      setShowSlotPicker(true);
    }
  };

  const handleSlotSelected = async (slot: string, note: string) => {
    if (!user?.id || !reportId || !selectedContractor) return;

    try {
      setLoading(true);
      await createBooking({
        homeownerId: user.id,
        contractorId: selectedContractor,
        reportId,
        appointmentTime: slot,
      });

      toast({
        title: "Booking confirmed",
        description: "You will be notified when the contractor accepts.",
      });

      // Redirect to tracking page
      const bookingResponse = await fetch(`/api/bookings/user/${user.id}`);
      const { bookings } = await bookingResponse.json();
      const newBooking = bookings?.[0];

      if (newBooking) {
        navigate(`/tracking/${newBooking.id}`);
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Booking failed",
        description:
          error instanceof Error ? error.message : "Failed to create booking",
      });
    } finally {
      setLoading(false);
      setShowSlotPicker(false);
    }
  };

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

  if (initialLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          </div>
          <p className="text-lg">Finding contractors near you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4 px-4 py-4 lg:px-8">
          <Link to={`/diagnosis/${reportId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Find Contractors</h1>
            <p className="text-sm text-muted-foreground">
              Available professionals near you
            </p>
          </div>
        </div>
      </header>

      <main className="px-4 py-8 lg:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Search and Filter */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Search Nearby
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {userLocation && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>
                    Location: {userLocation.lat.toFixed(2)}, {userLocation.lng.toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-sm font-medium">Search Radius (km)</label>
                  <Input
                    type="number"
                    min="5"
                    max="200"
                    value={radius}
                    onChange={(e) => setRadius(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div className="flex items-end">
                  <Button variant="outline">
                    <Map className="h-4 w-4 mr-2" />
                    View Map
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contractors List */}
          {showSlotPicker && selectedContractor ? (
            <div className="max-w-2xl mx-auto">
              <SlotPicker
                slots={contractorSlots}
                contractorName={
                  contractors.find((c) => c.user_id === selectedContractor)
                    ?.user?.name || "Contractor"
                }
                onSelect={handleSlotSelected}
                onCancel={() => {
                  setShowSlotPicker(false);
                  setSelectedContractor(null);
                }}
                loading={loading}
              />
            </div>
          ) : (
            <>
              {contractorsError && (
                <Card className="mb-6 border-red-200 bg-red-50">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-red-900">
                          Error loading contractors
                        </p>
                        <p className="text-sm text-red-800">{contractorsError}</p>
                        <Button
                          size="sm"
                          onClick={() => window.location.reload()}
                          className="mt-2"
                        >
                          Retry
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {contractorsLoading ? (
                <div className="text-center py-12">
                  <Loader2 className="h-8 w-8 text-primary animate-spin mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Searching for available contractors...
                  </p>
                </div>
              ) : contractors.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                      Found {contractors.length} contractor
                      {contractors.length !== 1 ? "s" : ""}
                    </h2>
                    <Badge variant="outline">
                      within {radius} km
                    </Badge>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {contractors.map((contractor) => (
                      <ContractorCard
                        key={contractor.user_id}
                        id={contractor.user_id}
                        name={contractor.user?.name || "Contractor"}
                        specialty={contractor.plumbing_role || "General Contractor"}
                        rating={contractor.rating}
                        completedJobs={contractor.completed_jobs}
                        totalJobs={contractor.total_jobs}
                        distance={contractor.distance || 0}
                        distanceText={contractor.distanceText || "Distance unknown"}
                        eta={contractor.durationMinutes || 0}
                        etaText={contractor.durationText || "ETA unknown"}
                        status={contractor.status}
                        hasSlots={
                          contractor.appointment_slots &&
                          contractor.appointment_slots.length > 0
                        }
                        onRequestQuote={handleRequestQuote}
                        onBookSlot={handleBookSlot}
                        loading={loading}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <Card>
                  <CardContent className="pt-12 pb-12 text-center space-y-4">
                    <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto" />
                    <div>
                      <h3 className="font-semibold text-lg mb-2">
                        No contractors available
                      </h3>
                      <p className="text-muted-foreground mb-4">
                        Try expanding your search radius or check back later
                      </p>
                      <Button
                        onClick={() => setRadius(Math.min(radius + 10, 200))}
                        variant="outline"
                      >
                        <Zap className="h-4 w-4 mr-2" />
                        Expand Search Area
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default ContractorMatchingPage;
