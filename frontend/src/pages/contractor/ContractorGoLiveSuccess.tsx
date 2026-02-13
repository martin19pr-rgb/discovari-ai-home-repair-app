import { useEffect, useState } from "react";
import { useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, CheckCircle, AlertCircle, UploadCloud } from "lucide-react";

interface VerificationStatus {
  status: "pending" | "reviewing" | "approved" | "rejected";
  documentSubmissionDate: string | null;
  goLiveDate: string | null;
  verificationNotes: string | null;
  certificateUrl: string | null;
  resumeUrl: string | null;
}

export default function ContractorGoLiveSuccess() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch verification status
    const fetchVerificationStatus = async () => {
      try {
        const url = new URL("/api/contractors/verification-status", window.location.origin);
        url.searchParams.append("userId", user?.id || "");
        
        const response = await fetch(url.toString(), {
          headers: {
            "Authorization": `Bearer ${await user?.getIdToken()}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setVerificationStatus(data);
        } else {
          console.error("Failed to fetch verification status:", response.status);
        }
      } catch (error) {
        console.error("Failed to fetch verification status:", error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchVerificationStatus();
    }
  }, [user?.id]);

  // Update countdown timer every second
  useEffect(() => {
    if (!verificationStatus?.goLiveDate) return;

    const updateTimer = () => {
      const goLiveTime = new Date(verificationStatus.goLiveDate).getTime();
      const now = new Date().getTime();
      const remaining = goLiveTime - now;

      if (remaining <= 0) {
        setTimeRemaining("Ready to go live!");
        // Optional: Auto-redirect after verification complete
        const timer = setTimeout(() => {
          navigate("/contractor-dashboard");
        }, 3000);
        return () => clearTimeout(timer);
      }

      const hours = Math.floor(remaining / (1000 * 60 * 60));
      const minutes = Math.floor((remaining / (1000 * 60)) % 60);
      const seconds = Math.floor((remaining / 1000) % 60);

      setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [verificationStatus?.goLiveDate, navigate]);

  // Auto-redirect countdown (if already approved)
  useEffect(() => {
    if (verificationStatus?.status !== "approved") return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          navigate("/contractor-dashboard");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [verificationStatus?.status, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardDescription>Loading verification status...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!verificationStatus) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 p-4 md:p-8 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle>Unable to Load Status</CardTitle>
            <CardDescription>Please try again or contact support</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/contractor/onboarding")} className="w-full">
              Back to Onboarding
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusConfig = {
    pending: {
      icon: "⏳",
      title: "Documents Submitted",
      description: "Waiting for verification",
      bgColor: "bg-amber-50 dark:bg-amber-950/20",
      borderColor: "border-amber-200 dark:border-amber-900",
      textColor: "text-amber-900 dark:text-amber-100",
      badgeBg: "bg-amber-100 dark:bg-amber-900",
    },
    reviewing: {
      icon: "👀",
      title: "Under Review",
      description: "Our team is verifying your documents",
      bgColor: "bg-blue-50 dark:bg-blue-950/20",
      borderColor: "border-blue-200 dark:border-blue-900",
      textColor: "text-blue-900 dark:text-blue-100",
      badgeBg: "bg-blue-100 dark:bg-blue-900",
    },
    approved: {
      icon: "✅",
      title: "Approved!",
      description: "You're now live",
      bgColor: "bg-green-50 dark:bg-green-950/20",
      borderColor: "border-green-200 dark:border-green-900",
      textColor: "text-green-900 dark:text-green-100",
      badgeBg: "bg-green-100 dark:bg-green-900",
    },
    rejected: {
      icon: "❌",
      title: "Documents Rejected",
      description: "Please resubmit with corrections",
      bgColor: "bg-red-50 dark:bg-red-950/20",
      borderColor: "border-red-200 dark:border-red-900",
      textColor: "text-red-900 dark:text-red-100",
      badgeBg: "bg-red-100 dark:bg-red-900",
    },
  };

  const config = statusConfig[verificationStatus.status];
  const submissionDate = verificationStatus.documentSubmissionDate
    ? new Date(verificationStatus.documentSubmissionDate).toLocaleDateString()
    : "N/A";

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/30 dark:via-purple-950/30 dark:to-pink-950/30 p-4 md:p-8 flex items-center justify-center">
      <div className="max-w-md w-full">
        {/* Status Icon Animation */}
        <div className="mb-8 text-center">
          <div className={`inline-block text-6xl mb-4 ${verificationStatus.status === "approved" ? "animate-bounce" : ""}`}>
            {config.icon}
          </div>
        </div>

        {/* Main Status Card */}
        <Card className="border-0 shadow-xl mb-4">
          <CardHeader className="text-center space-y-2">
            <CardTitle className="text-3xl">{config.title}</CardTitle>
            <CardDescription className="text-base">{config.description}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Verification Status Badge */}
            <div className={`p-4 rounded-lg ${config.bgColor} border ${config.borderColor}`}>
              <p className={`text-sm font-semibold ${config.textColor} mb-2`}>
                📋 Verification Status
              </p>
              <div className="flex items-center justify-between">
                <span className={`text-xs ${config.textColor}`}>
                  Status: <strong className="uppercase">{verificationStatus.status}</strong>
                </span>
                <span className={`text-xs px-2 py-1 rounded ${config.badgeBg} ${config.textColor}`}>
                  {verificationStatus.status === "pending" && "In Queue"}
                  {verificationStatus.status === "reviewing" && "Being Reviewed"}
                  {verificationStatus.status === "approved" && "Live"}
                  {verificationStatus.status === "rejected" && "Action Needed"}
                </span>
              </div>
            </div>

            {/* Document Submission Info */}
            <div className="space-y-2 p-3 bg-gray-50 dark:bg-gray-900/20 rounded-lg text-sm">
              <p className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                <Calendar className="h-4 w-4" />
                Submitted: <strong>{submissionDate}</strong>
              </p>
              {verificationStatus.certificateUrl && (
                <p className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <CheckCircle className="h-4 w-4" />
                  Certificate uploaded
                </p>
              )}
              {verificationStatus.resumeUrl && (
                <p className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <CheckCircle className="h-4 w-4" />
                  Resume uploaded
                </p>
              )}
            </div>

            {/* Countdown Timer */}
            {verificationStatus.status !== "approved" && verificationStatus.goLiveDate && (
              <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertDescription className="text-blue-800 dark:text-blue-200">
                  <div className="flex items-center justify-between">
                    <span>Go-live in:</span>
                    <span className="font-bold text-lg">{timeRemaining}</span>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Status-Specific Messages */}
            {verificationStatus.status === "pending" && (
              <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <AlertDescription className="text-amber-800 dark:text-amber-200 text-sm">
                  Your documents are in queue. You'll be notified when verification begins.
                </AlertDescription>
              </Alert>
            )}

            {verificationStatus.status === "reviewing" && (
              <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-900">
                <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertDescription className="text-blue-800 dark:text-blue-200 text-sm">
                  Our team is reviewing your credentials. This usually takes 1-6 hours.
                </AlertDescription>
              </Alert>
            )}

            {verificationStatus.status === "approved" && (
              <Alert className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-800 dark:text-green-200 text-sm">
                  Congratulations! Your profile is now visible to all homeowners. Start receiving booking requests!
                </AlertDescription>
              </Alert>
            )}

            {verificationStatus.status === "rejected" && verificationStatus.verificationNotes && (
              <Alert className="bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900">
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                <AlertDescription className="text-red-800 dark:text-red-200 text-sm">
                  <p className="font-semibold mb-1">Reason for rejection:</p>
                  <p>{verificationStatus.verificationNotes}</p>
                </AlertDescription>
              </Alert>
            )}

            {/* Action Buttons */}
            <div className="pt-4 grid grid-cols-2 gap-2">
              {verificationStatus.status === "approved" ? (
                <>
                  <Button
                    onClick={() => navigate("/contractor-dashboard")}
                    className="w-full bg-green-600 hover:bg-green-700"
                  >
                    View Dashboard
                  </Button>
                  <Button
                    onClick={() => navigate("/profile")}
                    variant="outline"
                    className="w-full"
                  >
                    Edit Profile
                  </Button>
                </>
              ) : verificationStatus.status === "rejected" ? (
                <>
                  <Button
                    onClick={() => navigate("/contractor/onboarding")}
                    className="w-full col-span-2"
                  >
                    Resubmit Documents
                  </Button>
                  <Button
                    onClick={() => navigate("/contractor-dashboard")}
                    variant="outline"
                    className="w-full col-span-2"
                  >
                    Go to Dashboard
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => navigate("/contractor-dashboard")}
                    variant="outline"
                    className="w-full"
                  >
                    Dashboard
                  </Button>
                  <Button
                    onClick={() => navigate("/profile")}
                    variant="outline"
                    className="w-full"
                  >
                    Edit Profile
                  </Button>
                </>
              )}
            </div>

            {/* Auto-redirect Timer for Approved */}
            {verificationStatus.status === "approved" && (
              <div className="text-center pt-4 border-t">
                <p className="text-xs text-muted-foreground">
                  Redirecting to dashboard in {countdown}s...
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Helper component for Calendar icon
function Calendar({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
      <path d="M16 2v4M8 2v4M3 10h18"></path>
    </svg>
  );
}
