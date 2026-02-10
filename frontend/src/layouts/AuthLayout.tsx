import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';

const AuthLayout = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Welcome to Discovari AI
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Your trusted home repair assistant
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
