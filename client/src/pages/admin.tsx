import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import { Breadcrumb, type BreadcrumbItem } from "@/components/Breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Bell, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Route, Switch, useLocation } from "wouter";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import ThreatTypesPage from "@/pages/admin/ThreatTypesPage";
import ThreatTuningPage from "@/pages/admin/ThreatTuningPage";
import IntelligenceFeaturesPage from "@/pages/admin/IntelligenceFeaturesPage";
import AnalysisConfigPage from "@/pages/admin/AnalysisConfigPage";
import UsersPage from "@/pages/admin/UsersPage";
import SubscriptionsPage from "@/pages/admin/SubscriptionsPage";
import VideoAnalysesPage from "@/pages/admin/VideoAnalysesPage";
import UserPlanOverridesPage from "@/pages/admin/UserPlanOverridesPage";
import PlansPage from "@/pages/admin/PlansPage";
import ActivityLogsPage from "@/pages/admin/ActivityLogsPage";
import ReportsPage from "@/pages/admin/ReportsPage";
import DatabasePage from "@/pages/admin/DatabasePage";
import AdminDocumentationPage from "@/pages/admin/AdminDocumentationPage";
import CommunityMembershipPage from "@/pages/admin/CommunityMembershipPage";

const routeTitles: Record<string, { title: string; parent?: string }> = {
  "/admin": { title: "Dashboard" },
  "/admin/users": { title: "Users", parent: "User Management" },
  "/admin/subscriptions": { title: "Subscriptions", parent: "User Management" },
  "/admin/plans": { title: "Subscription Plans", parent: "User Management" },
  "/admin/community-membership": { title: "Community Membership", parent: "Community" },
  "/admin/threat-types": { title: "Threat Types", parent: "Intelligence & Threats" },
  "/admin/threat-tuning": { title: "Threat Tuning", parent: "Intelligence & Threats" },
  "/admin/features": { title: "Intelligence Features", parent: "Intelligence & Threats" },
  "/admin/analysis-config": { title: "Analysis Configuration", parent: "Intelligence & Threats" },
  "/admin/analyses": { title: "Video Analyses", parent: "System" },
  "/admin/user-plan-overrides": { title: "User Plan Overrides", parent: "System" },
  "/admin/activity": { title: "Activity Logs", parent: "Overview" },
  "/admin/reports": { title: "Reports", parent: "System" },
  "/admin/database": { title: "Database", parent: "System" },
  "/admin/documentation": { title: "Documentation", parent: "System" },
  "/admin/notifications": { title: "Notifications", parent: "System" },
};

function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const route = routeTitles[pathname];
  if (!route) return [];

  const breadcrumbs: BreadcrumbItem[] = [];
  if (route.parent) {
    breadcrumbs.push({ label: route.parent });
  }
  breadcrumbs.push({ label: route.title });
  
  return breadcrumbs;
}

export default function AdminDashboard() {
  const { user, isLoading, isAuthenticated, isAdmin } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }

    if (!isLoading && !isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1000);
      return;
    }
  }, [isAuthenticated, isAdmin, isLoading, toast]);

  if (isLoading || !user || !isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  const breadcrumbs = getBreadcrumbs(location);

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background">
        <AdminSidebar />
        
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Top Navigation Bar */}
          <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
            <div className="flex items-center gap-4 px-6 py-3">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <Separator orientation="vertical" className="h-6" />
              <Breadcrumb items={breadcrumbs} />
              
              <div className="flex-1" />
              
              {/* Search and Actions */}
              <div className="flex items-center gap-2">
                <div className="relative hidden md:block">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search..."
                    className="w-64 pl-9"
                    data-testid="input-search"
                  />
                </div>
                <Button size="icon" variant="ghost" data-testid="button-notifications">
                  <Bell className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-6">
            <Switch>
              <Route path="/admin" component={AdminDashboardPage} />
              <Route path="/admin/users" component={UsersPage} />
              <Route path="/admin/subscriptions" component={SubscriptionsPage} />
              <Route path="/admin/plans" component={PlansPage} />
              <Route path="/admin/community-membership" component={CommunityMembershipPage} />
              <Route path="/admin/analyses" component={VideoAnalysesPage} />
              <Route path="/admin/user-plan-overrides" component={UserPlanOverridesPage} />
              <Route path="/admin/threat-types" component={ThreatTypesPage} />
              <Route path="/admin/threat-tuning" component={ThreatTuningPage} />
              <Route path="/admin/features" component={IntelligenceFeaturesPage} />
              <Route path="/admin/analysis-config" component={AnalysisConfigPage} />
              <Route path="/admin/activity" component={ActivityLogsPage} />
              <Route path="/admin/reports" component={ReportsPage} />
              <Route path="/admin/database" component={DatabasePage} />
              <Route path="/admin/documentation" component={AdminDocumentationPage} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
