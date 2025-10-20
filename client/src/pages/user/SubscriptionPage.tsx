import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  CreditCard, 
  Calendar, 
  TrendingUp, 
  CheckCircle2, 
  Clock,
  AlertCircle,
  Shield
} from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

export default function SubscriptionPage() {
  const { user } = useAuth();

  const { data: usageData } = useQuery<{
    usage: { videoCount: number; periodStart: string; periodEnd: string };
    limit: number;
    remaining: number;
  }>({
    queryKey: ["/api/user/usage"],
    enabled: !!user,
  });

  if (!user) {
    return null;
  }

  const subscription = user.subscription;
  const usage = usageData?.usage?.videoCount || 0;
  const limit = usageData?.limit || 0;
  const remaining = usageData?.remaining || 0;
  const usagePercentage = limit === -1 ? 0 : Math.min((usage / limit) * 100, 100);

  const statusColors = {
    active: "default",
    trialing: "secondary",
    past_due: "destructive",
    canceled: "secondary",
  } as const;

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="max-w-[1920px] mx-auto">
        <h1 className="text-3xl font-bold" data-testid="text-page-title">
          Subscription & Billing
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage your plan, usage, and billing preferences
        </p>
      </div>

      <div className="max-w-[1920px] mx-auto space-y-6">
      {/* Current Plan */}
      {subscription ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl">
                    {subscription.plan.displayName}
                  </CardTitle>
                  <Badge 
                    variant={statusColors[subscription.status as keyof typeof statusColors] || "secondary"}
                    data-testid="badge-status"
                  >
                    {subscription.status}
                  </Badge>
                </div>
                <CardDescription className="text-base">
                  {subscription.plan.description}
                </CardDescription>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">
                  ${subscription.plan.priceMonthly}
                  <span className="text-sm font-normal text-muted-foreground">/mo</span>
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Plan Features */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Video Limit</p>
                  <p className="text-2xl font-bold">
                    {subscription.plan.videoLimit === -1 
                      ? "Unlimited" 
                      : subscription.plan.videoLimit}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    videos per month
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-600/10 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium">Billing Cycle</p>
                  <p className="text-2xl font-bold capitalize">
                    {subscription.billingCycle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    renews automatically
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-600/10 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium">Plan Status</p>
                  <p className="text-2xl font-bold capitalize">
                    {subscription.status}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    since {format(new Date(subscription.createdAt), "MMM d, yyyy")}
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Usage Stats */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Current Usage</h3>
                {usageData?.usage && (
                  <p className="text-sm text-muted-foreground">
                    Period: {format(new Date(usageData.usage.periodStart), "MMM d")} - {format(new Date(usageData.usage.periodEnd), "MMM d, yyyy")}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="bg-muted/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Videos Used</p>
                        <p className="text-2xl font-bold mt-1" data-testid="text-usage">
                          {usage}
                        </p>
                      </div>
                      <Clock className="w-8 h-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-muted/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Remaining</p>
                        <p className="text-2xl font-bold mt-1 text-green-600" data-testid="text-remaining">
                          {limit === -1 ? "∞" : remaining}
                        </p>
                      </div>
                      <TrendingUp className="w-8 h-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-muted/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Limit</p>
                        <p className="text-2xl font-bold mt-1" data-testid="text-limit">
                          {limit === -1 ? "Unlimited" : limit}
                        </p>
                      </div>
                      <Shield className="w-8 h-8 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Progress Bar */}
              {limit !== -1 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Usage this period</span>
                    <span className="font-medium">{Math.round(usagePercentage)}%</span>
                  </div>
                  <Progress value={usagePercentage} className="h-2" />
                  {usagePercentage >= 80 && (
                    <div className="flex items-center gap-2 text-sm text-amber-600">
                      <AlertCircle className="w-4 h-4" />
                      <span>You're approaching your monthly limit</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Separator />

            {/* Actions */}
            <div className="flex flex-wrap gap-3">
              <Button variant="default" asChild data-testid="button-upgrade">
                <Link href="/pricing">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Upgrade Plan
                </Link>
              </Button>
              <Button variant="outline" asChild data-testid="button-view-pricing">
                <Link href="/pricing">
                  View All Plans
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-warning">
          <CardContent className="py-16 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8 text-warning" />
            </div>
            <div>
              <h3 className="text-2xl font-bold mb-2">No Active Subscription</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                You need an active subscription to upload and analyze surveillance videos. 
                Choose a plan that fits your needs.
              </p>
            </div>
            <Button size="lg" asChild data-testid="button-subscribe">
              <Link href="/pricing">
                <CreditCard className="w-4 h-4 mr-2" />
                View Pricing Plans
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Billing Information */}
      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle>Billing Information</CardTitle>
            <CardDescription>
              Manage your payment method and billing details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium">Payment Method</p>
                  <p className="text-sm text-muted-foreground">
                    Managed through payment provider
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" disabled>
                Update
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              Payment processing is handled securely through our payment provider. 
              Contact support for billing questions.
            </p>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
