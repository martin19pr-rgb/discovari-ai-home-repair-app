import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';

const MainNav = () => {
  const { user } = useAuth();
  const location = useLocation();

  const homeownerNav = [
    {
      title: 'Dashboard',
      href: '/app/dashboard',
      icon: 'home',
    },
    {
      title: 'Report Damage',
      href: '/app/damage/report',
      icon: 'alert-triangle',
    },
    {
      title: 'My Bookings',
      href: '/app/bookings',
      icon: 'calendar',
    },
    {
      title: 'Contractors',
      href: '/app/contractors',
      icon: 'users',
    },
    {
      title: 'Messages',
      href: '/app/chat',
      icon: 'message-square',
    },
  ];

  const contractorNav = [
    {
      title: 'Dashboard',
      href: '/contractor/dashboard',
      icon: 'home',
    },
    {
      title: 'My Jobs',
      href: '/contractor/jobs',
      icon: 'briefcase',
    },
    {
      title: 'Availability',
      href: '/contractor/availability',
      icon: 'calendar',
    },
    {
      title: 'Messages',
      href: '/chat',
      icon: 'message-square',
    },
    {
      title: 'Earnings',
      href: '/contractor/earnings',
      icon: 'dollar-sign',
    },
  ];

  const navItems = user?.role === 'contractor' ? contractorNav : homeownerNav;

  if (!user) {
    return null; // Don't show navigation for non-authenticated users
  }

  return (
    <nav className="border-b bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-xl font-bold text-blue-600">
                {user.role === 'contractor' ? 'Contractor Portal' : 'Homeowner Portal'}
              </span>
            </div>
            <div className="hidden md:ml-10 md:block">
              <div className="flex space-x-4">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      className={cn(
                        isActive
                          ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500'
                          : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700',
                        'px-3 py-2 rounded-md text-sm font-medium flex items-center space-x-2 transition-colors'
                      )}
                    >
                      <span className="flex items-center">
                        <i className={`lucide lucide-${item.icon} h-4 w-4`} />
                      </span>
                      <span>{item.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
          
          <div className="hidden md:block">
            <div className="ml-4 flex items-center md:ml-6">
              <Link
                to="/profile"
                className="flex items-center space-x-2 text-sm font-medium text-gray-700 hover:text-blue-600"
              >
                <span className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                </span>
                <span className="hidden lg:inline">
                  {user.full_name || 'My Profile'}
                </span>
              </Link>
            </div>
          </div>
          
          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              type="button"
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-700 hover:bg-gray-100 focus:outline-none"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              <svg
                className="block h-6 w-6"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="md:hidden" id="mobile-menu">
        <div className="space-y-1 px-2 pt-2 pb-3 sm:px-3">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700',
                  'block px-3 py-2 rounded-md text-base font-medium flex items-center space-x-2'
                )}
              >
                <i className={`lucide lucide-${item.icon} h-4 w-4`} />
                <span>{item.title}</span>
              </Link>
            );
          })}
          
          <div className="pt-4 border-t border-gray-200 mt-4">
            <Link
              to="/profile"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700"
            >
              <div className="flex items-center space-x-2">
                <span className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-sm font-semibold">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                </span>
                <span>My Profile</span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default MainNav;
