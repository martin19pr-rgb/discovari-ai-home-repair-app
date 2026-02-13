import { SignUp, useUser } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function SignUpPage() {
  const { isSignedIn, isLoaded } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    // If user is already signed in, redirect to auth redirect page
    if (isLoaded && isSignedIn) {
      navigate('/auth-redirect');
    }
  }, [isSignedIn, isLoaded, navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="w-full max-w-md">
        <SignUp 
          signInUrl="/sign-in"
          fallbackRedirectUrl="/auth-redirect"
        />
      </div>
    </div>
  );
}
