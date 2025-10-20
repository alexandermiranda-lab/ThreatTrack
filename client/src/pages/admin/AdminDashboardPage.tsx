import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, CreditCard, FileVideo, Settings, Activity, Shield } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { User, SubscriptionPlan, VideoAnalysis } from "@shared/schema";

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  const { data: subscriptions } = useQuery<Array<{
    user: User;
    plan: SubscriptionPlan;
    status: string;
  }>>({
    queryKey: ["/api/admin/subscriptions"],
  });

  const { data: plans } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/admin/plans"],
  });

  const { data: analyses } = useQuery<VideoAnalysis[]>({
    queryKey: ["/api/admin/video-analyses"],
  });

  const stats = [
    {
      title: "Total Users",
      value: users?.length || 0,
      icon: Users,
      color: "bg-blue-500/10 text-blue-500",
      testId: "stat-total-users",
    },
    {
      title: "Active Subscriptions",
      value: subscriptions?.filter(s => s.status === 'active').length || 0,
      icon: CreditCard,
      color: "bg-green-500/10 text-green-500",
      testId: "stat-active-subs",
    },
    {
      title: "Video Analyses",
      value: analyses?.length || 0,
      icon: FileVideo,
      color: "bg-purple-500/10 text-purple-500",
      testId: "stat-total-analyses",
    },
    {
      title: "Active Plans",
      value: plans?.filter(p => p.isActive).length || 0,
      icon: Settings,
      color: "bg-amber-500/10 text-amber-500",
      testId: "stat-plans",
    },
  ];

  const recentActivity = [
    {
      action: "New user registration",
      user: users?.[users.length - 1]?.email || "Unknown",
      timestamp: "2 minutes ago",
      icon: Users,
    },
    {
      action: "Video analysis completed",
      user: "Analysis #" + (analyses?.length || 0),
      timestamp: "15 minutes ago",
      icon: FileVideo,
    },
    {
      action: "Subscription activated",
      user: subscriptions?.[0]?.user.email || "Unknown",
      timestamp: "1 hour ago",
      icon: Shield,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Dashboard Overview</h2>
        <p className="text-muted-foreground">Welcome back, {user?.firstName || 'Admin'}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-bold mt-2" data-testid={stat.testId}>
                    {stat.value}
                  </p>
                </div>
                <div className={`w-12 h-12 rounded-lg ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
            <div className="space-y-4">
              {recentActivity.map((activity, idx) => (
                <div key={idx} className="flex items-start gap-3 pb-3 border-b last:border-0">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <activity.icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{activity.action}</p>
                    <p className="text-sm text-muted-foreground truncate">{activity.user}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.timestamp}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <h3 className="text-lg font-semibold mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Super Admins</span>
                <Badge variant="destructive">
                  {users?.filter(u => u.role === 'super_admin').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Administrators</span>
                <Badge variant="secondary">
                  {users?.filter(u => u.role === 'administrator').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Threat Analysts</span>
                <Badge variant="outline">
                  {users?.filter(u => u.role === 'threat_analyst').length || 0}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Regular Users</span>
                <Badge variant="outline">
                  {users?.filter(u => u.role === 'user').length || 0}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
