import { SignIn, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function SignInPage() {
  const { isSignedIn, isLoaded } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    // If user is already signed in, redirect to homeowner dashboard
    if (isLoaded && isSignedIn) {
      navigate('/homeowner-dashboard');
    }
  }, [isSignedIn, isLoaded, navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full max-w-md">
        <SignIn 
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/homeowner-dashboard"
        />
      </div>
    </div>
  );
}
