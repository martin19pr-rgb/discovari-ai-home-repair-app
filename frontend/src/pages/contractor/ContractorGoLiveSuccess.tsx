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

export default function ContractorGoLiveSuccess() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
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
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 dark:from-green-950/30 dark:via-blue-950/30 dark:to-purple-950/30 p-4 md:p-8 flex items-center justify-center">
      <div className="max-w-md w-full">
        {/* Celebration Animation */}
        <div className="mb-8 text-center">
          <div className="inline-block text-6xl mb-4 animate-bounce">🎉</div>
          <div
            className="inline-block ml-2 text-6xl mb-4 animate-bounce"
            style={{ animationDelay: "0.1s" }}
          >
            🚀
          </div>
          <div
            className="inline-block ml-2 text-6xl mb-4 animate-bounce"
            style={{ animationDelay: "0.2s" }}
          >
            ⭐
          </div>
        </div>

        {/* Success Card */}
        <Card className="border-0 shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="text-5xl font-bold text-green-600 dark:text-green-400">
              ✓
            </div>
            <CardTitle className="text-3xl">Congratulations!</CardTitle>
            <CardDescription className="text-base">
              You're Now Live on Discovari AI
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Status Message */}
            <div className="p-4 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900">
              <p className="text-sm font-semibold text-green-900 dark:text-green-100 mb-2">
                🟢 Status: LIVE & ACCEPTING BOOKINGS
              </p>
              <p className="text-xs text-green-900/70 dark:text-green-100/70">
                Your profile is now visible to all homeowners. Start receiving
                booking requests!
              </p>
            </div>

            {/* What's Next */}
            <div className="space-y-2">
              <h3 className="font-semibold text-sm">What happens now:</h3>
              <ul className="text-sm space-y-2 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400 font-bold">
                    ✓
                  </span>
                  <span>Your profile is visible in contractor search results</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400 font-bold">
                    ✓
                  </span>
                  <span>You'll receive real-time notifications for job offers</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 dark:text-green-400 font-bold">
                    ✓
                  </span>
                  <span>Access your dashboard to manage bookings and earnings</span>
                </li>
              </ul>
            </div>

            {/* Quick Links */}
            <div className="pt-4 grid grid-cols-2 gap-2">
              <Button
                onClick={() => navigate("/contractor-dashboard")}
                className="w-full"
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
            </div>

            {/* Auto-redirect Timer */}
            <div className="text-center pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                Redirecting to dashboard in {countdown}s...
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
