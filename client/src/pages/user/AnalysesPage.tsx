import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AnalysisWithVehicles, UserPreferences } from "@shared/schema";
import { 
  FileVideo, 
  Search, 
  Clock, 
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  Calendar,
  Upload,
  MoreVertical,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AnalysesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();

  const { data: analyses, isLoading } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/video-analyses/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      toast({
        title: "Success",
        description: "Analysis deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete analysis",
        variant: "destructive",
      });
    },
  });

  // Apply filtering and sorting
  const processedAnalyses = useMemo(() => {
    let filtered = analyses?.filter((analysis) => {
      const matchesSearch = analysis.filename.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || analysis.status === statusFilter;
      return matchesSearch && matchesStatus;
    }) || [];

    // Apply sorting
    const sortBy = preferences?.analysisSortBy || 'date_desc';
    filtered = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date_desc':
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
        case 'date_asc':
          return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        case 'name_asc':
          return a.filename.localeCompare(b.filename);
        case 'name_desc':
          return b.filename.localeCompare(a.filename);
        default:
          return 0;
      }
    });

    return filtered;
  }, [analyses, searchQuery, statusFilter, preferences]);

  const stats = {
    total: analyses?.length || 0,
    completed: analyses?.filter(a => a.status === "completed").length || 0,
    processing: analyses?.filter(a => a.status === "processing").length || 0,
    failed: analyses?.filter(a => a.status === "failed").length || 0,
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case "processing":
        return <Clock className="w-4 h-4 text-blue-600 animate-spin" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <FileVideo className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600";
      case "processing":
        return "text-blue-600";
      case "failed":
        return "text-destructive";
      default:
        return "";
    }
  };

  // Calculate estimated time to complete based on progress
  const getEstimatedTime = (progress: number): string => {
    if (progress <= 0) return "Calculating...";
    if (progress >= 95) return "Almost done...";
    
    // Average processing time is about 2-3 minutes (150 seconds)
    // Estimate based on current progress
    const averageTotalSeconds = 150;
    const remainingPercent = 100 - progress;
    const estimatedRemainingSeconds = (remainingPercent / progress) * (averageTotalSeconds * (progress / 100));
    
    if (estimatedRemainingSeconds < 60) {
      return `~${Math.round(estimatedRemainingSeconds)}s remaining`;
    } else {
      const minutes = Math.round(estimatedRemainingSeconds / 60);
      return `~${minutes} ${minutes === 1 ? 'minute' : 'minutes'} remaining`;
    }
  };

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading analyses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Compact Header with Stats */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold" data-testid="text-page-title">
                Intelligence Analysis
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {stats.total} {stats.total === 1 ? 'analysis' : 'analyses'} total
              </p>
            </div>
            <Button asChild data-testid="button-upload">
              <Link href="/upload">
                <Upload className="w-4 h-4 mr-2" />
                Upload Video
              </Link>
            </Button>
          </div>

          {/* Inline Stats */}
          <div className="flex flex-wrap gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <span className="text-muted-foreground">Completed:</span>
              <span className="font-medium" data-testid="stat-completed">{stats.completed}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span className="text-muted-foreground">Processing:</span>
              <span className="font-medium" data-testid="stat-processing">{stats.processing}</span>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-destructive" />
              <span className="text-muted-foreground">Failed:</span>
              <span className="font-medium" data-testid="stat-failed">{stats.failed}</span>
            </div>
          </div>

          {/* Compact Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[250px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search analyses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Analyses List */}
        {processedAnalyses.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                <FileVideo className="w-8 h-8 text-muted-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">
                  {searchQuery || statusFilter !== "all" ? "No analyses found" : "No analyses yet"}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {searchQuery || statusFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Upload your first surveillance video to get started"}
                </p>
              </div>
              {!searchQuery && statusFilter === "all" && (
                <Button asChild data-testid="button-upload-first">
                  <Link href="/upload">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Video
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={
            preferences?.analysisViewMode === 'list' 
              ? "space-y-3" 
              : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          }>
            {processedAnalyses.map((analysis) => (
              <Card 
                key={analysis.id} 
                className="hover-elevate transition-all" 
                data-testid={`analysis-${analysis.id}`}
              >
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Header */}
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded bg-primary/10 flex items-center justify-center shrink-0">
                        <FileVideo className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate" data-testid={`text-filename-${analysis.id}`}>
                          {analysis.filename}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>{format(new Date(analysis.uploadedAt), "MMM d, yyyy 'at' h:mm a")}</span>
                        </div>
                      </div>
                      <AlertDialog>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" data-testid={`button-menu-${analysis.id}`}>
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem
                                data-testid={`button-delete-${analysis.id}`}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="w-4 h-4 mr-2" />
                                Delete Analysis
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
                              onClick={() => deleteMutation.mutate(analysis.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              data-testid="button-confirm-delete"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>

                    {/* Status & Info */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className={`flex items-center gap-1.5 text-sm font-medium ${getStatusColor(analysis.status)}`}>
                        {getStatusIcon(analysis.status)}
                        <span className="capitalize">{analysis.status}</span>
                      </div>
                      {analysis.status === "completed" && analysis.vehicles && analysis.vehicles.length > 0 && (
                        <>
                          <span className="text-muted-foreground">•</span>
                          <Badge variant="outline" className="text-xs">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            {analysis.vehicles.length} {analysis.vehicles.length === 1 ? 'vehicle' : 'vehicles'}
                          </Badge>
                        </>
                      )}
                    </div>

                    {/* Action Button */}
                    {analysis.status === "completed" && (
                      <Button variant="default" size="sm" className="w-full" asChild data-testid={`button-view-${analysis.id}`}>
                        <Link href={`/analyses/${analysis.id}`}>
                          <Eye className="w-4 h-4 mr-2" />
                          View Analysis
                        </Link>
                      </Button>
                    )}
                    {analysis.status === "processing" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Processing video...</span>
                          <span className="font-medium text-blue-600" data-testid={`text-progress-${analysis.id}`}>
                            {analysis.progress}%
                          </span>
                        </div>
                        <Progress value={analysis.progress} className="h-2" data-testid={`progress-bar-${analysis.id}`} />
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="w-3 h-3" />
                          <span data-testid={`text-eta-${analysis.id}`}>
                            {getEstimatedTime(analysis.progress)}
                          </span>
                        </div>
                      </div>
                    )}
                    {analysis.status === "failed" && (
                      <div className="space-y-2">
                        <Button variant="outline" size="sm" className="w-full" disabled>
                          <XCircle className="w-4 h-4 mr-2" />
                          Analysis Failed
                        </Button>
                        {analysis.errorMessage && (
                          <Alert variant="destructive" className="py-2">
                            <AlertCircle className="w-4 h-4" />
                            <AlertDescription className="text-xs" data-testid={`text-error-${analysis.id}`}>
                              {analysis.errorMessage}
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
