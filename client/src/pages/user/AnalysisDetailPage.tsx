import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useLocation, Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  FileVideo,
  Download,
  Share2,
  Car,
  AlertTriangle,
  TrendingUp,
  Calendar,
  MapPin,
  Cloud,
  Video,
  Tag,
  Clock,
  Eye,
  Grid3x3,
  FileText,
  Shield,
  Copy,
  ExternalLink,
  Sparkles,
  UserCheck,
  MessageSquare,
  CheckCircle2,
  Lock,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Edit,
  AlertCircle,
  Info,
  Check,
} from "lucide-react";
import type { AnalysisWithVehicles, VehicleWithPlates, UserPreferences } from "@shared/schema";
import type { ProcessingMetrics } from "@shared/types";
import { format } from "date-fns";
import { VehicleFrequencyTimeline } from "@/components/VehicleFrequencyTimeline";
import { VehicleGrid } from "@/components/VehicleGrid";
import { ResizableVideoPlayer } from "@/components/ResizableVideoPlayer";
import { StatisticsPanel } from "@/components/StatisticsPanel";
import { ThreatAnalysis } from "@/components/ThreatAnalysis";
import { LiveAnalysisFeed } from "@/components/LiveAnalysisFeed";
import { AnalysisTimeline } from "@/components/AnalysisTimeline";
import { formatTimestampWithTimezone, formatDuration } from "@/lib/dateUtils";

export default function AnalysisDetailPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("threats");
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [sharePassword, setSharePassword] = useState("");
  const [analystReviewDescription, setAnalystReviewDescription] = useState("");
  const [communityShareDialogOpen, setCommunityShareDialogOpen] = useState(false);
  const [communityShareTitle, setCommunityShareTitle] = useState("");
  const [communityShareDescription, setCommunityShareDescription] = useState("");
  const [createInvestigationDialogOpen, setCreateInvestigationDialogOpen] = useState(false);
  const [investigationName, setInvestigationName] = useState("");
  const [investigationDescription, setInvestigationDescription] = useState("");
  const [investigationPriority, setInvestigationPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [duplicateSearchDialogOpen, setDuplicateSearchDialogOpen] = useState(false);
  const [duplicateSearchResults, setDuplicateSearchResults] = useState<any>(null);
  const [searchingDuplicates, setSearchingDuplicates] = useState(false);

  // Fetch user preferences for timezone
  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  // Fetch analysis with vehicles
  const { data: analysis, isLoading } = useQuery<AnalysisWithVehicles>({
    queryKey: ["/api/video-analyses", id],
    enabled: !!id,
    refetchInterval: (query) => {
      // Poll every 2 seconds if processing, otherwise don't poll
      return query.state.data?.status === "processing" ? 2000 : false;
    },
  });

  // Calculate threat statistics
  const threatStats = useMemo(() => {
    if (!analysis?.vehicles) return { high: 0, medium: 0, low: 0, total: 0 };
    
    const plateMap = new Map<string, number>();
    analysis.vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        plateMap.set(plate.plateNumber, (plateMap.get(plate.plateNumber) || 0) + 1);
      });
    });

    let high = 0, medium = 0, low = 0;
    plateMap.forEach(count => {
      if (count >= 5) high++;
      else if (count >= 3) medium++;
      else low++;
    });

    return { high, medium, low, total: high + medium + low };
  }, [analysis]);

  const handleDownloadPDF = () => {
    if (!id) return;
    window.open(`/api/video-analyses/${id}/report`, '_blank');
  };

  const handleSearchDuplicates = async () => {
    if (!analysis?.fileHash) return;
    
    setSearchingDuplicates(true);
    setDuplicateSearchDialogOpen(true);
    
    try {
      const response = await fetch(`/api/video-analyses/duplicates/${analysis.fileHash}`);
      if (!response.ok) throw new Error("Failed to search for duplicates");
      
      const data = await response.json();
      setDuplicateSearchResults(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to search for duplicate videos",
        variant: "destructive",
      });
      setDuplicateSearchDialogOpen(false);
    } finally {
      setSearchingDuplicates(false);
    }
  };

  const createShareMutation = useMutation({
    mutationFn: async () => {
      if (!id || !sharePassword) throw new Error("Missing required data");
      
      return await apiRequest("/api/user/file-shares", "POST", {
        analysisId: id,
        password: sharePassword,
        expiresInDays: 7,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/file-shares"] });
      toast({
        title: "Share created",
        description: "Secure share link has been generated successfully.",
      });
      setShareDialogOpen(false);
      setSharePassword("");
      setSelectedTab("share");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create secure share.",
        variant: "destructive",
      });
    },
  });

  // Generate AI analysis report mutation
  const generateAIReportMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID not found");
      return await apiRequest(`/api/video-analyses/${id}/regenerate-ai-report`, "POST");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      toast({
        title: "AI Report Generated",
        description: "Comprehensive threat analysis report has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to generate AI analysis report",
        variant: "destructive",
      });
    },
  });

  // Fetch existing shares for this analysis
  const { data: allShares } = useQuery<any[]>({
    queryKey: ["/api/user/file-shares"],
  });

  const analysisShares = allShares?.filter(share => share.analysisId === id) || [];

  // Fetch analyst review requests for this analysis
  const { data: myReviewRequests } = useQuery<any[]>({
    queryKey: ["/api/analyst-review-requests/my-requests"],
  });

  const analysisReviewRequests = myReviewRequests?.filter(request => request.analysisId === id) || [];

  // Fetch version history for this analysis
  const { data: versionHistory } = useQuery<any[]>({
    queryKey: ["/api/analyses", id, "versions"],
    enabled: !!id,
  });

  // Sort versions by version number
  const sortedVersions = useMemo(() => {
    if (!versionHistory) return [];
    return [...versionHistory].sort((a, b) => (a.analysisVersion || 1) - (b.analysisVersion || 1));
  }, [versionHistory]);

  // Navigate to the granular sharing page
  const handleNavigateToSharePage = () => {
    setLocation(`/analyses/${id}/share`);
  };

  // Create analyst review request mutation
  const createAnalystReviewMutation = useMutation({
    mutationFn: async () => {
      if (!id || !analystReviewDescription.trim()) throw new Error("Missing required data");
      
      return await apiRequest("/api/analyst-review-requests", "POST", {
        analysisId: id,
        description: analystReviewDescription.trim(),
        status: "pending",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/analyst-review-requests/my-requests"] });
      toast({
        title: "Review Request Created",
        description: "A threat analyst will review your analysis and respond soon.",
      });
      setAnalystReviewDescription("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create analyst review request",
        variant: "destructive",
      });
    },
  });

  // Finalize analysis mutation
  const finalizeAnalysisMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/analyses/${id}/finalize`, "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      
      // Switch to the Share tab automatically
      setSelectedTab("share");
      
      toast({
        title: "Analysis Finalized",
        description: "Your analysis is now finalized! Check the Share tab below to share with the community or create secure share links.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to finalize analysis",
        variant: "destructive",
      });
    },
  });

  // Share to community mutation
  const shareToCommunityMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/community/share/${id}`, "POST", {
        title: communityShareTitle.trim() || undefined,
        description: communityShareDescription.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/analyses"] });
      toast({
        title: "Shared to Community",
        description: "Your analysis is now visible to the community.",
      });
      setCommunityShareDialogOpen(false);
      setCommunityShareTitle("");
      setCommunityShareDescription("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to share to community",
        variant: "destructive",
      });
    },
  });

  // Unshare from community mutation
  const unshareFromCommunityMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/community/share/${id}`, "DELETE", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/analyses"] });
      toast({
        title: "Removed from Community",
        description: "Your analysis is no longer visible to the community.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove from community",
        variant: "destructive",
      });
    },
  });

  // Create investigation mutation
  const createInvestigationMutation = useMutation({
    mutationFn: async () => {
      if (!investigationName.trim()) throw new Error("Investigation name is required");
      
      return await apiRequest("/api/investigations", "POST", {
        name: investigationName.trim(),
        description: investigationDescription.trim() || undefined,
        priority: investigationPriority,
        status: "open",
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
      toast({
        title: "Investigation Created",
        description: "Your investigation has been created successfully.",
      });
      setCreateInvestigationDialogOpen(false);
      setInvestigationName("");
      setInvestigationDescription("");
      setInvestigationPriority("medium");
      // Navigate to the investigation detail page
      setLocation(`/user/investigations/${data.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create investigation",
        variant: "destructive",
      });
    },
  });

  // Version comparison state
  const [compareDialogOpen, setCompareDialogOpen] = useState(false);
  const [compareVersionId, setCompareVersionId] = useState<string | null>(null);

  // Fetch comparison data when a version is selected
  const { data: comparisonData, isLoading: isLoadingComparison } = useQuery<any>({
    queryKey: ["/api/analyses/compare", id, compareVersionId],
    queryFn: async () => {
      if (!id || !compareVersionId) return null;
      
      // Determine which is older/newer based on analysis version
      const currentAnalysis = analysis;
      const compareAnalysis = sortedVersions.find(v => v.id === compareVersionId);
      
      const olderVersionId = (currentAnalysis?.analysisVersion || 1) < (compareAnalysis?.analysisVersion || 1) ? id : compareVersionId;
      const newerVersionId = (currentAnalysis?.analysisVersion || 1) >= (compareAnalysis?.analysisVersion || 1) ? id : compareVersionId;
      
      const response: any = await apiRequest("/api/analyses/compare", "POST", {
        olderVersionId,
        newerVersionId,
      });
      
      return {
        ...response,
        currentVersion: currentAnalysis,
        compareVersion: compareAnalysis,
        addedVehicles: response.addedVehicles || [],
        removedVehicles: response.removedVehicles || [],
        modifiedVehicles: response.modifiedVehicles || [],
      };
    },
    enabled: !!id && !!compareVersionId && compareDialogOpen && !!analysis && sortedVersions.length > 0,
  });

  // Re-run analysis mutation
  const [rerunDialogOpen, setRerunDialogOpen] = useState(false);
  const rerunAnalysisMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/analyses/${id}/reanalyze`, "POST", {});
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analyses", id, "versions"] });
      toast({
        title: "Re-Analysis Started",
        description: "Creating a new version of this analysis with improved AI models. This may take several minutes.",
      });
      setRerunDialogOpen(false);
      // Navigate to the new analysis
      if (data?.id) {
        setLocation(`/analyses/${data.id}`);
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start re-analysis",
        variant: "destructive",
      });
    },
  });

  // Delete analysis mutation
  const deleteAnalysisMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      return await apiRequest(`/api/video-analyses/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      toast({
        title: "Success",
        description: "Analysis deleted successfully",
      });
      setDeleteDialogOpen(false);
      setLocation("/analyses");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete analysis",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading analysis...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Analysis Not Found</CardTitle>
            <CardDescription>The requested analysis could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/analyses")} className="w-full">
              Back to Intelligence Analysis
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="space-y-4">
          {/* Title and Metadata */}
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <FileVideo className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-bold mb-2" data-testid="text-analysis-title">
                {analysis.filename}
              </h1>
              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant={analysis.status === "completed" ? "default" : "secondary"} className="text-sm">
                  {analysis.status}
                </Badge>
                {analysis.isDraft && !analysis.isFinalized && (
                  <Badge variant="outline" className="gap-1 text-sm">
                    <Lock className="w-3 h-3" />
                    Draft
                  </Badge>
                )}
                {analysis.isFinalized && (
                  <Badge variant="default" className="gap-1 bg-green-600 hover:bg-green-700 text-sm">
                    <CheckCircle2 className="w-3 h-3" />
                    Finalized
                  </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                  {format(new Date(analysis.uploadedAt), "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>
            </div>
          </div>

          {/* Error Message for Failed Analysis */}
          {analysis.status === "failed" && analysis.errorMessage && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4" />
              <AlertTitle>Analysis Failed</AlertTitle>
              <AlertDescription data-testid="text-error-message">
                {analysis.errorMessage}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between border-t pt-4">
              {/* Primary Action Buttons */}
              <div className="flex gap-2 flex-wrap">
                {analysis.status === "completed" && !analysis.isFinalized && (
                  <Button
                    onClick={() => finalizeAnalysisMutation.mutate()}
                    disabled={finalizeAnalysisMutation.isPending}
                    className="gap-2"
                    data-testid="button-finalize"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {finalizeAnalysisMutation.isPending ? "Finalizing..." : "Finalize Analysis"}
                  </Button>
                )}
                {analysis.isFinalized && (
                  <Button
                    disabled
                    className="gap-2 bg-muted hover:bg-muted dark:bg-muted dark:hover:bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                    data-testid="button-finalized-status"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Analysis Finalized
                  </Button>
                )}
                {analysis.isFinalized && !analysis.sharedToCommunity && (
                  <Button
                    onClick={handleNavigateToSharePage}
                    variant="default"
                    className="gap-2"
                    data-testid="button-share-community"
                  >
                    <Sparkles className="w-4 h-4" />
                    Share to Community
                  </Button>
                )}
                {analysis.isFinalized && analysis.sharedToCommunity && (
                  <Button
                    onClick={handleNavigateToSharePage}
                    variant="outline"
                    className="gap-2"
                    data-testid="button-edit-community-share"
                  >
                    <Sparkles className="w-4 h-4" />
                    Edit Community Share
                  </Button>
                )}
                {analysis.sharedToCommunity && (
                  <Button
                    onClick={() => unshareFromCommunityMutation.mutate()}
                    disabled={unshareFromCommunityMutation.isPending}
                    variant="outline"
                    className="gap-2"
                    data-testid="button-unshare-community"
                  >
                    <Eye className="w-4 h-4" />
                    {unshareFromCommunityMutation.isPending ? "Removing..." : "Remove from Community"}
                  </Button>
                )}
              </div>
              
              {/* Secondary Action Buttons */}
              <div className="flex gap-2 flex-wrap">
                {analysis.status === "completed" && (
                  <Button
                    onClick={() => setRerunDialogOpen(true)}
                    disabled={rerunAnalysisMutation.isPending}
                    variant="outline"
                    className="gap-2"
                    data-testid="button-rerun"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {rerunAnalysisMutation.isPending ? "Re-Running..." : "Re-Run Analysis"}
                  </Button>
                )}
                {analysis.status === "completed" && (
                  <Button
                    onClick={() => setCreateInvestigationDialogOpen(true)}
                    variant="outline"
                    className="gap-2"
                    data-testid="button-create-investigation"
                  >
                    <Search className="w-4 h-4" />
                    Create Investigation
                  </Button>
                )}
                <Button onClick={() => setLocation("/analyses")} variant="outline" data-testid="button-back">
                  Back to Intelligence Analysis
                </Button>
                <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="gap-2" data-testid="button-delete">
                      <Trash2 className="w-4 h-4" />
                      Delete Analysis
                    </Button>
                  </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Analysis</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete "{analysis.filename}"? This action cannot be undone and will permanently delete the analysis and all associated data.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteAnalysisMutation.mutate()}
                      disabled={deleteAnalysisMutation.isPending}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      data-testid="button-confirm-delete"
                    >
                      {deleteAnalysisMutation.isPending ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>

        {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Vehicles Detected</p>
                    <p className="text-2xl font-bold">
                      {analysis.status === "completed" ? (analysis.vehicles?.length || 0) : "-"}
                    </p>
                  </div>
                  <Car className="w-8 h-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Threat Vehicles</p>
                    <p className="text-2xl font-bold">
                      {analysis.status === "completed" ? (threatStats.high + threatStats.medium) : "-"}
                    </p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-destructive" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="text-2xl font-bold">
                      {analysis.status === "completed" ? `${Math.round(analysis.duration || 0)}s` : "-"}
                    </p>
                  </div>
                  <Clock className="w-8 h-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Frames Analyzed</p>
                    <p className="text-2xl font-bold">
                      {analysis.status === "completed" ? (analysis.frameCount || 0) : "-"}
                    </p>
                  </div>
                  <Video className="w-8 h-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </div>

        {/* Route Context Information */}
        {(analysis.routeStartLocation || analysis.routeEndLocation || analysis.routeStartTime || 
          analysis.routeDuration || analysis.vehicleOccupants || analysis.finalDestination || 
          analysis.userThreatConfidence) && (
          <Card data-testid="card-route-context">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-primary" />
                Route Context Information
              </CardTitle>
              <CardDescription>
                User-provided context about the surveillance route
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {analysis.routeStartLocation && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Route Start Location
                    </Label>
                    <p className="font-medium" data-testid="text-route-start">{analysis.routeStartLocation}</p>
                  </div>
                )}
                {analysis.routeEndLocation && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Route End Location
                    </Label>
                    <p className="font-medium" data-testid="text-route-end">{analysis.routeEndLocation}</p>
                  </div>
                )}
                {analysis.routeStartTime && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Route Start Time
                    </Label>
                    <p className="font-medium" data-testid="text-route-time">
                      {format(new Date(analysis.routeStartTime), "MMM d, yyyy 'at' h:mm a")}
                    </p>
                  </div>
                )}
                {analysis.routeDuration && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Route Duration
                    </Label>
                    <p className="font-medium" data-testid="text-route-duration">{analysis.routeDuration}</p>
                  </div>
                )}
                {analysis.vehicleOccupants && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <Car className="w-4 h-4" />
                      Vehicle Occupants
                    </Label>
                    <p className="font-medium" data-testid="text-occupants">{analysis.vehicleOccupants}</p>
                  </div>
                )}
                {analysis.finalDestination && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Final Destination
                    </Label>
                    <p className="font-medium" data-testid="text-destination">{analysis.finalDestination}</p>
                  </div>
                )}
                {analysis.userThreatConfidence && (
                  <div className="space-y-1">
                    <Label className="text-muted-foreground flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" />
                      User Threat Assessment
                    </Label>
                    <Badge 
                      variant={
                        analysis.userThreatConfidence === "very_high" || analysis.userThreatConfidence === "high" 
                          ? "destructive" 
                          : analysis.userThreatConfidence === "moderate" 
                            ? "default" 
                            : "outline"
                      }
                      data-testid="badge-threat-confidence"
                    >
                      {analysis.userThreatConfidence.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Live Analysis Feed - Show while processing */}
        {analysis.status === "processing" && (
          <LiveAnalysisFeed analysisId={analysis.id} />
        )}

        {/* Version History */}
        {sortedVersions && sortedVersions.length > 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-primary" />
                Version History
              </CardTitle>
              <CardDescription>
                This analysis has {sortedVersions.length} versions. Compare versions to see improvements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {sortedVersions.map((version) => (
                  <div
                    key={version.id}
                    className={`flex items-center justify-between p-4 rounded-lg border ${
                      version.id === id
                        ? "border-primary bg-primary/5"
                        : "border-border hover-elevate cursor-pointer"
                    }`}
                    onClick={() => {
                      if (version.id !== id) {
                        setLocation(`/analyses/${version.id}`);
                      }
                    }}
                    data-testid={`version-${version.analysisVersion}`}
                  >
                    <div className="flex items-center gap-4">
                      <Badge variant={version.id === id ? "default" : "outline"}>
                        Version {version.analysisVersion || 1}
                      </Badge>
                      <div>
                        <p className="font-medium">{version.filename}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(version.uploadedAt), "MMM d, yyyy 'at' h:mm a")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <Badge variant={version.status === "completed" ? "default" : "secondary"}>
                          {version.status}
                        </Badge>
                        {version.status === "completed" && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {version.vehicleCount || 0} vehicles detected
                          </p>
                        )}
                      </div>
                      {version.id === id ? (
                        <Badge variant="default" className="ml-2">
                          Current
                        </Badge>
                      ) : version.status === "completed" && analysis?.status === "completed" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCompareVersionId(version.id);
                            setCompareDialogOpen(true);
                          }}
                          data-testid={`button-compare-${version.analysisVersion}`}
                        >
                          Compare
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Content Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-8">
            <TabsTrigger value="threats" data-testid="tab-threats">
              <Shield className="w-4 h-4 mr-2" />
              Threats
            </TabsTrigger>
            <TabsTrigger value="ai-analysis" data-testid="tab-ai-analysis">
              <Sparkles className="w-4 h-4 mr-2" />
              Threat Analysis
            </TabsTrigger>
            <TabsTrigger value="analytics" data-testid="tab-analytics">
              <TrendingUp className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="vehicles" data-testid="tab-vehicles">
              <Grid3x3 className="w-4 h-4 mr-2" />
              Vehicles
            </TabsTrigger>
            <TabsTrigger value="report" data-testid="tab-report">
              <FileText className="w-4 h-4 mr-2" />
              Report
            </TabsTrigger>
            <TabsTrigger value="share" data-testid="tab-share">
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </TabsTrigger>
            <TabsTrigger value="analyst-review" data-testid="tab-analyst-review">
              <UserCheck className="w-4 h-4 mr-2" />
              Analyst Review
            </TabsTrigger>
            <TabsTrigger value="timeline" data-testid="tab-timeline">
              <Clock className="w-4 h-4 mr-2" />
              Timeline
            </TabsTrigger>
          </TabsList>

          {/* Threats Tab */}
          <TabsContent value="threats" className="space-y-6">
            {/* Video Player for Context */}
            {analysis.videoUrl && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Video className="w-5 h-5 text-primary" />
                    Video Playback
                  </CardTitle>
                  <CardDescription>
                    Watch the original uploaded video with full playback controls
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResizableVideoPlayer 
                    analysisId={analysis.id} 
                    filename={analysis.filename} 
                  />
                </CardContent>
              </Card>
            )}

            {/* Vehicle-based Threat Analysis */}
            {analysis.status === "completed" ? (
              analysis.vehicles && analysis.vehicles.length > 0 ? (
                <ThreatAnalysis vehicles={analysis.vehicles} duration={analysis.duration || 0} />
              ) : (
                <Card>
                  <CardContent className="py-16 text-center">
                    <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No potential threats detected in this analysis</p>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Analysis {analysis.status === "processing" ? "In Progress" : "Not Complete"}</p>
                  <p className="text-muted-foreground">
                    {analysis.status === "processing" 
                      ? `Processing video... ${analysis.progress}% complete`
                      : "This analysis did not complete successfully. Please upload a new video."}
                  </p>
                  {analysis.status === "processing" && analysis.progress > 0 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Estimated time remaining: ~{Math.ceil((100 - analysis.progress) * 0.06)} minutes
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Threat Analysis Tab (AI-Generated) */}
          <TabsContent value="ai-analysis" className="space-y-6">
            {analysis.aiAnalysisReport ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary" />
                    Threat Analysis
                  </CardTitle>
                  <CardDescription>
                    Comprehensive AI-powered threat assessment with confidence scoring and specific frame references
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <div className="whitespace-pre-wrap font-mono text-sm bg-muted/30 p-4 rounded-lg border">
                      {analysis.aiAnalysisReport}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                    Threat Analysis Not Available
                  </CardTitle>
                  <CardDescription>
                    Generate a comprehensive AI-powered threat assessment for this analysis
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.status === "processing" ? (
                    <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
                      <p className="text-sm text-amber-700 dark:text-amber-400">
                        Analysis in progress ({analysis.progress}% complete). AI report will be automatically generated when processing completes.
                      </p>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Click the button below to generate a detailed AI threat assessment including executive summary, 
                        threat classifications, temporal patterns, and actionable recommendations.
                      </p>
                      <Button
                        onClick={() => generateAIReportMutation.mutate()}
                        disabled={generateAIReportMutation.isPending || analysis.status !== "completed"}
                        className="gap-2"
                        data-testid="button-generate-ai-report"
                      >
                        {generateAIReportMutation.isPending ? (
                          <>
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Generating Report...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Generate AI Threat Analysis
                          </>
                        )}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            {/* Statistics and Charts */}
            {analysis.status === "completed" ? (
              analysis.vehicles && analysis.vehicles.length > 0 ? (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-primary" />
                        Detection Statistics
                      </CardTitle>
                      <CardDescription>
                        Comprehensive analysis of vehicle types, colors, and detection patterns
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <StatisticsPanel vehicles={analysis.vehicles} />
                    </CardContent>
                  </Card>

                  {/* Timeline */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Detection Timeline</CardTitle>
                      <CardDescription>Vehicle appearance frequency over time</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <VehicleFrequencyTimeline vehicles={analysis.vehicles} />
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="py-16 text-center">
                    <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No analytics data available - no vehicles detected</p>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Analysis {analysis.status === "processing" ? "In Progress" : "Not Complete"}</p>
                  <p className="text-muted-foreground">
                    {analysis.status === "processing" 
                      ? `Analytics will be available after processing completes (${analysis.progress}% complete)`
                      : "This analysis did not complete successfully. Analytics data is not available."}
                  </p>
                  {analysis.status === "processing" && analysis.progress > 0 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Estimated time remaining: ~{Math.ceil((100 - analysis.progress) * 0.06)} minutes
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Video Metadata */}
            {(analysis.locationName || analysis.recordedAt || analysis.weatherConditions || analysis.cameraSource) && (
              <Card>
                <CardHeader>
                  <CardTitle>Video Metadata</CardTitle>
                  <CardDescription>Contextual information about the recorded footage</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {analysis.locationName && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Location</p>
                        <p className="text-sm text-muted-foreground">{analysis.locationName}</p>
                      </div>
                    </div>
                  )}
                  {analysis.recordedAt && (
                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Recorded</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(analysis.recordedAt), "PPP 'at' p")}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.weatherConditions && (
                    <div className="flex items-start gap-3">
                      <Cloud className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Weather</p>
                        <p className="text-sm text-muted-foreground">{analysis.weatherConditions}</p>
                      </div>
                    </div>
                  )}
                  {analysis.cameraSource && (
                    <div className="flex items-start gap-3">
                      <Video className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div>
                        <p className="text-sm font-medium">Camera Source</p>
                        <p className="text-sm text-muted-foreground">{analysis.cameraSource}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* File Information */}
            <Card>
              <CardHeader>
                <CardTitle>File Information</CardTitle>
                <CardDescription>Technical details and integrity verification</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <FileVideo className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">Filename</p>
                    <p className="text-sm text-muted-foreground break-all" data-testid="text-filename">{analysis.filename}</p>
                  </div>
                </div>
                {analysis.fileSizeBytes && (
                  <div className="flex items-start gap-3">
                    <FileText className="w-4 h-4 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm font-medium">File Size</p>
                      <p className="text-sm text-muted-foreground" data-testid="text-file-size">
                        {(analysis.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB ({analysis.fileSizeBytes.toLocaleString()} bytes)
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Processing Timeline Card */}
            {(analysis.uploadStartedAt || analysis.uploadCompletedAt || analysis.analysisStartedAt) && (
              <Card>
                <CardHeader>
                  <CardTitle>Processing Timeline</CardTitle>
                  <CardDescription>Upload and analysis timing information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.uploadStartedAt && (
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Upload Started</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-upload-started">
                          {formatTimestampWithTimezone(analysis.uploadStartedAt, preferences?.timezone)}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.uploadCompletedAt && (
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Upload Completed</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-upload-completed">
                          {formatTimestampWithTimezone(analysis.uploadCompletedAt, preferences?.timezone)}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.uploadStartedAt && analysis.uploadCompletedAt && (
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Upload Duration</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-upload-duration">
                          {formatDuration(analysis.uploadStartedAt, analysis.uploadCompletedAt)}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.analysisStartedAt && (
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Analysis Started</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-analysis-started">
                          {formatTimestampWithTimezone(analysis.analysisStartedAt, preferences?.timezone)}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.analysisStartedAt && analysis.completedAt && (
                    <div className="flex items-start gap-3">
                      <Clock className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Analysis Duration</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-analysis-duration">
                          {formatDuration(analysis.analysisStartedAt, analysis.completedAt)}
                        </p>
                      </div>
                    </div>
                  )}
                  {analysis.completedAt && (
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-4 h-4 text-muted-foreground mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm font-medium">Analysis Completed</p>
                        <p className="text-sm text-muted-foreground" data-testid="text-analysis-completed">
                          {formatTimestampWithTimezone(analysis.completedAt, preferences?.timezone)}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Enhanced File Hash Card - More Prominent */}
            {analysis.fileHash && (
              <Card className="border-primary/20">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary" />
                    <div className="flex-1">
                      <CardTitle className="text-base">File Integrity Hash</CardTitle>
                      <CardDescription>SHA-256 cryptographic fingerprint for verification and duplicate detection</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Hash Display */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">SHA-256 Hash</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2"
                        onClick={() => {
                          navigator.clipboard.writeText(analysis.fileHash || '');
                          toast({
                            title: "Copied",
                            description: "File hash copied to clipboard",
                          });
                        }}
                        data-testid="button-copy-hash"
                      >
                        <Copy className="w-3 h-3 mr-1" />
                        Copy
                      </Button>
                    </div>
                    <code className="block text-xs font-mono bg-muted p-3 rounded-md border break-all" data-testid="text-file-hash">
                      {analysis.fileHash}
                    </code>
                  </div>

                  {/* Information Section */}
                  <div className="bg-muted/50 p-3 rounded-md space-y-2 border">
                    <div className="flex items-start gap-2">
                      <Info className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">What is this hash?</p>
                        <p>This SHA-256 hash is a unique 64-character cryptographic fingerprint of your video file. Think of it as a digital signature that uniquely identifies this exact file.</p>
                      </div>
                    </div>
                  </div>

                  {/* Usage Information */}
                  <div className="space-y-2">
                    <p className="text-sm font-medium">How is it used?</p>
                    <div className="grid gap-2">
                      <div className="flex items-start gap-2 text-xs">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <p className="text-muted-foreground"><span className="font-medium text-foreground">File Integrity:</span> Verify the file hasn't been corrupted or tampered with</p>
                      </div>
                      <div className="flex items-start gap-2 text-xs">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <p className="text-muted-foreground"><span className="font-medium text-foreground">Duplicate Detection:</span> Automatically identify identical videos across all users</p>
                      </div>
                      <div className="flex items-start gap-2 text-xs">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <p className="text-muted-foreground"><span className="font-medium text-foreground">Privacy-Preserving:</span> Detect duplicates without revealing who uploaded them</p>
                      </div>
                    </div>
                  </div>

                  {/* Search for Duplicates Button */}
                  <div className="pt-2">
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={handleSearchDuplicates}
                      disabled={searchingDuplicates}
                      data-testid="button-search-duplicates"
                    >
                      <Search className="w-4 h-4 mr-2" />
                      {searchingDuplicates ? "Searching..." : "Search for Duplicates"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Vehicles Tab */}
          <TabsContent value="vehicles" className="space-y-4">
            {analysis.status === "completed" ? (
              analysis.vehicles && analysis.vehicles.length > 0 ? (
                <VehicleGrid vehicles={analysis.vehicles} />
              ) : (
                <Card>
                  <CardContent className="py-16 text-center">
                    <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No vehicles detected in this analysis</p>
                  </CardContent>
                </Card>
              )
            ) : (
              <Card>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium mb-2">Analysis {analysis.status === "processing" ? "In Progress" : "Not Complete"}</p>
                  <p className="text-muted-foreground">
                    {analysis.status === "processing" 
                      ? `Vehicle data will be available after processing completes (${analysis.progress}% complete)`
                      : "This analysis did not complete successfully. Vehicle data is not available."}
                  </p>
                  {analysis.status === "processing" && analysis.progress > 0 && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Estimated time remaining: ~{Math.ceil((100 - analysis.progress) * 0.06)} minutes
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Report Tab */}
          <TabsContent value="report" className="space-y-4">
            {/* PDF Report Download */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  PDF Report
                </CardTitle>
                <CardDescription>
                  Generate and download a professional threat analysis report
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-6 border-2 border-dashed rounded-lg text-center space-y-4">
                  <FileText className="w-16 h-16 text-muted-foreground mx-auto" />
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Threat Analysis Report</h3>
                    <p className="text-sm text-muted-foreground">
                      Professional PDF report including threat assessment, vehicle details, and statistics
                    </p>
                  </div>
                  <Button onClick={handleDownloadPDF} size="lg" className="gap-2" data-testid="button-download-pdf">
                    <Download className="w-4 h-4" />
                    Download PDF Report
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Share Tab */}
          <TabsContent value="share" className="space-y-4">
            {/* Community Sharing */}
            {analysis.isFinalized && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    Share with Community
                  </CardTitle>
                  <CardDescription>
                    Share your analysis with the community intelligence network
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {analysis.sharedToCommunity ? (
                    <>
                      <Alert className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
                        <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <AlertTitle className="text-green-900 dark:text-green-100">Shared to Community</AlertTitle>
                        <AlertDescription className="text-green-800 dark:text-green-200">
                          Your analysis is now visible to community members and can be referenced in investigations.
                        </AlertDescription>
                      </Alert>
                      <div className="flex gap-2">
                        <Button 
                          onClick={handleNavigateToSharePage} 
                          variant="outline"
                          className="flex-1 gap-2"
                          data-testid="button-edit-community-share"
                        >
                          <Edit className="w-4 h-4" />
                          Edit Details
                        </Button>
                        <Button 
                          onClick={() => unshareFromCommunityMutation.mutate()}
                          disabled={unshareFromCommunityMutation.isPending}
                          variant="outline"
                          className="flex-1 gap-2"
                          data-testid="button-unshare-community"
                        >
                          <Lock className="w-4 h-4" />
                          {unshareFromCommunityMutation.isPending ? "Removing..." : "Remove from Community"}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">
                        Share your finalized analysis with the community to help others learn from your findings and contribute to collective threat intelligence.
                      </p>
                      <Button 
                        onClick={handleNavigateToSharePage}
                        className="w-full gap-2"
                        data-testid="button-share-to-community"
                      >
                        <Users className="w-4 h-4" />
                        Share to Community
                      </Button>
                    </>
                  )}
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium">Privacy & Permissions</h4>
                    <p className="text-xs text-muted-foreground">
                      Manage your community sharing preferences in{" "}
                      <Link href="/user/community/settings" className="text-primary hover:underline">
                        Community Settings
                      </Link>
                      . You control what data is shared and who can see it.
                    </p>
                    <div className="grid gap-2 text-xs">
                      <div className="flex items-center gap-2 p-2 bg-muted rounded">
                        <Eye className="w-3 h-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Community members can view your analysis</span>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-muted rounded">
                        <Shield className="w-3 h-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Your original video is never shared - only analysis results</span>
                      </div>
                      <div className="flex items-center gap-2 p-2 bg-muted rounded">
                        <Lock className="w-3 h-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Location and metadata sharing controlled by your preferences</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!analysis.isFinalized && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-muted-foreground" />
                    Share with Community
                  </CardTitle>
                  <CardDescription>
                    Finalize your analysis to enable community sharing
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Analysis Not Finalized</AlertTitle>
                    <AlertDescription>
                      You must finalize your analysis before sharing it with the community. Finalization ensures your analysis is complete and ready for community review.
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share2 className="w-5 h-5 text-primary" />
                  Secure Sharing
                </CardTitle>
                <CardDescription>
                  Create password-protected share links for this analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={() => setShareDialogOpen(true)} 
                  className="w-full gap-2"
                  data-testid="button-create-share"
                >
                  <Share2 className="w-4 h-4" />
                  Create New Share Link
                </Button>

                {/* Existing Shares */}
                {analysisShares.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium">Active Shares</h3>
                    {analysisShares.map((share) => (
                      <Card key={share.id}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <Badge variant={share.active ? "default" : "secondary"}>
                              {share.active ? "Active" : "Inactive"}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              Expires: {format(new Date(share.expiresAt), "MMM d, yyyy")}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              value={`${window.location.origin}/share/${share.id}`}
                              readOnly
                              className="text-xs font-mono"
                            />
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => {
                                navigator.clipboard.writeText(`${window.location.origin}/share/${share.id}`);
                                toast({ title: "Copied", description: "Share link copied to clipboard" });
                              }}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Accessed {share.accessCount || 0} time{share.accessCount !== 1 ? "s" : ""}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analyst Review Tab */}
          <TabsContent value="analyst-review" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-primary" />
                  Request Analyst Review
                </CardTitle>
                <CardDescription>
                  Get professional threat analyst review and expert assessment of your analysis
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Request Form */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Describe your concerns or questions</Label>
                    <Textarea
                      id="description"
                      placeholder="Please describe what you'd like the threat analyst to review or any specific concerns you have about this analysis..."
                      value={analystReviewDescription}
                      onChange={(e) => setAnalystReviewDescription(e.target.value)}
                      rows={5}
                      data-testid="textarea-analyst-review-description"
                    />
                    <p className="text-xs text-muted-foreground">
                      A professional threat analyst will review your analysis and provide expert insights
                    </p>
                  </div>
                  <Button 
                    onClick={() => createAnalystReviewMutation.mutate()} 
                    disabled={!analystReviewDescription.trim() || createAnalystReviewMutation.isPending}
                    className="w-full gap-2"
                    data-testid="button-submit-analyst-review"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {createAnalystReviewMutation.isPending ? "Submitting..." : "Submit Review Request"}
                  </Button>
                </div>

                {/* Existing Requests */}
                {analysisReviewRequests.length > 0 && (
                  <div className="space-y-3 pt-4 border-t">
                    <h3 className="text-sm font-medium">Your Review Requests</h3>
                    {analysisReviewRequests.map((request: any) => (
                      <Card key={request.id}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <Badge 
                              variant={
                                request.status === "completed" ? "default" :
                                request.status === "in_progress" ? "secondary" :
                                request.status === "assigned" ? "outline" : 
                                "secondary"
                              }
                            >
                              {request.status.replace('_', ' ').toUpperCase()}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(request.createdAt), "MMM d, yyyy")}
                            </span>
                          </div>
                          <div className="space-y-2">
                            <p className="text-sm"><strong>Your Request:</strong></p>
                            <p className="text-sm text-muted-foreground">{request.description}</p>
                            
                            {request.analystResponse && (
                              <>
                                <p className="text-sm pt-2"><strong>Analyst Response:</strong></p>
                                <p className="text-sm text-muted-foreground">{request.analystResponse}</p>
                              </>
                            )}
                            
                            {request.analystFindings && (
                              <>
                                <p className="text-sm pt-2"><strong>Findings:</strong></p>
                                <p className="text-sm text-muted-foreground">{request.analystFindings}</p>
                              </>
                            )}
                            
                            {request.recommendations && (
                              <>
                                <p className="text-sm pt-2"><strong>Recommendations:</strong></p>
                                <p className="text-sm text-muted-foreground">{request.recommendations}</p>
                              </>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Timeline Tab */}
          <TabsContent value="timeline" className="space-y-4">
            {analysis.status === "completed" && (analysis.processingMetrics as ProcessingMetrics)?.analysisTimeline ? (
              <AnalysisTimeline 
                timeline={(analysis.processingMetrics as ProcessingMetrics).analysisTimeline!}
                totalFrames={analysis.frameCount || undefined}
              />
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    Analysis Timeline
                  </CardTitle>
                  <CardDescription>
                    Frame-by-frame processing history
                  </CardDescription>
                </CardHeader>
                <CardContent className="py-16 text-center">
                  <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    {analysis.status === "completed" 
                      ? "No timeline data available for this analysis"
                      : "Timeline data will be available after analysis completes"
                    }
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* Share Creation Dialog */}
        <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Secure Share</DialogTitle>
              <DialogDescription>
                Generate a password-protected link to share this analysis securely
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter a strong password"
                  value={sharePassword}
                  onChange={(e) => setSharePassword(e.target.value)}
                  data-testid="input-share-password"
                />
                <p className="text-xs text-muted-foreground">
                  Recipients will need this password to access the shared analysis
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShareDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => createShareMutation.mutate()}
                disabled={!sharePassword || createShareMutation.isPending}
                data-testid="button-confirm-share"
              >
                {createShareMutation.isPending ? "Creating..." : "Create Share"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Community Share Dialog */}
        <Dialog open={communityShareDialogOpen} onOpenChange={setCommunityShareDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Share to Community
              </DialogTitle>
              <DialogDescription>
                Share your analysis with the community to help others learn and contribute
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="community-title">Title (Optional)</Label>
                <Input
                  id="community-title"
                  type="text"
                  placeholder="Give your analysis a memorable title..."
                  value={communityShareTitle}
                  onChange={(e) => setCommunityShareTitle(e.target.value)}
                  maxLength={200}
                  data-testid="input-community-title"
                />
                <p className="text-xs text-muted-foreground">
                  {communityShareTitle.length}/200 characters
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="community-description">Description (Optional)</Label>
                <Textarea
                  id="community-description"
                  placeholder="Describe what makes this analysis interesting..."
                  value={communityShareDescription}
                  onChange={(e) => setCommunityShareDescription(e.target.value)}
                  maxLength={2000}
                  rows={4}
                  data-testid="input-community-description"
                />
                <p className="text-xs text-muted-foreground">
                  {communityShareDescription.length}/2000 characters
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setCommunityShareDialogOpen(false)}
                disabled={shareToCommunityMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => shareToCommunityMutation.mutate()}
                disabled={shareToCommunityMutation.isPending}
                data-testid="button-confirm-community-share"
              >
                {shareToCommunityMutation.isPending ? "Saving..." : (analysis?.sharedToCommunity ? "Update Share" : "Share to Community")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Re-Run Analysis Confirmation Dialog */}
        <Dialog open={rerunDialogOpen} onOpenChange={setRerunDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5 text-primary" />
                Re-Run Analysis
              </DialogTitle>
              <DialogDescription>
                Create a new version of this analysis with improved AI models
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="rounded-lg border border-border bg-muted/50 p-4">
                <h4 className="font-medium mb-2">What happens when you re-run?</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <RefreshCw className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>A new analysis version will be created with the latest AI models</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <FileVideo className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>The original video will be re-analyzed from scratch</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Processing may take several minutes depending on video length</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Grid3x3 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>You can compare the new version with this one to see improvements</span>
                  </li>
                </ul>
              </div>
              <p className="text-sm text-muted-foreground">
                The current analysis will remain unchanged. You'll be redirected to the new analysis when it starts processing.
              </p>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setRerunDialogOpen(false)}
                disabled={rerunAnalysisMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={() => rerunAnalysisMutation.mutate()}
                disabled={rerunAnalysisMutation.isPending}
                data-testid="button-confirm-rerun"
              >
                {rerunAnalysisMutation.isPending ? "Starting..." : "Re-Run Analysis"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Version Comparison Dialog */}
        <Dialog open={compareDialogOpen} onOpenChange={setCompareDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Grid3x3 className="w-5 h-5 text-primary" />
                Version Comparison
              </DialogTitle>
              <DialogDescription>
                Compare detection results between different analysis versions
              </DialogDescription>
            </DialogHeader>
            {comparisonData ? (
              <div className="space-y-6 py-4">
                {/* Version Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg border border-border bg-muted/50 p-4">
                    <h4 className="font-medium mb-2">Current Version (v{analysis?.analysisVersion || 1})</h4>
                    <div className="space-y-1 text-sm">
                      <p className="text-muted-foreground">
                        {format(new Date(analysis?.uploadedAt || Date.now()), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                      <p className="font-medium">
                        {comparisonData.currentVersion?.vehicleCount || 0} vehicles detected
                      </p>
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/50 p-4">
                    <h4 className="font-medium mb-2">Comparing to Version (v{comparisonData.compareVersion?.analysisVersion || 1})</h4>
                    <div className="space-y-1 text-sm">
                      <p className="text-muted-foreground">
                        {format(new Date(comparisonData.compareVersion?.uploadedAt || Date.now()), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                      <p className="font-medium">
                        {comparisonData.compareVersion?.vehicleCount || 0} vehicles detected
                      </p>
                    </div>
                  </div>
                </div>

                {/* Key Changes */}
                <div className="rounded-lg border border-border p-4">
                  <h4 className="font-medium mb-4">Detection Changes</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {Math.max(0, (comparisonData.currentVersion?.vehicleCount || 0) - (comparisonData.compareVersion?.vehicleCount || 0))}
                      </p>
                      <p className="text-sm text-muted-foreground">Net Vehicles Changed</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {comparisonData.changedThreatLevels || 0}
                      </p>
                      <p className="text-sm text-muted-foreground">Threat Level Changes</p>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="rounded-lg border border-border bg-muted/50 p-4">
                  <h4 className="font-medium mb-2">Comparison Summary</h4>
                  <div className="space-y-2 text-sm">
                    <p>
                      The newer version detected{" "}
                      <span className="font-medium">
                        {comparisonData.currentVersion?.vehicleCount || 0}
                      </span>{" "}
                      vehicles compared to{" "}
                      <span className="font-medium">
                        {comparisonData.compareVersion?.vehicleCount || 0}
                      </span>{" "}
                      in the older version.
                    </p>
                    {comparisonData.changedThreatLevels > 0 && (
                      <p className="text-muted-foreground">
                        {comparisonData.changedThreatLevels} threat level{comparisonData.changedThreatLevels !== 1 ? "s" : ""} changed between versions.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-12">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setCompareDialogOpen(false)}>
                Close
              </Button>
              {compareVersionId && (
                <Button
                  onClick={() => {
                    setCompareDialogOpen(false);
                    setLocation(`/analyses/${compareVersionId}`);
                  }}
                  data-testid="button-view-compared-version"
                >
                  View Version {comparisonData?.compareVersion?.analysisVersion || ""}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Investigation Dialog */}
        <Dialog open={createInvestigationDialogOpen} onOpenChange={setCreateInvestigationDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Search className="w-5 h-5 text-primary" />
                Create New Investigation
              </DialogTitle>
              <DialogDescription>
                Start a new investigation to track threats across multiple analyses
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="investigation-name">Investigation Name *</Label>
                <Input
                  id="investigation-name"
                  placeholder="e.g., Suspicious Vehicle Pattern - Route 23"
                  value={investigationName}
                  onChange={(e) => setInvestigationName(e.target.value)}
                  data-testid="input-investigation-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="investigation-description">Description</Label>
                <Textarea
                  id="investigation-description"
                  placeholder="Describe the purpose and scope of this investigation..."
                  value={investigationDescription}
                  onChange={(e) => setInvestigationDescription(e.target.value)}
                  rows={4}
                  data-testid="textarea-investigation-description"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="investigation-priority">Priority</Label>
                <Select
                  value={investigationPriority}
                  onValueChange={(value: any) => setInvestigationPriority(value)}
                >
                  <SelectTrigger id="investigation-priority" data-testid="select-investigation-priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-lg border border-border bg-muted/50 p-4">
                <h4 className="font-medium mb-2 text-sm">Next Steps</h4>
                <p className="text-sm text-muted-foreground">
                  After creating the investigation, you can add this analysis as evidence and begin correlating threats across your video data.
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => {
                  setCreateInvestigationDialogOpen(false);
                  setInvestigationName("");
                  setInvestigationDescription("");
                  setInvestigationPriority("medium");
                }}
                disabled={createInvestigationMutation.isPending}
                data-testid="button-cancel-investigation"
              >
                Cancel
              </Button>
              <Button
                onClick={() => createInvestigationMutation.mutate()}
                disabled={createInvestigationMutation.isPending || !investigationName.trim()}
                data-testid="button-confirm-create-investigation"
              >
                {createInvestigationMutation.isPending ? "Creating..." : "Create Investigation"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Duplicate Search Dialog */}
        <Dialog open={duplicateSearchDialogOpen} onOpenChange={setDuplicateSearchDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Duplicate Video Search Results
              </DialogTitle>
              <DialogDescription>
                Videos with identical file hash (SHA-256): {analysis.fileHash?.substring(0, 16)}...
              </DialogDescription>
            </DialogHeader>
            
            {searchingDuplicates ? (
              <div className="py-12 text-center">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Searching for duplicate videos...</p>
              </div>
            ) : duplicateSearchResults ? (
              <div className="space-y-4 py-4 max-h-[500px] overflow-y-auto">
                {/* Summary */}
                <Alert className="border-primary/20">
                  <Info className="h-4 w-4" />
                  <AlertTitle>Search Summary</AlertTitle>
                  <AlertDescription>
                    {duplicateSearchResults.message}
                  </AlertDescription>
                </Alert>

                {/* Your Videos */}
                {duplicateSearchResults.ownVideos && duplicateSearchResults.ownVideos.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">Your Uploads ({duplicateSearchResults.ownVideos.length})</h3>
                    </div>
                    <div className="space-y-2">
                      {duplicateSearchResults.ownVideos.map((video: any) => (
                        <Card 
                          key={video.id} 
                          className={`hover-elevate cursor-pointer ${video.id === id ? 'border-primary/50 bg-primary/5' : ''}`}
                          onClick={() => {
                            if (video.id !== id) {
                              setLocation(`/user/analyses/${video.id}`);
                              setDuplicateSearchDialogOpen(false);
                            }
                          }}
                          data-testid={`duplicate-video-${video.id}`}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <FileVideo className="w-5 h-5 text-muted-foreground mt-0.5" />
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-sm break-all">{video.filename}</p>
                                  {video.id === id && (
                                    <Badge variant="default" className="text-xs">Current</Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {format(new Date(video.uploadedAt), "MMM d, yyyy")}
                                  </span>
                                  {video.fileSizeBytes && (
                                    <span className="flex items-center gap-1">
                                      <FileText className="w-3 h-3" />
                                      {(video.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB
                                    </span>
                                  )}
                                  <Badge 
                                    variant={video.status === "completed" ? "default" : "secondary"}
                                    className="text-xs"
                                  >
                                    {video.status}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Other Users' Videos */}
                {duplicateSearchResults.otherVideosCount > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold">Other Users</h3>
                    <Card className="border-muted">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <Users className="w-5 h-5 text-muted-foreground mt-0.5" />
                          <div className="flex-1 space-y-1">
                            <p className="font-medium text-sm">
                              {duplicateSearchResults.otherVideosCount} identical {duplicateSearchResults.otherVideosCount === 1 ? 'video' : 'videos'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              This exact file has been uploaded by {duplicateSearchResults.otherVideosCount} other {duplicateSearchResults.otherVideosCount === 1 ? 'user' : 'users'}. User identities are kept private for security.
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* No Duplicates Found */}
                {duplicateSearchResults.totalMatches === 1 && (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="font-medium">Unique Video</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      This is the only instance of this video file
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => {
                  setDuplicateSearchDialogOpen(false);
                  setDuplicateSearchResults(null);
                }}
                data-testid="button-close-duplicate-search"
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
