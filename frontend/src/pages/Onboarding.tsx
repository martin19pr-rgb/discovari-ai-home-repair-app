import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Home, Briefcase, Loader2 } from "lucide-react";
import { apiService } from "@/services/apiService";
import { toast } from "sonner";

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);

  const handleRoleSelection = async (role: string) => {
    if (!user) {
      toast.error("Please sign in first");
      return;
    }

    setSelectedRole(role);
    setIsLoading(true);

    try {
      // Update user metadata in Clerk
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          role: role,
          profileStep: role === "contractor" ? 0 : 1,
        },
      });

      // Create user profile in backend
      try {
        await apiService.createProfile({
          role: role,
          profileStep: role === "contractor" ? 0 : 1,
        });
      } catch (e) {
        // Profile might already exist, that's ok
        console.log("Profile creation attempt:", e);
      }

      toast.success(`You're all set as a ${role}!`);

      // Redirect based on role
      if (role === "contractor") {
        navigate("/contractor/onboarding");
      } else {
        navigate("/homeowner-dashboard");
      }
    } catch (error) {
      console.error("Error setting role:", error);
      toast.error("Failed to set up your profile. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-800 border-slate-700">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-white">Welcome to Discovari AI</CardTitle>
          <CardDescription className="text-slate-400">
            Choose how you want to use the platform
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-slate-300 mb-6">
            I want to...
          </p>

          {/* Homeowner Option */}
          <Button
            variant="outline"
            className={`w-full h-auto p-6 flex items-center gap-4 border-2 transition-all ${
              selectedRole === "homeowner"
                ? "border-blue-500 bg-blue-500/10"
                : "border-slate-600 hover:border-blue-400 hover:bg-slate-700"
            }`}
            onClick={() => handleRoleSelection("homeowner")}
            disabled={isLoading}
          >
            <div className="bg-blue-500/20 p-3 rounded-lg">
              <Home className="w-6 h-6 text-blue-400" />
            </div>
            <div className="text-left flex-1">
              <p className="font-semibold text-white text-lg">Find Contractors</p>
              <p className="text-sm text-slate-400">Get help with home repairs and maintenance</p>
            </div>
            {isLoading && selectedRole === "homeowner" && (
              <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
            )}
          </Button>

          {/* Contractor Option */}
          <Button
            variant="outline"
            className={`w-full h-auto p-6 flex items-center gap-4 border-2 transition-all ${
              selectedRole === "contractor"
                ? "border-green-500 bg-green-500/10"
                : "border-slate-600 hover:border-green-400 hover:bg-slate-700"
            }`}
            onClick={() => handleRoleSelection("contractor")}
            disabled={isLoading}
          >
            <div className="bg-green-500/20 p-3 rounded-lg">
              <Briefcase className="w-6 h-6 text-green-400" />
            </div>
            <div className="text-left flex-1">
              <p className="font-semibold text-white text-lg">Offer Services</p>
              <p className="text-sm text-slate-400">Join as a contractor and find clients</p>
            </div>
            {isLoading && selectedRole === "contractor" && (
              <Loader2 className="w-5 h-5 animate-spin text-green-400" />
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
