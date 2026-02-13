import * as React from "react";
import {
  Menu,
  X,
  Home,
  FileText,
  Users,
  Calendar,
  MessageSquare,
  User,
  Settings,
  CreditCard,
  Briefcase,
  TrendingUp,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useUser, SignedIn, SignedOut } from "@clerk/clerk-react";
import { UserButton } from "@clerk/clerk-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

export const MobileNavSidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUser();
  const role = (user?.unsafeMetadata?.role as string) || "homeowner";

  // Homeowner navigation items
  const homeownerNavItems: NavItem[] = [
    {
      label: "Dashboard",
      path: "/homeowner-dashboard",
      icon: <Home className="h-5 w-5" />,
    },
    {
      label: "Report Damage",
      path: "/damage-report",
      icon: <FileText className="h-5 w-5" />,
    },
    {
      label: "Find Contractors",
      path: "/matching",
      icon: <Users className="h-5 w-5" />,
    },
    {
      label: "My Bookings",
      path: "/booking-tracking",
      icon: <Calendar className="h-5 w-5" />,
    },
    {
      label: "Messages",
      path: "/messages",
      icon: <MessageSquare className="h-5 w-5" />,
    },
    { label: "Profile", path: "/profile", icon: <User className="h-5 w-5" /> },
    {
      label: "Settings",
      path: "/settings",
      icon: <Settings className="h-5 w-5" />,
    },
    {
      label: "Payment History",
      path: "/payment-history",
      icon: <CreditCard className="h-5 w-5" />,
    },
  ];

  // Contractor navigation items
  const contractorNavItems: NavItem[] = [
    {
      label: "Dashboard",
      path: "/contractor-dashboard",
      icon: <Home className="h-5 w-5" />,
    },
    {
      label: "My Jobs",
      path: "/contractor-dashboard",
      icon: <Briefcase className="h-5 w-5" />,
    },
    {
      label: "Earnings",
      path: "/contractor-dashboard",
      icon: <TrendingUp className="h-5 w-5" />,
    },
    {
      label: "Complaints",
      path: "/contractor-dashboard",
      icon: <AlertCircle className="h-5 w-5" />,
    },
    {
      label: "Messages",
      path: "/messages",
      icon: <MessageSquare className="h-5 w-5" />,
    },
    { label: "Profile", path: "/profile", icon: <User className="h-5 w-5" /> },
    {
      label: "Settings",
      path: "/settings",
      icon: <Settings className="h-5 w-5" />,
    },
  ];

  const navItems =
    role === "contractor" ? contractorNavItems : homeownerNavItems;

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsOpen(false);
  };

  return (
    <>
      <SignedIn>
        {/* Hamburger Toggle Button - Compact, fixed position */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="fixed top-4 left-4 z-40 p-2 rounded-lg hover:bg-secondary/80 transition-colors lg:hidden"
          aria-label="Toggle sidebar"
          title="Open menu"
        >
          {isOpen ? (
            <X className="h-6 w-6 text-red-500" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>

        {/* Compact Sidebar - Minimal width, slides in from left */}
        <div
          className={cn(
            "fixed left-0 top-0 z-30 h-screen w-56 bg-background/95 backdrop-blur-sm border-r border-border/40 transform transition-transform duration-300 ease-out lg:hidden overflow-y-auto",
            isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          )}
        >
          {/* Sidebar Header - Logo and Brand */}
          <div className="sticky top-0 p-4 border-b border-border/40 bg-background/80 backdrop-blur-sm">
            <h2 className="text-sm font-bold text-primary">
              {role === "contractor" ? "Contractor Hub" : "Homeowner Hub"}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              {role === "contractor" ? "Manage your jobs" : "Find help fast"}
            </p>
          </div>

          {/* Navigation Items - Icon + Label */}
          <nav className="p-2 space-y-1">
            {navItems.map((item, index) => (
              <button
                key={`${item.path}-${index}`}
                onClick={() => handleNavigation(item.path)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200 font-medium text-sm",
                  location.pathname === item.path ||
                    location.pathname.startsWith(
                      item.path.split("/").slice(0, -1).join("/"),
                    )
                    ? "bg-primary text-primary-foreground shadow-md"
                    : "text-foreground/70 hover:bg-secondary/60 hover:text-foreground",
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          {/* Sidebar Footer - User Info and Actions */}
          <div className="absolute bottom-0 w-full p-4 border-t border-border/40 bg-muted/30 space-y-3">
            <div className="flex items-center gap-2">
              <UserButton showName={true} />
            </div>
            <p className="text-xs text-muted-foreground">
              {user
                ? `Welcome, ${user.firstName || "User"}`
                : "Sign in to access"}
            </p>
            <p className="text-xs font-semibold text-primary uppercase">
              {role === "contractor" ? "Contractor" : "Homeowner"}
            </p>
          </div>
        </div>

        {/* Overlay when sidebar is open */}
        {isOpen && (
          <div
            className="fixed inset-0 z-20 bg-black/50 lg:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
        )}
      </SignedIn>

      <SignedOut>{/* No sidebar for unsigned users */}</SignedOut>
    </>
  );
};

export default MobileNavSidebar;
