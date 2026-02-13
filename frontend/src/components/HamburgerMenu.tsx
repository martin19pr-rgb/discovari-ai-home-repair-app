import { useState } from "react";
import { Menu, X, Home, Briefcase, MessageSquare, User, Settings, CreditCard, FileText, CheckCircle, AlertCircle, TrendingUp, Calendar, DollarSign, Wrench, LogOut } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUser, SignedIn, SignedOut, SignOutButton } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";

interface HamburgerMenuProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

interface MenuGroup {
  title: string;
  items: Array<{
    label: string;
    icon: React.ReactNode;
    path: string;
    badge?: string;
  }>;
}

export default function HamburgerMenu({ isOpen, setIsOpen }: HamburgerMenuProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useUser();
  const role = (user?.unsafeMetadata?.role as string) || 'homeowner';

  const handleNavigation = (path: string) => {
    navigate(path);
    setIsOpen(false);
  };

  // Contractor workflow menu
  const contractorMenu: MenuGroup[] = [
    {
      title: "Main",
      items: [
        { label: "Dashboard", icon: <Home className="w-4 h-4" />, path: "/contractor-dashboard" },
        { label: "Active Jobs", icon: <Briefcase className="w-4 h-4" />, path: "/contractor/jobs", badge: "3" },
        { label: "My Profile", icon: <User className="w-4 h-4" />, path: "/profile" },
      ],
    },
    {
      title: "Workflow",
      items: [
        { label: "Complete Profile", icon: <FileText className="w-4 h-4" />, path: "/contractor/onboarding" },
        { label: "My Availability", icon: <Calendar className="w-4 h-4" />, path: "/contractor/availability" },
        { label: "Certifications", icon: <CheckCircle className="w-4 h-4" />, path: "/contractor/certifications" },
        { label: "Verification Status", icon: <AlertCircle className="w-4 h-4" />, path: "/contractor/verification" },
      ],
    },
    {
      title: "Finance & Communication",
      items: [
        { label: "Earnings", icon: <TrendingUp className="w-4 h-4" />, path: "/contractor/earnings", badge: "$2,450" },
        { label: "Payments", icon: <CreditCard className="w-4 h-4" />, path: "/contractor/payments" },
        { label: "Messages", icon: <MessageSquare className="w-4 h-4" />, path: "/messages" },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Settings", icon: <Settings className="w-4 h-4" />, path: "/settings" },
        { label: "Payment History", icon: <CreditCard className="w-4 h-4" />, path: "/payment-history" },
      ],
    },
  ];

  // Homeowner workflow menu
  const homeownerMenu: MenuGroup[] = [
    {
      title: "Main",
      items: [
        { label: "Dashboard", icon: <Home className="w-4 h-4" />, path: "/homeowner-dashboard" },
        { label: "My Requests", icon: <AlertCircle className="w-4 h-4" />, path: "/requests" },
        { label: "My Profile", icon: <User className="w-4 h-4" />, path: "/profile" },
      ],
    },
    {
      title: "Service Workflow",
      items: [
        { label: "Report Damage", icon: <FileText className="w-4 h-4" />, path: "/report" },
        { label: "Find Contractors", icon: <Wrench className="w-4 h-4" />, path: "/matching" },
        { label: "My Bookings", icon: <Calendar className="w-4 h-4" />, path: "/bookings" },
        { label: "Track Progress", icon: <TrendingUp className="w-4 h-4" />, path: "/tracking" },
      ],
    },
    {
      title: "Communication & Payments",
      items: [
        { label: "Messages", icon: <MessageSquare className="w-4 h-4" />, path: "/messages" },
        { label: "Payment History", icon: <CreditCard className="w-4 h-4" />, path: "/payment-history" },
      ],
    },
    {
      title: "Account",
      items: [
        { label: "Settings", icon: <Settings className="w-4 h-4" />, path: "/settings" },
      ],
    },
  ];

  const menuGroups = role === "contractor" ? contractorMenu : homeownerMenu;
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="relative">
      {/* Redesigned Hamburger Button - Moved to left, new style */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 rounded-xl transition-all duration-300 bg-gradient-to-br from-slate-700 to-slate-900 hover:from-slate-600 hover:to-slate-800 shadow-lg hover:shadow-xl border border-slate-600/50"
        aria-label="Toggle menu"
        title={isOpen ? "Close menu" : "Open menu"}
      >
        {isOpen ? (
          <X className="h-5 w-5 text-white" />
        ) : (
          <Menu className="h-5 w-5 text-white" />
        )}
      </button>

      {/* Redesigned Dropdown Menu - Slide animation, better organization */}
      {isOpen && (
        <div
          className="absolute left-0 top-full mt-3 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
          style={{ maxHeight: "calc(100vh - 100px)", overflowY: "auto" }}
        >
          <SignedIn>
            {/* User Profile Header */}
            <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-5 py-4 border-b border-slate-600">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold">
                  {user?.firstName?.charAt(0) ?? "U"}
                </div>
                <div>
                  <p className="text-white font-semibold text-sm">
                    {user?.firstName || "User"}
                  </p>
                  <p className="text-slate-300 text-xs capitalize font-medium">{role}</p>
                </div>
              </div>
            </div>

            {/* Menu Groups */}
            <div className="py-2">
              {menuGroups.map((group, groupIdx) => (
                <div key={groupIdx} className="mb-1">
                  {/* Group Title */}
                  <p className="px-5 py-2 text-xs font-bold text-slate-400 uppercase tracking-wide">
                    {group.title}
                  </p>

                  {/* Group Items */}
                  {group.items.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setIsOpen(false)}
                      className={`flex items-center justify-between px-5 py-2.5 transition-colors duration-200 ${
                        isActive(item.path)
                          ? "bg-blue-600/20 text-blue-300 border-l-2 border-blue-500"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white border-l-2 border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400 group-hover:text-slate-300">{item.icon}</span>
                        <span className="font-medium text-sm">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              ))}
            </div>

            {/* Divider */}
            <div className="border-t border-slate-700 my-2"></div>

            {/* Logout Button */}
            <div className="px-3 py-3">
              <SignOutButton redirectUrl="/">
                <button className="w-full flex items-center gap-2 px-3 py-2.5 bg-red-600/20 hover:bg-red-600/30 text-red-300 hover:text-red-200 rounded-lg transition-colors duration-200 font-medium text-sm">
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </SignOutButton>
            </div>
          </SignedIn>

          <SignedOut>
            <div className="px-5 py-6 text-center space-y-3">
              <p className="text-slate-300 text-sm">Sign in to access the menu</p>
              <button
                onClick={() => handleNavigation("/")}
                className="w-full px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 font-medium text-sm"
              >
                Go to Home
              </button>
            </div>
          </SignedOut>
        </div>
      )}
    </div>
  );
}
