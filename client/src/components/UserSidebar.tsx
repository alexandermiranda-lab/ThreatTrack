import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Upload,
  FileVideo,
  FileText,
  CreditCard,
  User,
  Settings,
  Shield,
  LogOut,
  Activity,
  Share2,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import type { AnalysisWithVehicles } from "@shared/schema";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

const staticNavigationItems = [
  {
    title: "Main",
    items: [
      {
        title: "Dashboard",
        url: "/dashboard",
        icon: LayoutDashboard,
        description: "Overview and quick stats",
      },
      {
        title: "Upload Video",
        url: "/upload",
        icon: Upload,
        description: "Analyze new surveillance footage",
      },
    ],
  },
  {
    title: "Account",
    items: [
      {
        title: "Subscription",
        url: "/subscription",
        icon: CreditCard,
        description: "Manage your plan and billing",
      },
      {
        title: "Settings",
        url: "/settings",
        icon: Settings,
        description: "Account preferences",
      },
    ],
  },
];

export function UserSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const { data: usageData } = useQuery<{
    usage: { videoCount: number };
    limit: number;
    remaining: number;
  }>({
    queryKey: ["/api/user/usage"],
    enabled: !!user,
  });

  // Fetch user's analyses for nested navigation
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
    enabled: !!user,
  });

  const completedAnalyses = analyses?.filter(a => a.status === "completed") || [];

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "/";
    }
  };

  const usage = usageData?.usage?.videoCount || 0;
  const limit = usageData?.limit || 0;
  const remaining = usageData?.remaining || 0;

  return (
    <Sidebar>
      <SidebarHeader className="border-b border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
            <Shield className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-sidebar-foreground truncate">
              Threat Analysis
            </h2>
            <p className="text-xs text-sidebar-foreground/60 truncate">
              AI Surveillance System
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {/* Static Navigation Items */}
        {staticNavigationItems.map((section) => (
          <SidebarGroup key={section.title}>
            <SidebarGroupLabel>{section.title}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive = location === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.description}
                        data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <a href={item.url} className="flex items-center gap-3">
                          <item.icon className="w-4 h-4" />
                          <span>{item.title}</span>
                        </a>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}

        {/* Analysis Section with Nested Items */}
        <SidebarGroup>
          <SidebarGroupLabel>Analysis</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {/* Collapsible Analysis with Sub-items */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={location === "/analyses"}
                  tooltip="View all analyses"
                  data-testid="nav-analysis"
                >
                  <a href="/analyses" className="flex items-center gap-3">
                    <FileVideo className="w-4 h-4" />
                    <span>Analysis</span>
                    {completedAnalyses.length > 0 && (
                      <Badge variant="secondary" className="ml-auto">
                        {completedAnalyses.length}
                      </Badge>
                    )}
                  </a>
                </SidebarMenuButton>
                
                {/* Nested Analysis Items */}
                {completedAnalyses.length > 0 && (
                  <SidebarMenuSub>
                    {completedAnalyses.slice(0, 5).map((analysis) => {
                      const analysisPath = `/analysis/${analysis.id}`;
                      const isActive = location === analysisPath;
                      return (
                        <SidebarMenuSubItem key={analysis.id}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={isActive}
                            data-testid={`nav-analysis-${analysis.id}`}
                          >
                            <a href={analysisPath} className="flex items-center gap-2">
                              <ChevronRight className="w-3 h-3" />
                              <span className="truncate text-xs">
                                {analysis.filename.length > 20 
                                  ? analysis.filename.substring(0, 20) + "..." 
                                  : analysis.filename}
                              </span>
                            </a>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      );
                    })}
                    {completedAnalyses.length > 5 && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild>
                          <a href="/analyses" className="text-xs text-muted-foreground">
                            + {completedAnalyses.length - 5} more...
                          </a>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>

              {/* Threats */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={location === "/threats"}
                  tooltip="Threat management and history"
                  data-testid="nav-threats"
                >
                  <a href="/threats" className="flex items-center gap-3">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Threats</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Reports */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={location === "/reports"}
                  tooltip="Access PDF reports"
                  data-testid="nav-reports"
                >
                  <a href="/reports" className="flex items-center gap-3">
                    <FileText className="w-4 h-4" />
                    <span>Reports</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {/* Secure Sharing */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  isActive={location === "/shares"}
                  tooltip="Share reports securely"
                  data-testid="nav-secure-sharing"
                >
                  <a href="/shares" className="flex items-center gap-3">
                    <Share2 className="w-4 h-4" />
                    <span>Secure Sharing</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Admin Access */}
        {user?.isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    tooltip="Access admin dashboard"
                    data-testid="nav-admin-panel"
                  >
                    <a href="/admin" className="flex items-center gap-3">
                      <Shield className="w-4 h-4" />
                      <span>Admin Panel</span>
                      <Badge variant="secondary" className="ml-auto">
                        Admin
                      </Badge>
                    </a>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        {/* Usage Summary */}
        {user?.subscription && (
          <div className="p-4 space-y-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-sidebar-foreground/60">Video Usage</span>
                <span className="text-sidebar-foreground font-medium">
                  {limit === -1 ? `${usage} videos` : `${usage} / ${limit}`}
                </span>
              </div>
              {limit !== -1 && (
                <div className="h-1.5 bg-sidebar-accent/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min((usage / limit) * 100, 100)}%` }}
                  />
                </div>
              )}
            </div>
            <div className="pt-2 border-t border-sidebar-border">
              <p className="text-xs text-sidebar-foreground/60">Current Plan</p>
              <p className="text-sm font-medium text-sidebar-foreground">
                {user.subscription.plan.displayName}
              </p>
            </div>
          </div>
        )}

        <Separator />

        {/* User Profile & Logout */}
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-3 px-2 py-1.5 rounded-md">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.firstName || user?.email || "User"}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {user?.email}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start gap-2"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
