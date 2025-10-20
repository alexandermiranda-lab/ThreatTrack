import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, CreditCard, FileVideo, Settings } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { User, SubscriptionPlan } from "@shared/schema";

export default function AdminDashboard() {
  const { user, isLoading, isAuthenticated, isAdmin } = useAuth();
  const { toast } = useToast();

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

  const { data: users } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    enabled: isAuthenticated && isAdmin,
  });

  const { data: subscriptions } = useQuery<Array<{
    user: User;
    plan: SubscriptionPlan;
    status: string;
    billingCycle: string;
  }>>({
    queryKey: ["/api/admin/subscriptions"],
    enabled: isAuthenticated && isAdmin,
  });

  const { data: plans } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/admin/plans"],
    enabled: isAuthenticated && isAdmin,
  });

  const { data: analyses } = useQuery({
    queryKey: ["/api/admin/video-analyses"],
    enabled: isAuthenticated && isAdmin,
  });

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

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <Badge variant="destructive">Admin</Badge>
          </div>
          <p className="text-muted-foreground">
            Manage users, subscriptions, and system settings
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                  <p className="text-3xl font-bold mt-2" data-testid="stat-total-users">
                    {users?.length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Subscriptions</p>
                  <p className="text-3xl font-bold mt-2" data-testid="stat-active-subs">
                    {subscriptions?.filter(s => s.status === 'active').length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-success/10 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-success" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Analyses</p>
                  <p className="text-3xl font-bold mt-2" data-testid="stat-total-analyses">
                    {analyses?.length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
                  <FileVideo className="w-6 h-6 text-warning" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Plans Available</p>
                  <p className="text-3xl font-bold mt-2" data-testid="stat-plans">
                    {plans?.filter(p => p.isActive).length || 0}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Settings className="w-6 h-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Views */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto">
            <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
            <TabsTrigger value="subscriptions" data-testid="tab-subscriptions">Subscriptions</TabsTrigger>
            <TabsTrigger value="plans" data-testid="tab-plans">Plans</TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>All Users</CardTitle>
                <CardDescription>Manage user accounts and permissions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users?.map((u) => (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border"
                      data-testid={`user-${u.id}`}
                    >
                      <div className="flex items-center gap-4">
                        {u.profileImageUrl && (
                          <img
                            src={u.profileImageUrl}
                            alt={u.email || 'User'}
                            className="w-10 h-10 rounded-full"
                          />
                        )}
                        <div>
                          <p className="font-medium">
                            {u.firstName && u.lastName ? `${u.firstName} ${u.lastName}` : u.email}
                          </p>
                          <p className="text-sm text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {u.isAdmin && <Badge variant="destructive">Admin</Badge>}
                        <Badge variant="secondary">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subscriptions" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Active Subscriptions</CardTitle>
                <CardDescription>Monitor user subscriptions and billing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {subscriptions?.map((sub, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border"
                      data-testid={`subscription-${idx}`}
                    >
                      <div>
                        <p className="font-medium">{sub.user.email}</p>
                        <p className="text-sm text-muted-foreground">
                          {sub.plan.displayName} - {sub.billingCycle}
                        </p>
                      </div>
                      <Badge 
                        variant={sub.status === 'active' ? 'default' : 'secondary'}
                      >
                        {sub.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="plans" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Plans</CardTitle>
                <CardDescription>Manage pricing tiers and features</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {plans?.map((plan) => (
                    <div
                      key={plan.id}
                      className="p-4 rounded-lg border"
                      data-testid={`plan-${plan.name}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{plan.displayName}</h3>
                          <p className="text-sm text-muted-foreground">{plan.description}</p>
                        </div>
                        <Badge variant={plan.isActive ? 'default' : 'secondary'}>
                          {plan.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Monthly</p>
                          <p className="font-semibold">${plan.priceMonthly / 100}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Yearly</p>
                          <p className="font-semibold">
                            {plan.priceYearly ? `$${plan.priceYearly / 100}` : 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Video Limit</p>
                          <p className="font-semibold">
                            {plan.videoLimit === -1 ? 'Unlimited' : plan.videoLimit}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Sort Order</p>
                          <p className="font-semibold">{plan.sortOrder}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
