// src/components/ProtectedRoute.tsx
import { useUser } from '@clerk/clerk-react';
import { Navigate, Outlet } from 'react-router-dom';
import { ReactNode } from 'react';

interface ProtectedRouteProps {
  children?: ReactNode;
  requiredRole?: string; // New: Optional role check (e.g., 'contractor')
}

export const ProtectedRoute = ({ children, requiredRole }: ProtectedRouteProps) => {
  const { isSignedIn, user, isLoaded } = useUser();

  if (!isLoaded) {
    return <div>Loading...</div>; // Or a loading spinner component
  }

  if (!isSignedIn) {
    return <Navigate to="/sign-in" replace />; // Redirect to sign-in if not authenticated
  }

  // Role check (assume role is in user.publicMetadata.role; adjust if stored elsewhere)
  const userRole = user.publicMetadata.role as string | undefined;
  if (requiredRole && userRole !== requiredRole) {
    return <Navigate to="/dashboard" replace />; // Or to an access denied page
  }

  return children ? <>{children}</> : <Outlet />; // Render children or nested routes
};

// PublicRoute remains the same (if you have it)
export const PublicRoute = ({ children }: ProtectedRouteProps) => {
  const { isSignedIn, isLoaded } = useUser();

  if (!isLoaded) {
    return <div>Loading...</div>;
  }

  if (isSignedIn) {
    return <Navigate to="/dashboard" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};