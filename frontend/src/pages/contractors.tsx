import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Contractor } from "@/services/apiService";
import { useToast } from "@/components/ui/use-toast";
import { useWorkflow } from "@/contexts/WorkflowContext";
import ContractorList from "@/components/ContractorList";
import GoogleMapTracker from "@/components/GoogleMapTracker";

export default function ContractorsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [selectedContractor, setSelectedContractor] = useState<string | null>(
    null,
  );
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const { updateWorkflow, canProceedToStep } = useWorkflow();

  const damageReportId = location.state?.damageReportId;
  const category = location.state?.category;

  useEffect(() => {
    // Get user location for distance calculations
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Error getting location:", error);
        },
      );
    }
  }, []);

  const handleVoiceCommand = (command: string, transcript: string) => {
    if (command === "select" || command === "book") {
      // Extract contractor name from transcript
      const lowerTranscript = transcript.toLowerCase();
      const contractor = contractors.find((c) =>
        lowerTranscript.includes(c.business_name.toLowerCase()),
      );

      if (contractor) {
        handleSelectContractor(contractor.id);
      } else {
        toast({
          title: "Contractor not found",
          description: "Please specify which contractor you want to select.",
        });
      }
    }
  };

  const handleSelectContractor = (contractorId: string) => {
    if (!canProceedToStep("/app/bookings")) {
      toast({
        title: "Cannot proceed",
        description: "Please complete diagnosis first.",
        variant: "destructive",
      });
      return;
    }

    // Update workflow
    updateWorkflow({
      hasSelectedContractor: true,
      selectedContractorId: contractorId,
    });

    setSelectedContractor(contractorId);

    // Smooth transition to bookings page
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      navigate("/app/bookings", {
        state: {
          contractorId,
          damageReportId,
        },
      });
    }, 300);
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Available Contractors</h1>
        <p className="text-muted-foreground">
          Matched contractors for your repair. Select one to schedule an
          appointment.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <GoogleMapTracker
          homeownerLocation={userLocation}
          contractors={contractors}
        />
        <ContractorList
          damageReportId={damageReportId}
          category={category}
          userLocation={userLocation}
          selectedContractorId={selectedContractor}
          onSelect={handleSelectContractor}
          onContractorsChange={setContractors}
        />
      </div>

      {/* Real-time Status Note */}
      <div className="mt-8 p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground text-center">
        <p>
          Contractor statuses update in real-time. Available contractors can
          respond within 2 hours.
        </p>
      </div>
    </div>
  );
}
