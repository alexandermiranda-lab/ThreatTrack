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
import {
  LayoutDashboard,
  Users,
  Shield,
  Eye,
  Settings,
  FileText,
  AlertTriangle,
  Activity,
  Zap,
  Database,
  Bell,
  LogOut,
  DollarSign,
  Sliders,
  BookOpen,
  ArrowLeft,
} from "lucide-react";
import { useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { LogoIcon } from "@/components/LogoIcon";

const navigationItems = [
  {
    title: "Overview",
    items: [
      {
        title: "Dashboard",
        url: "/admin",
        icon: LayoutDashboard,
        description: "System overview and statistics",
      },
      {
        title: "Activity Logs",
        url: "/admin/activity",
        icon: Activity,
        description: "System audit and user actions",
      },
    ],
  },
  {
    title: "User Management",
    items: [
      {
        title: "Users",
        url: "/admin/users",
        icon: Users,
        description: "Manage user accounts and roles",
      },
      {
        title: "Subscriptions",
        url: "/admin/subscriptions",
        icon: Shield,
        description: "Monitor subscription plans and billing",
      },
      {
        title: "Subscription Plans",
        url: "/admin/plans",
        icon: DollarSign,
        description: "Manage pricing tiers and features",
      },
    ],
  },
  {
    title: "Community",
    items: [
      {
        title: "Membership Requests",
        url: "/admin/community-membership",
        icon: Users,
        description: "Review and approve community join requests",
      },
    ],
  },
  {
    title: "Intelligence & Threats",
    items: [
      {
        title: "Threat Types",
        url: "/admin/threat-types",
        icon: AlertTriangle,
        description: "Configure threat classifications",
      },
      {
        title: "Threat Tuning",
        url: "/admin/threat-tuning",
        icon: Sliders,
        description: "Fine-tune threat detection parameters",
      },
      {
        title: "Intelligence Features",
        url: "/admin/features",
        icon: Zap,
        description: "Manage analysis capabilities",
      },
      {
        title: "Analysis Config",
        url: "/admin/analysis-config",
        icon: Settings,
        description: "Fine-tune detection algorithms",
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        title: "Video Analyses",
        url: "/admin/analyses",
        icon: Eye,
        description: "View all analysis results",
      },
      {
        title: "User Plan Overrides",
        url: "/admin/user-plan-overrides",
        icon: Settings,
        description: "Customize user limits and features",
      },
      {
        title: "Reports",
        url: "/admin/reports",
        icon: FileText,
        description: "System reports and exports",
      },
      {
        title: "Database",
        url: "/admin/database",
        icon: Database,
        description: "Database health and backups",
      },
      {
        title: "Documentation",
        url: "/admin/documentation",
        icon: BookOpen,
        description: "Technical documentation and guides",
      },
      {
        title: "Notifications",
        url: "/admin/notifications",
        icon: Bell,
        description: "System alerts and notifications",
      },
    ],
  },
];

export function AdminSidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <Sidebar data-testid="admin-sidebar">
      <SidebarHeader className="border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center">
            <LogoIcon className="w-6 h-6 text-sidebar-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">Admin Portal</p>
            <p className="text-xs text-muted-foreground truncate">Counter-Intelligence</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4">
        {navigationItems.map((group, idx) => (
          <SidebarGroup key={idx}>
            <SidebarGroupLabel className="text-xs uppercase tracking-wider text-muted-foreground px-3 mb-2">
              {group.title}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const isActive = location === item.url;
                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={item.description}
                      >
                        <a href={item.url} className="flex items-center gap-3" data-testid={`link-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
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
      </SidebarContent>

      <SidebarFooter className="border-t p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-xs font-semibold text-primary">
                {user?.firstName?.[0] || user?.email?.[0]?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">
                {user?.firstName && user?.lastName 
                  ? `${user.firstName} ${user.lastName}` 
                  : user?.email}
              </p>
              <Badge variant="destructive" className="text-xs mt-1">
                {user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}
              </Badge>
            </div>
          </div>
          <Separator />
          <Button
            variant="ghost"
            className="w-full justify-start"
            asChild
            data-testid="button-back-to-dashboard"
          >
            <a href="/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </a>
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={handleLogout}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
