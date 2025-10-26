import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, TrendingUp, Star, Eye, ArrowUpRight, Search, Filter } from "lucide-react";
import { Link } from "wouter";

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

export default function CommunityPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [showFeatured, setShowFeatured] = useState(false);

  // Fetch community analyses
  const { data: communityAnalyses = [], isLoading } = useQuery<CommunityAnalysis[]>({
    queryKey: ["/api/community/analyses", { search: searchTerm, sort: sortBy, featured: showFeatured }],
  });

  const filteredAnalyses = communityAnalyses.filter(item => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      item.analysis.communityShareTitle?.toLowerCase().includes(searchLower) ||
      item.analysis.filename.toLowerCase().includes(searchLower) ||
      item.analysis.communityShareDescription?.toLowerCase().includes(searchLower) ||
      `${item.sharedByUser.firstName} ${item.sharedByUser.lastName}`.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card/30">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground" data-testid="page-title">
                Community Intelligence
              </h1>
              <p className="text-sm text-muted-foreground">
                Browse and reference analyses shared by the community
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search analyses, titles, descriptions, or users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
              data-testid="input-search"
            />
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full sm:w-48" data-testid="select-sort">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most Recent</SelectItem>
              <SelectItem value="popular">Most Popular</SelectItem>
              <SelectItem value="referenced">Most Referenced</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant={showFeatured ? "default" : "outline"}
            onClick={() => setShowFeatured(!showFeatured)}
            className="w-full sm:w-auto"
            data-testid="button-filter-featured"
          >
            <Star className={`h-4 w-4 mr-2 ${showFeatured ? 'fill-current' : ''}`} />
            Featured
          </Button>
        </div>

        {/* Analysis Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-muted rounded w-3/4 mb-2" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="h-3 bg-muted rounded" />
                    <div className="h-3 bg-muted rounded w-5/6" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredAnalyses.length === 0 ? (
          <div className="text-center py-12">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mx-auto mb-4">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No Community Analyses Found</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              {searchTerm
                ? "No analyses match your search criteria. Try adjusting your filters."
                : "Be the first to share an analysis with the community!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAnalyses.map((item) => (
              <Card key={item.id} className="hover-elevate active-elevate-2 transition-all">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate" data-testid={`title-${item.analysis.id}`}>
                        {item.analysis.communityShareTitle || item.analysis.filename}
                      </CardTitle>
                      <CardDescription className="text-xs mt-1">
                        Shared by {item.sharedByUser.firstName} {item.sharedByUser.lastName}
                      </CardDescription>
                    </div>
                    {item.isFeatured && (
                      <Badge variant="default" className="shrink-0">
                        <Star className="h-3 w-3 mr-1 fill-current" />
                        Featured
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {item.analysis.communityShareDescription || "No description provided"}
                  </p>
                  
                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      <span>{item.viewCount} views</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ArrowUpRight className="h-3 w-3" />
                      <span>{item.referenceCount} refs</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      <span>{item.upvotes - item.downvotes}</span>
                    </div>
                  </div>

                  {/* Vehicle Count */}
                  <div className="mt-3 pt-3 border-t">
                    <div className="text-xs text-muted-foreground">
                      {item.analysis.vehicles?.length || 0} vehicles detected
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="gap-2">
                  <Link href={`/community/analysis/${item.analysis.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full" data-testid={`button-view-${item.analysis.id}`}>
                      View Details
                    </Button>
                  </Link>
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1"
                    data-testid={`button-reference-${item.analysis.id}`}
                  >
                    Reference
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}

        {/* Tips Card */}
        <Card className="mt-8 bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Star className="h-4 w-4" />
              Community Tips
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• Reference community analyses to enhance your own threat detection patterns</p>
            <p>• Upvote helpful analyses to support the community</p>
            <p>• Share your finalized analyses to help others identify threats</p>
            <p>• Featured analyses are highlighted by admins for exceptional quality</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
