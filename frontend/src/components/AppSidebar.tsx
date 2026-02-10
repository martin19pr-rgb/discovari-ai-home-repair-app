import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import {
  Home,
  Camera,
  Users,
  Calendar,
  MessageSquare,
  Settings,
  LogIn,
  UserPlus,
  Shield,
  Wrench,
  Menu,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const mainNavItems = [
  { title: "Home", url: "/", icon: Home },
  { title: "Report Damage", url: "/report", icon: Camera },
  { title: "Find Contractors", url: "/matching", icon: Users },
  { title: "My Bookings", url: "/bookings", icon: Calendar },
  { title: "Messages", url: "/messages", icon: MessageSquare },
];

const contractorNavItems = [
  { title: "Contractor Dashboard", url: "/contractor", icon: Wrench },
];

const AppSidebar = () => {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(true);

  const isActive = (path: string) => location.pathname === path;

  return (
    <Sidebar
      className={`border-r border-border/40 bg-sidebar transition-all duration-300 ${
        collapsed ? "w-[72px]" : "w-[240px]"
      }`}
    >
      <SidebarHeader className="border-b border-border/40 p-4">
        <div className="flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center">
              {/* Blueprint-style logo */}
              <div className="absolute inset-0 rounded-lg bg-primary/10 backdrop-blur-sm" />
              <div className="absolute inset-0.5 rounded-lg border border-primary/30" />
              <Shield className="relative h-5 w-5 text-primary" />
            </div>
            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-foreground">
                  Discovari
                </span>
                <span className="text-[10px] uppercase tracking-widest text-primary">
                  AI Repairs
                </span>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2 py-4">
        {!collapsed && (
          <>
            <SidebarGroup>
              <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground/70">
                Navigation
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {mainNavItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.url)}
                        tooltip={item.title}
                      >
                        <Link
                          to={item.url}
                          className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                            isActive(item.url)
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground"
                          }`}
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-6">
              <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground/70">
                Contractor
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {contractorNavItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.url)}
                        tooltip={item.title}
                      >
                        <Link
                          to={item.url}
                          className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                            isActive(item.url)
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-accent hover:text-foreground"
                          }`}
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border/40 p-4">
        {!collapsed && (
          <div className="flex flex-col gap-2">
            <Button
              asChild
              variant="outline"
              className="w-full justify-start gap-2 border-border/40"
            >
              <Link to="/auth">
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            </Button>
            <Button
              asChild
              className="w-full justify-start gap-2 bg-primary hover:bg-primary/90"
            >
              <Link to="/auth?mode=signup">
                <UserPlus className="h-4 w-4" />
                <span>Get Started</span>
              </Link>
            </Button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;