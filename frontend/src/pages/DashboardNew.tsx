import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, SignedIn } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import {
  useRealtimeContractors,
  useRealtimeBookings,
} from "@/hooks/useRealtime";
import VoiceAssistantEnhanced from "@/components/VoiceAssistantEnhanced";
import {
  MapPin,
  MessageSquare,
  Plus,
  Clock,
  Zap,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface UserProfile {
  id: string;
  role: "homeowner" | "contractor";
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
}

export default function Dashboard() {
  return (
    <SignedIn>
      <DashboardContent />
    </SignedIn>
  );
}

function DashboardContent() {
  const navigate = useNavigate();
  const authResult = useAuth() as {
    user?: {
      id: string;
      fullName?: string;
      primaryEmailAddress?: { emailAddress: string };
    };
  };
  const { user } = authResult;
  const { toast } = useToast();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [contractorStatus, setContractorStatus] = useState<
    "available" | "offline" | "on_site"
  >("available");

  const { contractors: nearbyContractors, loading: contractorsLoading } =
    useRealtimeContractors();
  const { bookings } = useRealtimeBookings(userProfile?.id);

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from("users")
          .select("*")
          .eq("clerk_user_id", user?.id)
          .single();

        if (error && error.code !== "PGRST116") throw error;

        if (!data) {
          // Redirect to onboarding if no profile
          navigate("/onboarding");
          return;
        }

        setUserProfile(data);

        // If contractor, fetch their status
        if (data.role === "contractor") {
          const { data: contractorData } = await supabase
            .from("contractor_profiles")
            .select("status")
            .eq("user_id", data.id)
            .single();

          if (contractorData) {
            setContractorStatus(contractorData.status);
          }
        }
      } catch (error: unknown) {
        console.error("Profile fetch error:", error);
        toast({
          title: "Error",
          description: "Failed to load profile",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchProfile();
    }
  }, [user?.id, navigate, toast]);

  // Handle contractor status update
  const updateContractorStatus = async (
    status: "available" | "offline" | "on_site",
  ) => {
    try {
      const { error } = await supabase
        .from("contractor_profiles")
        .update({ status })
        .eq("user_id", userProfile?.id);

      if (error) throw error;

      setContractorStatus(status);
      toast({
        title: "Status Updated",
        description: `You are now ${status}`,
      });
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    }
  };

  // Handle voice commands
  const handleVoiceCommand = (
    command: Record<string, unknown> | { action: string },
  ) => {
    const cmd = command as Record<string, unknown> & { action?: string };
    switch (cmd.action) {
      case "report_damage":
        navigate("/report");
        break;
      case "show_contractors":
        toast({
          title: "Showing Contractors",
          description: `Found ${nearbyContractors.length} contractors nearby`,
        });
        break;
      case "view_history":
        navigate("/history");
        break;
      case "update_status":
        if (userProfile?.role === "contractor") {
          const newStatus =
            contractorStatus === "available" ? "offline" : "available";
          updateContractorStatus(newStatus);
        }
        break;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-r-transparent rounded-full" />
      </div>
    );
  }

  if (!userProfile) {
    return null;
  }

  const isHomeowner = userProfile.role === "homeowner";
  const isContractor = userProfile.role === "contractor";

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Voice Assistant */}
        <VoiceAssistantEnhanced
          context="dashboard"
          onCommand={handleVoiceCommand}
          onNavigate={navigate}
          defaultPersona="diva"
          autoSpeak={true}
        />

        {/* Header with Welcome */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg p-6 md:p-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Welcome back, {userProfile.name}!
          </h1>
          <p className="text-blue-100">
            {isHomeowner
              ? "Find and book contractors for your repairs"
              : "Manage your service availability and bookings"}
          </p>
        </div>

        {/* Contractor Status Toggle (for contractors only) */}
        {isContractor && (
          <Card className="bg-white border-l-4 border-green-500">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Zap className="h-5 w-5 text-green-500" />
                Your Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant={
                    contractorStatus === "available" ? "default" : "outline"
                  }
                  onClick={() => updateContractorStatus("available")}
                  size="sm"
                >
                  ✓ Available
                </Button>
                <Button
                  variant={
                    contractorStatus === "on_site" ? "default" : "outline"
                  }
                  onClick={() => updateContractorStatus("on_site")}
                  size="sm"
                >
                  📍 On-Site
                </Button>
                <Button
                  variant={
                    contractorStatus === "offline" ? "default" : "outline"
                  }
                  onClick={() => updateContractorStatus("offline")}
                  size="sm"
                >
                  🔴 Offline
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Tabs */}
        <Tabs
          defaultValue={isHomeowner ? "contractors" : "bookings"}
          className="w-full"
        >
          <TabsList className="w-full justify-start">
            {isHomeowner && (
              <>
                <TabsTrigger value="contractors">
                  <MapPin className="mr-2 h-4 w-4" />
                  Nearby Contractors
                </TabsTrigger>
                <TabsTrigger value="reports">
                  <Plus className="mr-2 h-4 w-4" />
                  Reports
                </TabsTrigger>
              </>
            )}
            {isContractor && (
              <>
                <TabsTrigger value="bookings">
                  <Clock className="mr-2 h-4 w-4" />
                  My Bookings
                </TabsTrigger>
                <TabsTrigger value="requests">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Requests
                </TabsTrigger>
              </>
            )}
            <TabsTrigger value="messages">
              <MessageSquare className="mr-2 h-4 w-4" />
              Messages
            </TabsTrigger>
          </TabsList>

          {/* Contractors Tab (Homeowners) */}
          {isHomeowner && (
            <TabsContent value="contractors" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Nearby Contractors</CardTitle>
                  <CardDescription>
                    Available professionals ready to help
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {contractorsLoading ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="animate-spin h-6 w-6 border-4 border-primary border-r-transparent rounded-full" />
                    </div>
                  ) : nearbyContractors.length === 0 ? (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">
                        No contractors available yet. Try again later or report
                        a damage to get started.
                      </p>
                      <Button
                        onClick={() => navigate("/report")}
                        className="mt-4"
                      >
                        Report Damage Now
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {nearbyContractors.map((contractor) => (
                        <Card
                          key={contractor.user_id}
                          className="hover:shadow-lg transition-shadow"
                        >
                          <CardContent className="pt-6">
                            <div className="flex justify-between items-start mb-4">
                              <div>
                                <h3 className="font-semibold text-lg">
                                  {contractor.user?.name}
                                </h3>
                                <p className="text-sm text-gray-600">
                                  {contractor.distance_km?.toFixed(1) || "?"}km
                                  away
                                </p>
                              </div>
                              <Badge
                                variant={
                                  contractor.status === "available"
                                    ? "default"
                                    : contractor.status === "on-site"
                                      ? "secondary"
                                      : "outline"
                                }
                              >
                                {contractor.status === "available"
                                  ? "Available"
                                  : "On-Site"}
                              </Badge>
                            </div>

                            <div className="space-y-2 mb-4 text-sm">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">Rating:</span>
                                <span>
                                  {"⭐".repeat(
                                    Math.floor(contractor.rating || 0),
                                  )}{" "}
                                  ({contractor.rating?.toFixed(1) || "N/A"})
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">Jobs:</span>
                                <span>{contractor.total_jobs || 0}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">Phone:</span>
                                <span className="font-mono text-xs">
                                  {contractor.user?.phone}
                                </span>
                              </div>
                            </div>

                            <Button className="w-full">View Profile</Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Reports Tab (Homeowners) */}
          {isHomeowner && (
            <TabsContent value="reports" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Your Reports</CardTitle>
                  <CardDescription>
                    Damage reports and repair history
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    onClick={() => navigate("/report")}
                    className="w-full"
                    size="lg"
                  >
                    <Plus className="mr-2 h-5 w-5" />
                    Start New Report
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Bookings Tab (Contractors) */}
          {isContractor && (
            <TabsContent value="bookings" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>My Bookings</CardTitle>
                  <CardDescription>Jobs and appointments</CardDescription>
                </CardHeader>
                <CardContent>
                  {!bookings || bookings.length === 0 ? (
                    <p className="text-center text-gray-600 py-8">
                      No bookings yet. Stay available to receive job requests!
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {bookings.map((booking) => (
                        <Card
                          key={booking.id}
                          className="border-l-4 border-blue-500"
                        >
                          <CardContent className="pt-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Status:</span>
                                <p>{booking.status}</p>
                              </div>
                              <div>
                                <span className="font-medium">Amount:</span>
                                <p>R{booking.quote_amount}</p>
                              </div>
                            </div>
                            <Button className="w-full mt-4" size="sm">
                              View Details
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}

          {/* Messages Tab */}
          <TabsContent value="messages" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Messages</CardTitle>
                <CardDescription>
                  {isHomeowner
                    ? "Communication with contractors"
                    : "Communication with homeowners"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-center text-gray-600 py-8">
                  Message feature coming soon
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {isHomeowner && (
            <TabsContent value="requests" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Quote Requests</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-center text-gray-600 py-8">
                    No active requests
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {isHomeowner && (
              <>
                <Button
                  variant="outline"
                  className="h-20"
                  onClick={() => navigate("/report")}
                >
                  <div className="text-center">
                    <Plus className="h-6 w-6 mx-auto mb-2" />
                    <span>New Report</span>
                  </div>
                </Button>
                <Button
                  variant="outline"
                  className="h-20"
                  onClick={() => navigate("/history")}
                >
                  <div className="text-center">
                    <Clock className="h-6 w-6 mx-auto mb-2" />
                    <span>History</span>
                  </div>
                </Button>
              </>
            )}
            <Button
              variant="outline"
              className="h-20"
              onClick={() => navigate("/profile")}
            >
              <div className="text-center">
                <MessageSquare className="h-6 w-6 mx-auto mb-2" />
                <span>Profile</span>
              </div>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
