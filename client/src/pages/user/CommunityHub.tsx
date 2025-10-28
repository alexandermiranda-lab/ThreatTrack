import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Users, 
  Share2, 
  MessageSquare, 
  TrendingUp, 
  Settings, 
  Shield,
  Eye,
  ThumbsUp,
  Search,
  Sparkles,
  FileText,
  ArrowRight,
  AlertCircle
} from "lucide-react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { useCommunityAccess } from "@/hooks/useCommunityAccess";

interface CommunityAnalysis {
  id: string;
  analysisId: string;
  sharedBy: string;
  viewCount: number;
  referenceCount: number;
  upvotes: number;
  downvotes: number;
  isFeatured: boolean;
  sharedAt: string;
  analysis: {
    id: string;
    filename: string;
    communityShareTitle?: string;
    communityShareDescription?: string;
    uploadedAt: string;
    completedAt?: string;
    vehicles: any[];
  };
  sharedByUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface CommunityStats {
  memberCount: number;
  sharedAnalysesCount: number;
  totalVehiclesDetected: number;
  totalThreatsIdentified: number;
}

export default function CommunityHub() {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // Check community membership access
  const { isLoading: membershipLoading, canAccess } = useCommunityAccess();

  // Fetch community stats
  const { data: stats } = useQuery<CommunityStats>({
    queryKey: ["/api/community/stats"],
    enabled: canAccess, // Only fetch if user has access
  });

  // Fetch shared analyses
  const { data: sharedAnalyses = [], isLoading: analysesLoading } = useQuery<CommunityAnalysis[]>({
    queryKey: ["/api/community/analyses"],
    enabled: canAccess, // Only fetch if user has access
  });

  // Fetch recent discussions (from community portal)
  const { data: recentDiscussions = [] } = useQuery<any[]>({
    queryKey: ["/api/community/posts"],
    enabled: canAccess, // Only fetch if user has access
  });

  const filteredAnalyses = sharedAnalyses.filter(item => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      item.analysis.communityShareTitle?.toLowerCase().includes(searchLower) ||
      item.analysis.filename.toLowerCase().includes(searchLower) ||
      item.analysis.communityShareDescription?.toLowerCase().includes(searchLower)
    );
  });

  // Show loading state while checking membership
  if (membershipLoading) {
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
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-lg border bg-gradient-to-br from-card via-card to-primary/5 p-6">
        <div className="relative z-10">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Community Intelligence</h1>
                  <p className="text-sm text-muted-foreground">
                    Collaborative threat analysis and counter-surveillance intelligence
                  </p>
                </div>
              </div>
            </div>
            <Button asChild variant="outline" data-testid="button-settings">
              <Link href="/community/settings">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Link>
            </Button>
          </div>

          {/* Stats Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Community Members</CardDescription>
                <CardTitle className="text-2xl">{stats?.memberCount || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Shared Analyses</CardDescription>
                <CardTitle className="text-2xl">{stats?.sharedAnalysesCount || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Vehicles Detected</CardDescription>
                <CardTitle className="text-2xl">{stats?.totalVehiclesDetected || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Threats Identified</CardDescription>
                <CardTitle className="text-2xl">{stats?.totalThreatsIdentified || 0}</CardTitle>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview" className="gap-2" data-testid="tab-overview">
            <Shield className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="analyses" className="gap-2" data-testid="tab-analyses">
            <Share2 className="w-4 h-4" />
            Shared Analyses
          </TabsTrigger>
          <TabsTrigger value="discussions" className="gap-2" data-testid="tab-discussions">
            <MessageSquare className="w-4 h-4" />
            Discussions
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            {/* Quick Actions */}
            <Card className="hover-elevate">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-primary" />
                  Share Your Intelligence
                </CardTitle>
                <CardDescription>
                  Help the community by sharing your threat analyses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20 flex-shrink-0 mt-0.5">
                    <span className="text-sm font-semibold text-primary">1</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">Complete your analysis</p>
                    <p className="text-xs text-muted-foreground">Upload and analyze a surveillance video</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20 flex-shrink-0 mt-0.5">
                    <span className="text-sm font-semibold text-primary">2</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">Finalize your findings</p>
                    <p className="text-xs text-muted-foreground">Review and lock your analysis</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/20 flex-shrink-0 mt-0.5">
                    <span className="text-sm font-semibold text-primary">3</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">Share to community</p>
                    <p className="text-xs text-muted-foreground">Click "Share to Community" button</p>
                  </div>
                </div>
                <Button asChild className="w-full mt-2" data-testid="button-go-analyses">
                  <Link href="/analyses">
                    <FileText className="w-4 h-4 mr-2" />
                    Go to My Analyses
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Community Discussions */}
            <Card className="hover-elevate">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-primary" />
                  Community Discussions
                </CardTitle>
                <CardDescription>
                  Learn counter-intelligence tactics and share experiences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 text-destructive" />
                    <span className="font-medium">Threat Alerts</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Shield className="w-4 h-4 text-primary" />
                    <span className="font-medium">Counter-Intelligence Education</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Sparkles className="w-4 h-4 text-warning" />
                    <span className="font-medium">Best Practices</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <MessageSquare className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">Q&A and General Discussion</span>
                  </div>
                </div>
                <Button asChild className="w-full mt-4" variant="outline" data-testid="button-portal">
                  <Link href="/community/portal">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Visit Discussion Portal
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Featured/Recent Analyses */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Featured Intelligence
                  </CardTitle>
                  <CardDescription>Top-rated community shared analyses</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild data-testid="button-view-all">
                  <Link href="/community?tab=analyses">
                    View All <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {analysesLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : sharedAnalyses.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="text-muted-foreground">No shared analyses yet</p>
                  <p className="text-sm text-muted-foreground">Be the first to share your threat intelligence!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sharedAnalyses.slice(0, 3).map((item) => (
                    <Card key={item.id} className="hover-elevate">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <CardTitle className="text-base truncate">
                              {item.analysis.communityShareTitle || item.analysis.filename}
                            </CardTitle>
                            <CardDescription className="line-clamp-1">
                              {item.analysis.communityShareDescription || 'No description'}
                            </CardDescription>
                          </div>
                          {item.isFeatured && (
                            <Badge variant="default" className="gap-1 bg-warning/10 text-warning hover:bg-warning/20 border-warning/20">
                              <Sparkles className="w-3 h-3" />
                              Featured
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent className="pb-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-4 text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Eye className="w-4 h-4" />
                              {item.viewCount}
                            </span>
                            <span className="flex items-center gap-1">
                              <ThumbsUp className="w-4 h-4" />
                              {item.upvotes}
                            </span>
                            <span className="flex items-center gap-1">
                              <Shield className="w-4 h-4" />
                              {item.analysis.vehicles?.length || 0} vehicles
                            </span>
                          </div>
                          <Button variant="ghost" size="sm" asChild data-testid={`button-view-${item.id}`}>
                            <Link href={`/community/analysis/${item.analysisId}`}>
                              View Details <ArrowRight className="w-4 h-4 ml-1" />
                            </Link>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Shared Analyses Tab */}
        <TabsContent value="analyses" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search shared analyses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-analyses"
              />
            </div>
          </div>

          {analysesLoading ? (
            <div className="text-center py-12 text-muted-foreground">Loading analyses...</div>
          ) : filteredAnalyses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Share2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
                <h3 className="text-lg font-semibold mb-2">No analyses found</h3>
                <p className="text-muted-foreground mb-4">
                  {searchTerm ? "Try a different search term" : "No community analyses have been shared yet"}
                </p>
                {!searchTerm && (
                  <Button asChild data-testid="button-share-first">
                    <Link href="/analyses">
                      <Sparkles className="w-4 h-4 mr-2" />
                      Share Your First Analysis
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {filteredAnalyses.map((item) => (
                <Card key={item.id} className="hover-elevate">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg">
                          {item.analysis.communityShareTitle || item.analysis.filename}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">
                          {item.analysis.communityShareDescription || 'No description provided'}
                        </CardDescription>
                        <div className="flex items-center gap-2 mt-2 text-sm text-muted-foreground">
                          <span>Shared by {item.sharedByUser.firstName} {item.sharedByUser.lastName}</span>
                          <span>•</span>
                          <span>{new Date(item.sharedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      {item.isFeatured && (
                        <Badge variant="default" className="gap-1 bg-warning/10 text-warning hover:bg-warning/20 border-warning/20">
                          <Sparkles className="w-3 h-3" />
                          Featured
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-6 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Eye className="w-4 h-4" />
                          {item.viewCount} views
                        </span>
                        <span className="flex items-center gap-1.5">
                          <ThumbsUp className="w-4 h-4" />
                          {item.upvotes} upvotes
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Shield className="w-4 h-4" />
                          {item.analysis.vehicles?.length || 0} vehicles detected
                        </span>
                      </div>
                      <Button variant="default" size="sm" asChild data-testid={`button-view-analysis-${item.id}`}>
                        <Link href={`/community/analysis/${item.analysisId}`}>
                          View Analysis <ArrowRight className="w-4 h-4 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Discussions Tab */}
        <TabsContent value="discussions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Community Discussions</CardTitle>
                  <CardDescription>Counter-intelligence education and threat alerts</CardDescription>
                </div>
                <Button asChild data-testid="button-visit-portal">
                  <Link href="/community/portal">
                    Visit Discussion Portal <ArrowRight className="w-4 h-4 ml-1" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {recentDiscussions.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                  <p className="text-muted-foreground mb-2">No discussions yet</p>
                  <p className="text-sm text-muted-foreground mb-4">Start a conversation in the discussion portal</p>
                  <Button asChild variant="outline" data-testid="button-start-discussion">
                    <Link href="/community/portal">
                      Visit Portal <ArrowRight className="w-4 h-4 ml-1" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentDiscussions.slice(0, 5).map((post: any) => (
                    <div key={post.id} className="flex items-start gap-3 p-3 rounded-lg hover-elevate">
                      <MessageSquare className="w-5 h-5 text-muted-foreground mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{post.title}</h4>
                        <p className="text-sm text-muted-foreground line-clamp-1">{post.excerpt || post.content}</p>
                      </div>
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/community/post/${post.slug}`}>
                          View
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
