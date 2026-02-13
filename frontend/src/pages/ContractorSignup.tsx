import { useEffect } from "react";
import { useAuth, SignUpButton, useUser } from "@clerk/clerk-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Briefcase, Shield, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";

const ContractorSignup = () => {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const navigate = useNavigate();

  // If already signed in, set contractor role and redirect to contractor onboarding step 1
  useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      // First, set the contractor role if not already set
      const userRole = (user?.unsafeMetadata?.role as string) || 'homeowner';
      if (userRole !== "contractor") {
        user.update({
          unsafeMetadata: {
            role: "contractor",
            profileStep: 0,
            contractorOnboarding: true,
          },
        });
      }

      // Redirect to contractor onboarding
      const profileStep = (user.unsafeMetadata?.profileStep as number) || 0;

      if (profileStep < 5) {
        // Haven't completed onboarding, go to unified onboarding page
        navigate("/contractor/onboarding", { replace: true });
      } else {
        // Already completed, go to dashboard
        navigate("/contractor-dashboard", { replace: true });
      }
    }
  }, [isSignedIn, isLoaded, user, navigate]);

  return (
    <div className="min-h-screen w-full bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center gap-4 px-4 py-4 lg:px-8">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => window.history.back()}
            title="Go back to previous page"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <span className="text-xl font-bold text-primary">Discovari AI</span>
        </div>
      </header>

      <main className="flex items-center justify-center min-h-[calc(100vh-64px)]">
        <div className="w-full max-w-2xl px-4">
          {/* Content */}
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-center">
                <div className="rounded-full bg-primary/10 p-4">
                  <Briefcase className="h-12 w-12 text-primary" />
                </div>
              </div>

              <h1 className="text-center text-4xl font-bold">
                Join as a Contractor
              </h1>

              <p className="text-center text-lg text-muted-foreground">
                Connect with homeowners across South Africa. Grow your business
                with our AI-powered matching platform.
              </p>
            </div>

            {/* Benefits */}
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Shield,
                  title: "Verified Clients",
                  description: "Work with screened homeowners",
                },
                {
                  icon: Briefcase,
                  title: "Easy Booking",
                  description: "Manage jobs and schedules seamlessly",
                },
              ].map((benefit, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-border/50 bg-card p-6"
                >
                  <benefit.icon className="mb-3 h-6 w-6 text-primary" />
                  <h3 className="font-semibold">{benefit.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {benefit.description}
                  </p>
                </div>
              ))}
            </div>

            {/* Sign Up Button */}
            <div className="space-y-4">
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-6">
                <h2 className="mb-4 font-semibold">Get Started in 5 Steps</h2>
                <ol className="space-y-3">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      1
                    </span>
                    <span className="text-sm">
                      Sign up with your email or phone
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      2
                    </span>
                    <span className="text-sm">
                      Tell us about yourself (name, experience, specialties)
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      3
                    </span>
                    <span className="text-sm">
                      Upload your licenses and certifications
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      4
                    </span>
                    <span className="text-sm">
                      Add your professional photo and banking details
                    </span>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      5
                    </span>
                    <span className="text-sm">
                      Go live and start receiving job requests!
                    </span>
                  </li>
                </ol>
              </div>

              {!isSignedIn && isLoaded ? (
                <SignUpButton mode="modal">
                  <Button size="lg" className="w-full">
                    <Briefcase className="mr-2 h-5 w-5" />
                    Sign Up as Contractor
                  </Button>
                </SignUpButton>
              ) : isSignedIn && isLoaded ? (
                <div className="flex items-center justify-center gap-2 rounded-lg bg-green-50 p-4 text-green-700">
                  <CheckCircle className="h-5 w-5" />
                  <span>Redirecting to profile setup...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center p-4">
                  <span>Loading...</span>
                </div>
              )}
            </div>

            {/* Already have account */}
            {!isSignedIn && isLoaded && (
              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button
                  onClick={() => navigate("/")}
                  className="font-semibold text-primary hover:underline cursor-pointer"
                >
                  Sign in here
                </button>
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ContractorSignup;
