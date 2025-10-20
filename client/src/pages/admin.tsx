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
import IntelligenceFeaturesPage from "@/pages/admin/IntelligenceFeaturesPage";
import AnalysisConfigPage from "@/pages/admin/AnalysisConfigPage";

const routeTitles: Record<string, { title: string; parent?: string }> = {
  "/admin": { title: "Dashboard" },
  "/admin/users": { title: "Users", parent: "User Management" },
  "/admin/subscriptions": { title: "Subscriptions", parent: "User Management" },
  "/admin/threat-types": { title: "Threat Types", parent: "Intelligence & Threats" },
  "/admin/features": { title: "Intelligence Features", parent: "Intelligence & Threats" },
  "/admin/analysis-config": { title: "Analysis Configuration", parent: "Intelligence & Threats" },
  "/admin/analyses": { title: "Video Analyses", parent: "System" },
  "/admin/activity": { title: "Activity Logs", parent: "Overview" },
  "/admin/reports": { title: "Reports", parent: "System" },
  "/admin/database": { title: "Database", parent: "System" },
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
              <Route path="/admin/threat-types" component={ThreatTypesPage} />
              <Route path="/admin/features" component={IntelligenceFeaturesPage} />
              <Route path="/admin/analysis-config" component={AnalysisConfigPage} />
              
              {/* Placeholder routes for future pages */}
              <Route path="/admin/users">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">User Management</h2>
                  <p className="text-muted-foreground">Coming soon - Manage users and roles</p>
                </div>
              </Route>
              <Route path="/admin/subscriptions">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Subscriptions</h2>
                  <p className="text-muted-foreground">Coming soon - Monitor subscriptions and billing</p>
                </div>
              </Route>
              <Route path="/admin/analyses">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Video Analyses</h2>
                  <p className="text-muted-foreground">Coming soon - View all analysis results</p>
                </div>
              </Route>
              <Route path="/admin/activity">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Activity Logs</h2>
                  <p className="text-muted-foreground">Coming soon - System audit trail</p>
                </div>
              </Route>
              <Route path="/admin/reports">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Reports</h2>
                  <p className="text-muted-foreground">Coming soon - Generate system reports</p>
                </div>
              </Route>
              <Route path="/admin/database">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Database Management</h2>
                  <p className="text-muted-foreground">Coming soon - Database health and backups</p>
                </div>
              </Route>
              <Route path="/admin/notifications">
                <div className="text-center py-12">
                  <h2 className="text-2xl font-bold mb-2">Notifications</h2>
                  <p className="text-muted-foreground">Coming soon - System alerts and notifications</p>
                </div>
              </Route>
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
