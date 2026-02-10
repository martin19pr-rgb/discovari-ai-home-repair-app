import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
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
  MapPin,
  Navigation,
  Phone,
  Star,
  Clock,
  AlertCircle,
  Loader2,
  CheckCircle,
} from "lucide-react";
import homeownerApi from "@/api/homeowner";

interface Contractor {
  id: number;
  name: string;
  rating: number;
  reviews: number;
  distance: number;
  eta: number;
  quote: number;
  verified: boolean;
  latitude: number;
  longitude: number;
  status: "available" | "on-site" | "offline" | "en-route" | "arrived";
  currentAddress?: string;
  appointmentSlots: string[];
  phoneNumber?: string;
}

interface LocationState {
  reportId: string;
  damageType: string;
  severity: string;
}

const ContractorMapDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
    address: string;
  } | null>(null);
  const [customLocation, setCustomLocation] = useState("");
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [selectedContractor, setSelectedContractor] =
    useState<Contractor | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState(false);
  const locationWatchRef = useRef<number | null>(null);
  const trackerRef = useRef<(() => void) | null>(null);

  // Get user's current location
  const getCurrentLocation = async () => {
    setLoading(true);
    try {
      const location = await homeownerApi.geolocation.getCurrentLocation();
      const address = await homeownerApi.geolocation.getAddressFromCoordinates(
        location.latitude,
        location.longitude,
      );
      setUserLocation({
        latitude: location.latitude,
        longitude: location.longitude,
        address,
      });
      fetchNearbyContractors(location.latitude, location.longitude);
    } catch (error) {
      toast({
        title: "Location Error",
        description:
          "Unable to access your location. Please enable location services.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Use custom location instead
  const handleCustomLocation = async () => {
    if (!customLocation.trim()) {
      toast({
        title: "Invalid Location",
        description: "Please enter a valid location address",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      // For demo, use mock coordinates
      // In production, use Google Maps API to geocode the address
      const mockLat = -33.9249 + Math.random() * 0.1;
      const mockLng = 18.4241 + Math.random() * 0.1;

      setUserLocation({
        latitude: mockLat,
        longitude: mockLng,
        address: customLocation,
      });

      fetchNearbyContractors(mockLat, mockLng);
    } finally {
      setLoading(false);
    }
  };

  // Fetch contractors near location
  const fetchNearbyContractors = async (
    latitude: number,
    longitude: number,
  ) => {
    try {
      const contractorsList =
        await homeownerApi.contractors.getNearbyContractors({
          location: `${latitude},${longitude}`,
          type: "plumber,electrician,carpenter",
          radius: 50,
          geoLocation: {
            latitude,
            longitude,
            timestamp: Date.now(),
          },
        });
      setContractors(contractorsList);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch nearby contractors",
        variant: "destructive",
      });
    }
  };

  // Watch homeowner location updates
  useEffect(() => {
    const watchId = locationWatchRef.current;
    return () => {
      if (watchId) {
        homeownerApi.geolocation.stopWatchingLocation(watchId);
      }
    };
  }, []);

  // Start tracking contractor
  const startTracking = (contractor: Contractor) => {
    setSelectedContractor(contractor);
    setTracking(true);

    // Subscribe to contractor location updates
    trackerRef.current = homeownerApi.contractors.subscribeToContractorLocation(
      contractor.id,
      (update) => {
        // Update contractor location in real-time
        const updatedContractor = { ...contractor, ...update };
        setSelectedContractor(updatedContractor);

        // Show status updates
        if (update.status === "en-route") {
          toast({
            title: "Contractor On The Way",
            description: `${contractor.name} is ${update.eta} minutes away`,
          });
        } else if (update.status === "arrived") {
          toast({
            title: "Contractor Arrived",
            description: `${contractor.name} has arrived at your location`,
          });
        } else if (update.status === "on-site") {
          toast({
            title: "Work Started",
            description: `${contractor.name} is now on-site`,
          });
        }
      },
      (error) => {
        console.error("Tracking error:", error);
        setTracking(false);
      },
    );
  };

  // Stop tracking
  const stopTracking = () => {
    if (trackerRef.current) {
      trackerRef.current();
    }
    setTracking(false);
    setSelectedContractor(null);
  };

  // Fetch appointment slots
  const fetchAppointmentSlots = async (
    contractor: Contractor,
    date: string,
  ) => {
    try {
      const slots = await homeownerApi.contractors.getAvailability(
        contractor.id,
        date,
      );
      return slots;
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch appointment slots",
        variant: "destructive",
      });
      return [];
    }
  };

  // Make booking request
  const handleMakeRequest = async (contractor: Contractor) => {
    if (!userLocation) {
      toast({
        title: "Location Required",
        description: "Please set your location first",
        variant: "destructive",
      });
      return;
    }

    try {
      // Create booking with selected contractor
      const booking = await homeownerApi.bookings.createBooking({
        contractorId: contractor.id,
        reportId: sessionStorage.getItem("reportId") || "temp",
        estimatedCost: contractor.quote,
        location: userLocation.address,
        geoLocation: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          timestamp: Date.now(),
        },
        appointmentSlot: selectedSlot || undefined,
        description: "Service request via location matching",
      });

      toast({
        title: "Request Sent",
        description: `Request sent to ${contractor.name}. Track your contractor below.`,
      });

      // Navigate to tracking page
      startTracking(contractor);
      navigate(`/tracking/${booking.bookingId}`, {
        state: {
          contractor,
          booking,
          estimatedCost: contractor.quote,
        },
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create booking request",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-500";
      case "on-site":
        return "bg-blue-500";
      case "offline":
        return "bg-gray-400";
      default:
        return "bg-gray-300";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "available":
        return "Available";
      case "on-site":
        return "On-Site";
      case "offline":
        return "Offline";
      default:
        return status;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Find Your Contractor
          </h1>
          <p className="text-lg text-gray-600">
            Set your location and connect with nearby verified contractors
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Location Settings */}
          <div className="lg:col-span-1">
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Location Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Auto-detect location */}
                <Button
                  onClick={getCurrentLocation}
                  disabled={loading}
                  className="w-full"
                  variant="default"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Detecting...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-4 h-4 mr-2" />
                      Use My Location
                    </>
                  )}
                </Button>

                {/* Current location display */}
                {userLocation && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm font-semibold text-gray-700">
                      Current Location
                    </p>
                    <p className="text-sm text-gray-600 mt-1">
                      {userLocation.address}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {userLocation.latitude.toFixed(4)},
                      {userLocation.longitude.toFixed(4)}
                    </p>
                  </div>
                )}

                {/* Custom location input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">
                    Or Enter Custom Location
                  </label>
                  <Input
                    placeholder="Street address, city, postal code"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    onKeyPress={(e) =>
                      e.key === "Enter" && handleCustomLocation()
                    }
                  />
                  <Button
                    onClick={handleCustomLocation}
                    disabled={loading}
                    variant="outline"
                    className="w-full"
                  >
                    Set Location
                  </Button>
                </div>

                {/* Location accuracy info */}
                {userLocation && (
                  <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded">
                    <p className="font-semibold mb-1">💡 Tip</p>
                    <p>
                      Contractors within 50km of your location are shown below.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Contractors List */}
          <div className="lg:col-span-2">
            {!userLocation ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Set Your Location First
                    </h3>
                    <p className="text-gray-600">
                      Click "Use My Location" or enter your address to find
                      nearby contractors
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900">
                    Nearby Contractors ({contractors.length})
                  </h2>
                </div>

                {contractors.length === 0 ? (
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-center text-gray-500">
                        No contractors found in your area. Try expanding the
                        search radius.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  contractors.map((contractor) => (
                    <Card
                      key={contractor.id}
                      className={`cursor-pointer transition-all ${
                        selectedContractor?.id === contractor.id
                          ? "ring-2 ring-blue-500"
                          : ""
                      }`}
                      onClick={() => setSelectedContractor(contractor)}
                    >
                      <CardContent className="pt-6">
                        <div className="space-y-4">
                          {/* Contractor header */}
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className="text-lg font-semibold text-gray-900">
                                  {contractor.name}
                                </h3>
                                {contractor.verified && (
                                  <CheckCircle className="w-5 h-5 text-green-500" />
                                )}
                              </div>
                              <div className="flex items-center gap-4 mt-2">
                                <div className="flex items-center gap-1">
                                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                  <span className="text-sm font-semibold">
                                    {contractor.rating.toFixed(1)}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    ({contractor.reviews} reviews)
                                  </span>
                                </div>
                              </div>
                            </div>
                            <Badge
                              className={getStatusColor(contractor.status)}
                            >
                              {getStatusLabel(contractor.status)}
                            </Badge>
                          </div>

                          {/* Location and ETA */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">
                                {contractor.distance.toFixed(1)} km away
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <Clock className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">
                                {contractor.eta} min ETA
                              </span>
                            </div>
                          </div>

                          {/* Quote */}
                          <div className="bg-green-50 p-3 rounded-lg">
                            <p className="text-xs text-gray-600">Quote Price</p>
                            <p className="text-2xl font-bold text-green-600">
                              R{contractor.quote.toLocaleString()}
                            </p>
                          </div>

                          {/* Appointment slots */}
                          {contractor.appointmentSlots.length > 0 && (
                            <div>
                              <label className="text-sm font-semibold text-gray-700 mb-2 block">
                                Available Appointment Slots
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                {contractor.appointmentSlots
                                  .slice(0, 4)
                                  .map((slot, idx) => (
                                    <button
                                      key={idx}
                                      onClick={() => setSelectedSlot(slot)}
                                      className={`p-2 rounded text-xs font-medium transition-all ${
                                        selectedSlot === slot
                                          ? "bg-blue-500 text-white"
                                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                      }`}
                                    >
                                      {slot}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          )}

                          {/* Action buttons */}
                          <div className="flex gap-2 pt-2">
                            <Button
                              onClick={() => handleMakeRequest(contractor)}
                              className="flex-1"
                              disabled={contractor.status === "offline"}
                            >
                              Make a Request
                            </Button>
                            {contractor.status !== "offline" && (
                              <Button
                                onClick={() => startTracking(contractor)}
                                variant="outline"
                                className="flex-1"
                              >
                                <Navigation className="w-4 h-4 mr-2" />
                                Track
                              </Button>
                            )}
                            {contractor.phoneNumber && (
                              <Button variant="ghost" size="sm">
                                <Phone className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Real-time tracking view */}
        {tracking && selectedContractor && (
          <div className="fixed bottom-6 right-6 w-80 bg-white rounded-lg shadow-xl p-4 border border-gray-200">
            <div className="flex justify-between items-start mb-4">
              <h3 className="font-semibold text-gray-900">Live Tracking</h3>
              <button
                onClick={stopTracking}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Navigation className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {selectedContractor.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    {selectedContractor.eta} minutes away
                  </p>
                </div>
              </div>
              <div className="bg-blue-50 p-3 rounded text-sm">
                <p className="text-gray-600">
                  <strong>Location:</strong>{" "}
                  {selectedContractor.currentAddress ||
                    `${selectedContractor.latitude.toFixed(4)}, ${selectedContractor.longitude.toFixed(4)}`}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractorMapDashboard;
