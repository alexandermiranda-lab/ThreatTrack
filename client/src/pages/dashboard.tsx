import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Upload, FileVideo, TrendingUp, Shield, Settings } from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { VideoAnalysis } from "@shared/schema";

export default function Dashboard() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Redirect to login if not authenticated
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: usageData } = useQuery<{
    usage: { videoCount: number };
    limit: number;
    remaining: number;
  }>({
    queryKey: ["/api/user/usage"],
    enabled: isAuthenticated,
  });

  const { data: analyses } = useQuery<VideoAnalysis[]>({
    queryKey: ["/api/video-analyses"],
    enabled: isAuthenticated,
  });

  if (isLoading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const subscription = user.subscription;
  const usage = usageData?.usage?.videoCount || 0;
  const limit = usageData?.limit || 0;
  const remaining = usageData?.remaining || 0;
  const usagePercentage = limit === -1 ? 0 : (usage / limit) * 100;

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1920px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-welcome">
              Welcome back, {user.firstName || user.email || 'User'}!
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage your surveillance analysis and account
            </p>
          </div>
          <div className="flex items-center gap-3">
            {user.isAdmin && (
              <Button variant="outline" asChild data-testid="button-admin-panel">
                <Link href="/admin">
                  <Settings className="w-4 h-4 mr-2" />
                  Admin Panel
                </Link>
              </Button>
            )}
            <Button asChild data-testid="button-upload">
              <Link href="/upload">
                <Upload className="w-4 h-4 mr-2" />
                Upload Video
              </Link>
            </Button>
          </div>
        </div>

        {/* Subscription Status */}
        {subscription ? (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle>Current Plan: {subscription.plan.displayName}</CardTitle>
                  <CardDescription>{subscription.plan.description}</CardDescription>
                </div>
                <Badge 
                  variant={subscription.status === 'active' ? 'default' : 'secondary'}
                  data-testid="badge-subscription-status"
                >
                  {subscription.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Usage Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Videos Used</p>
                  <p className="text-2xl font-bold" data-testid="text-usage">
                    {limit === -1 ? usage : `${usage} / ${limit}`}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Remaining</p>
                  <p className="text-2xl font-bold" data-testid="text-remaining">
                    {limit === -1 ? 'Unlimited' : remaining}
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Billing Cycle</p>
                  <p className="text-2xl font-bold capitalize">
                    {subscription.billingCycle}
                  </p>
                </div>
              </div>

              {/* Progress Bar */}
              {limit !== -1 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Usage this month</span>
                    <span className="font-medium">{Math.round(usagePercentage)}%</span>
                  </div>
                  <Progress value={usagePercentage} className="h-2" />
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-4 border-t">
                <Button variant="outline" asChild data-testid="button-upgrade">
                  <Link href="/pricing">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Upgrade Plan
                  </Link>
                </Button>
                <Button variant="outline" asChild data-testid="button-manage-subscription">
                  <Link href="/settings">
                    Manage Subscription
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-warning">
            <CardContent className="py-12 text-center space-y-4">
              <Shield className="w-16 h-16 text-warning mx-auto" />
              <div>
                <h3 className="text-xl font-semibold mb-2">No Active Subscription</h3>
                <p className="text-muted-foreground mb-6">
                  Subscribe to a plan to start analyzing surveillance footage
                </p>
                <Button asChild data-testid="button-subscribe">
                  <Link href="/pricing">
                    View Pricing Plans
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Analyses */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Analyses</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/analyses">View All</Link>
              </Button>
            </div>
            <CardDescription>
              Your most recent video threat analyses
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!analyses || analyses.length === 0 ? (
              <div className="text-center py-12">
                <FileVideo className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No analyses yet</p>
                <Button asChild>
                  <Link href="/upload">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Your First Video
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {analyses.slice(0, 5).map((analysis) => (
                  <Link href={`/analysis/${analysis.id}`} key={analysis.id}>
                    <div 
                      className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border hover-elevate active-elevate-2"
                      data-testid={`analysis-${analysis.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{analysis.filename}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(analysis.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge 
                        variant={
                          analysis.status === 'completed' ? 'default' :
                          analysis.status === 'failed' ? 'destructive' :
                          'secondary'
                        }
                      >
                        {analysis.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
