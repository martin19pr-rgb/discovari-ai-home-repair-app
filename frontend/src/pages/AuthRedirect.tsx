import { useEffect, useState } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '@/services/apiService';

export default function AuthRedirect() {
  const { user, isLoaded } = useUser();
  const { session } = useClerk();
  const navigate = useNavigate();
  const [isCheckingProfile, setIsCheckingProfile] = useState(true);

  useEffect(() => {
    const checkUserProfile = async () => {
      // Wait for user data to load
      if (!isLoaded) {
        return;
      }

      // If no user, redirect to sign in
      if (!user) {
        navigate('/sign-in');
        return;
      }

      try {
        // Get role from metadata or check backend
        let role = user.unsafeMetadata?.role as string | undefined;
        let profileStep = user.unsafeMetadata?.profileStep as number | undefined;

        // If role not in metadata, try to fetch from backend
        if (!role) {
          try {
            const profile = await apiService.getProfile();
            if (profile?.role) {
              role = profile.role;
              // Update Clerk metadata with role from backend
              await user.update({
                unsafeMetadata: {
                  ...user.unsafeMetadata,
                  role: profile.role,
                  profileStep: profile.profileStep || 0,
                },
              });
            }
          } catch (e) {
            console.log('No existing profile found');
          }
        }

        // Route based on role
        if (role === 'contractor') {
          // For contractors, check if profile is complete
          if (profileStep === undefined || profileStep === null || profileStep < 5) {
            navigate('/contractor/onboarding');
          } else {
            navigate('/contractor-dashboard');
          }
        } else if (role === 'homeowner') {
          // Homeowners go to homeowner dashboard
          navigate('/homeowner-dashboard');
        } else {
          // If role not set, go to onboarding to select role
          navigate('/onboarding');
        }
      } catch (error) {
        console.error('Error checking profile:', error);
        // On error, go to onboarding as fallback
        navigate('/onboarding');
      } finally {
        setIsCheckingProfile(false);
      }
    };

    checkUserProfile();
  }, [isLoaded, user, navigate]);

  // Show loading spinner while determining where to redirect
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="text-center">
        <div className="mb-4">
          <div className="inline-flex h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-blue-500"></div>
        </div>
        <p className="text-slate-300 text-lg">Redirecting you to your dashboard...</p>
      </div>
    </div>
  );
}
