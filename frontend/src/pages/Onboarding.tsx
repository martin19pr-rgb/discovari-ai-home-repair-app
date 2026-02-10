import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useUser();

  useEffect(() => {
    // Redirect to appropriate dashboard after onboarding
    const timer = setTimeout(() => {
      const role = (user?.publicMetadata?.role as string) || "homeowner";
      if (role === "contractor") {
        navigate("/contractor/onboarding");
      } else {
        navigate("/homeowner-dashboard");
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate, user?.publicMetadata?.role]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Welcome to Discovari AI</CardTitle>
          <CardDescription>Redirecting you to your dashboard...</CardDescription>
        </CardHeader>
        <CardContent className="text-center">
          <div className="animate-spin inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full mb-4"></div>
          <p className="text-sm text-muted-foreground">Setting up your experience</p>
        </CardContent>
      </Card>
    </div>
  );
}
