import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
  useUser,
} from "@clerk/clerk-react";
import { useEffect } from "react";

// Pages
import LandingPage from "@/pages/Index";
import NotFoundPage from "@/pages/NotFound";
import Onboarding from "@/pages/Onboarding";
import HomeownerDashboard from "@/pages/HomeownerDashboard";
import ContractorDashboard from "@/pages/ContractorDashboard";
import ContractorSignup from "@/pages/ContractorSignup";
import DamageReportPage from "@/pages/DamageReportPage";
import ContractorMatchingPage from "@/pages/ContractorMatchingPage";
import BookingTrackingPage from "@/pages/BookingTrackingPage";
import RatingPage from "@/pages/RatingPage";
import ChatDemo from "@/pages/ChatDemo";
import ProfilePage from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import PaymentHistoryPage from "@/pages/PaymentHistory";

// Contractor Onboarding Pages
import ContractorUnifiedOnboarding from "@/pages/contractor/ContractorUnifiedOnboarding";
import ContractorGoLiveSuccess from "@/pages/contractor/ContractorGoLiveSuccess";

// Components
import MobileNavSidebar from "@/components/MobileNavSidebar";

import "./App.css";

const queryClient = new QueryClient();

// Post-Signup Redirect Handler for Contractors
const PostSignupRedirect = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const { isLoaded, isSignedIn, user } = useUser();
  const role = (user?.publicMetadata?.role as string) || "homeowner";
  const profileStep = (user?.publicMetadata?.profileStep as number) || 0;

  useEffect(() => {
    if (isLoaded && isSignedIn && role === "contractor") {
      // Check if this is a new contractor signup (no profile created yet)
      const createdAt = user?.createdAt;
      const now = new Date();
      const minutesSinceCreation = (now.getTime() - (createdAt?.getTime() || 0)) / 60000;

      // If account created less than 2 minutes ago and hasn't completed profile
      if (minutesSinceCreation < 2 && (profileStep === undefined || profileStep === null || profileStep < 5)) {
        // New contractor signup - redirect to unified onboarding
        if (!["/contractor/onboarding", "/contractor/go-live-success", "/contractor-dashboard"].includes(window.location.pathname)) {
          navigate("/contractor/onboarding", { replace: true });
        }
      }
    }
  }, [isLoaded, isSignedIn, user, role, profileStep, navigate]);

  return children;
};

// Simplified Header - only for public pages
const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isSignedIn, user } = useUser();
  const role = (user?.publicMetadata?.role as string) || "homeowner";

  // Hide header on onboarding pages
  if (
    location.pathname === "/onboarding" ||
    location.pathname === "/contractor/onboarding"
  ) {
    return null;
  }

  const handleLogoClick = () => {
    // If contractor is signed in, redirect to dashboard instead of home
    if (isSignedIn && role === "contractor") {
      navigate("/contractor-dashboard");
    } else if (isSignedIn) {
      navigate("/homeowner-dashboard");
    } else {
      navigate("/");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border/40 bg-background/80 backdrop-blur-sm">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 lg:px-8">
        <div
          className="cursor-pointer text-2xl font-bold text-primary"
          onClick={handleLogoClick}
        >
          Discovari AI
        </div>

        <div className="flex items-center gap-4 ml-auto">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="text-sm px-4 py-2 rounded hover:bg-secondary">
                Sign In
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="text-sm px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90">
                Get Started
              </button>
            </SignUpButton>
          </SignedOut>

          <SignedIn>
            <UserButton />
          </SignedIn>
        </div>
      </div>
    </header>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded)
    return (
      <div className="flex items-center justify-center h-screen">
        Loading...
      </div>
    );

  if (!isSignedIn) return <Navigate to="/" replace />;

  return children;
};

// Landing Page Route - Redirects contractors to their dashboard/onboarding
const LandingPageRoute = () => {
  const { isLoaded, isSignedIn, user } = useUser();
  const role = (user?.publicMetadata?.role as string) || "homeowner";
  const profileStep = (user?.publicMetadata?.profileStep as number) || 0;

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen">
        Loading...
      </div>
    );
  }

  // If contractor is signed in, redirect to appropriate page
  if (isSignedIn && role === "contractor") {
    // Redirect to unified onboarding page if not complete
    if (profileStep === undefined || profileStep === null || profileStep < 5) {
      return <Navigate to="/contractor/onboarding" replace />;
    } else if (profileStep >= 5) {
      return <Navigate to="/contractor-dashboard" replace />;
    }
  }

  // For homeowners and guests, show landing page
  return <LandingPage />;
};

// Dashboard Route Component - Routes to correct dashboard based on role
const DashboardRoute = () => {
  const { user } = useUser();
  const role = (user?.publicMetadata?.role as string) || "homeowner";
  const profileStep = (user?.publicMetadata?.profileStep as number) || 0;

  // If contractor hasn't started profile, redirect to unified onboarding
  if (role === "contractor") {
    if (profileStep === undefined || profileStep === null || profileStep < 5) {
      return <Navigate to="/contractor/onboarding" replace />;
    } else if (profileStep >= 5) {
      return <ContractorDashboard />;
    }
  }

  return role === "contractor" ? (
    <ContractorDashboard />
  ) : (
    <HomeownerDashboard />
  );
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <PostSignupRedirect>
            {/* Mobile Navigation Sidebar - Always Available */}
            <SignedIn>
              <MobileNavSidebar />
            </SignedIn>

            <div className="flex flex-col w-full min-h-screen">
              <Header />
              <main className="flex-1 w-full">
                <Routes>
                {/* Public Routes - Landing Page Route handles contractor redirects */}
                <Route path="/" element={<LandingPageRoute />} />
                <Route path="/landing" element={<LandingPageRoute />} />
                <Route
                  path="/contractor-signup"
                  element={<ContractorSignup />}
                />

                {/* Authentication Routes */}
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute>
                      <Onboarding />
                    </ProtectedRoute>
                  }
                />
                {/* DISABLED: Old multi-step profile setup - use /contractor/onboarding instead */}
                <Route
                  path="/profile-setup"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />

                {/* Contractor Onboarding Routes - Unified Single Page */}
                <Route
                  path="/contractor/onboarding"
                  element={
                    <ProtectedRoute>
                      <ContractorUnifiedOnboarding />
                    </ProtectedRoute>
                  }
                />

                {/* Legacy Step Routes - Redirected to unified onboarding */}
                <Route
                  path="/contractor/step-1-profile"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />
                <Route
                  path="/contractor/step-2-qualifications"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />
                <Route
                  path="/contractor/step-3-specializations"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />
                <Route
                  path="/contractor/step-4-headshot"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />
                <Route
                  path="/contractor/step-5-payment"
                  element={<Navigate to="/contractor/onboarding" replace />}
                />
                <Route
                  path="/contractor/go-live-success"
                  element={
                    <ProtectedRoute>
                      <ContractorGoLiveSuccess />
                    </ProtectedRoute>
                  }
                />

                {/* Dashboard Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardRoute />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/contractor-dashboard"
                  element={
                    <ProtectedRoute>
                      <ContractorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/homeowner-dashboard"
                  element={
                    <ProtectedRoute>
                      <HomeownerDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* Homeowner Workflow Routes */}
                <Route
                  path="/report"
                  element={
                    <ProtectedRoute>
                      <DamageReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/diagnosis/:reportId"
                  element={
                    <ProtectedRoute>
                      <DamageReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/matching/:reportId"
                  element={
                    <ProtectedRoute>
                      <ContractorMatchingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/bookings"
                  element={
                    <ProtectedRoute>
                      <BookingTrackingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/tracking/:bookingId"
                  element={
                    <ProtectedRoute>
                      <BookingTrackingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/rating/:bookingId"
                  element={
                    <ProtectedRoute>
                      <RatingPage />
                    </ProtectedRoute>
                  }
                />

                {/* Communication */}
                <Route
                  path="/messages"
                  element={
                    <ProtectedRoute>
                      <ChatDemo />
                    </ProtectedRoute>
                  }
                />

                {/* User Profile & Settings */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/payment-history"
                  element={
                    <ProtectedRoute>
                      <PaymentHistoryPage />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
          </div>

          <Toaster />
          <Sonner position="bottom-right" />
          </PostSignupRedirect>
        </Router>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
