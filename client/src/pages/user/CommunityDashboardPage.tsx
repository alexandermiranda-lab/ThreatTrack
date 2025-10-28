import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Users, TrendingUp, Award, Activity, CheckCircle2, AlertCircle, Eye } from "lucide-react";
import { Link } from "wouter";
import { useCommunityAccess } from "@/hooks/useCommunityAccess";

type CommunityMembership = {
  id: string;
  userId: string;
  role: string;
  enrolledAt: Date;
  isActive: boolean;
};

type CommunityMetrics = {
  id: string;
  totalMembers: number;
  activeMembers: number;
  observers: number;
  contributors: number;
  validators: number;
  totalAnalysesShared: number;
  totalThreatsValidated: number;
  totalInvestigationsShared: number;
  analysesViewedToday: number;
  analysesViewedThisWeek: number;
  analysesViewedThisMonth: number;
  periodStart: Date;
  periodEnd: Date;
  calculatedAt: Date;
};

type UserContribution = {
  analysesShared: number;
  threatsValidated: number;
  investigationsShared: number;
  analysisReferences: number;
};

type ValidationQueueItem = {
  id: string;
  title: string;
  sharedAt: Date;
  vehicleCount: number;
  userName: string;
};

export default function CommunityDashboardPage() {
  // Check community membership access
  const { isLoading: accessLoading, canAccess } = useCommunityAccess();

  // Fetch membership
  const { data: membership, isLoading: membershipLoading } = useQuery<CommunityMembership>({
    queryKey: ["/api/community/membership"],
    enabled: canAccess,
  });

  // Fetch community metrics
  const { data: metrics, isLoading: metricsLoading } = useQuery<CommunityMetrics>({
    queryKey: ["/api/community/metrics"],
    enabled: canAccess && !!membership?.isActive,
  });

  // Mock user contributions (would be fetched from backend)
  const { data: contributions } = useQuery<UserContribution>({
    queryKey: ["/api/community/user-contributions"],
    enabled: canAccess && !!membership?.isActive,
    // Mock data for now
    queryFn: async () => ({
      analysesShared: 0,
      threatsValidated: 0,
      investigationsShared: 0,
      analysisReferences: 0,
    }),
  });

  // Mock validation queue (would be fetched from backend)
  const { data: validationQueue = [] } = useQuery<ValidationQueueItem[]>({
    queryKey: ["/api/community/validation-queue"],
    enabled: canAccess && !!membership?.isActive,
    // Mock data for now
    queryFn: async () => [],
  });

  const isLoading = accessLoading || membershipLoading || metricsLoading;
  const isMember = membership?.isActive;

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "validator":
        return "default";
      case "contributor":
        return "secondary";
      case "observer":
        return "outline";
      default:
        return "outline";
    }
  };

  // Show loading state while checking access
  if (accessLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
          <p className="text-sm text-muted-foreground">Checking community access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-width-6xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2" data-testid="heading-community-dashboard">
            Community Dashboard
          </h1>
          <p className="text-muted-foreground">
            Track your contributions and community activity
          </p>
        </div>
        {isMember && (
          <Badge variant={getRoleBadgeVariant(membership.role)} className="text-sm" data-testid="badge-user-role">
            {membership.role.charAt(0).toUpperCase() + membership.role.slice(1)}
          </Badge>
        )}
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground" data-testid="text-loading">
            Loading dashboard...
          </CardContent>
        </Card>
      ) : !isMember ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Join the Community
            </CardTitle>
            <CardDescription>
              You need to be a community member to access the dashboard
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Not a Community Member</AlertTitle>
              <AlertDescription>
                Join the Community Intelligence Program to share analyses, validate threats,
                and contribute to collective threat intelligence.
              </AlertDescription>
            </Alert>
            <div className="flex justify-end">
              <Button asChild data-testid="button-join-community">
                <Link href="/community/settings">
                  <Users className="h-4 w-4 mr-2" />
                  Join Community
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* User Contributions Summary */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Analyses Shared</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-analyses-shared">
                  {contributions?.analysesShared ?? 0}
                </div>
                <p className="text-xs text-muted-foreground" data-testid="text-analyses-shared-description">
                  Shared with the community
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Threats Validated</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-threats-validated">
                  {contributions?.threatsValidated ?? 0}
                </div>
                <p className="text-xs text-muted-foreground" data-testid="text-threats-validated-description">
                  Validations submitted
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Investigations Shared</CardTitle>
                <Award className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-investigations-shared">
                  {contributions?.investigationsShared ?? 0}
                </div>
                <p className="text-xs text-muted-foreground" data-testid="text-investigations-shared-description">
                  Investigation findings
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">References</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="text-analysis-references">
                  {contributions?.analysisReferences ?? 0}
                </div>
                <p className="text-xs text-muted-foreground" data-testid="text-analysis-references-description">
                  Times referenced by others
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Community Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Community Statistics
              </CardTitle>
              <CardDescription>
                Overall community activity and participation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-total-members">
                    Total Members
                  </p>
                  <p className="text-3xl font-bold" data-testid="text-total-members">
                    {metrics?.totalMembers ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid="text-active-members">
                    {metrics?.activeMembers ?? 0} active this month
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-analyses-shared">
                    Analyses Shared
                  </p>
                  <p className="text-3xl font-bold" data-testid="text-total-analyses-shared">
                    {metrics?.totalAnalysesShared ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid="text-analyses-viewed-week">
                    {metrics?.analysesViewedThisWeek ?? 0} views this week
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-threats-validated">
                    Threats Validated
                  </p>
                  <p className="text-3xl font-bold" data-testid="text-total-threats-validated">
                    {metrics?.totalThreatsValidated ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid="text-threats-validated-impact">
                    Improving AI accuracy
                  </p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-observers">Observers</p>
                  <p className="text-xl font-bold" data-testid="text-observers">
                    {metrics?.observers ?? 0}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-contributors">Contributors</p>
                  <p className="text-xl font-bold" data-testid="text-contributors">
                    {metrics?.contributors ?? 0}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground" data-testid="label-validators">Validators</p>
                  <p className="text-xl font-bold" data-testid="text-validators">
                    {metrics?.validators ?? 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Validation Queue */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Validation Queue
                  </CardTitle>
                  <CardDescription>
                    Community analyses awaiting threat validation
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild data-testid="button-browse-community">
                  <Link href="/community">
                    Browse All
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {validationQueue.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <p className="text-sm text-muted-foreground" data-testid="text-no-validation-queue">
                    No analyses in the validation queue
                  </p>
                  <p className="text-xs text-muted-foreground" data-testid="text-validation-queue-hint">
                    Check back later or browse the community page
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {validationQueue.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                      data-testid={`validation-queue-item-${item.id}`}
                    >
                      <div className="space-y-1">
                        <p className="font-medium" data-testid={`text-analysis-title-${item.id}`}>
                          {item.title}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-analysis-details-${item.id}`}>
                          By {item.userName} • {item.vehicleCount} vehicles detected
                        </p>
                        <p className="text-xs text-muted-foreground" data-testid={`text-analysis-shared-${item.id}`}>
                          Shared {new Date(item.sharedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" asChild data-testid={`button-validate-${item.id}`}>
                        <Link href={`/community/analyses/${item.id}`}>
                          Validate
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Manage your community participation
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" asChild data-testid="button-share-analysis">
                <Link href="/analyses">
                  <Activity className="h-4 w-4 mr-2" />
                  Share Analysis
                </Link>
              </Button>
              <Button variant="outline" asChild data-testid="button-validate-threats">
                <Link href="/community">
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Validate Threats
                </Link>
              </Button>
              <Button variant="outline" asChild data-testid="button-community-settings">
                <Link href="/community/settings">
                  <Users className="h-4 w-4 mr-2" />
                  Community Settings
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
