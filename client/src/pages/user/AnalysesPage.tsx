import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  TrendingUp,
  LayoutGrid,
  List as ListIcon,
} from "lucide-react";
import { format, startOfDay, startOfMonth, startOfYear, isSameDay, isSameMonth, isSameYear } from "date-fns";
import { Link } from "wouter";

export default function AnalysesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: analyses, isLoading } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
  });

  // Apply filtering, sorting, and grouping (must be called before any conditional returns)
  const { filteredAndSortedAnalyses, groupedAnalyses } = useMemo(() => {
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

    // Apply grouping
    const groupBy = preferences?.analysisGroupBy || 'none';
    const grouped: { [key: string]: AnalysisWithVehicles[] } = {};

    if (groupBy === 'none') {
      grouped['all'] = filtered;
    } else if (groupBy === 'status') {
      filtered.forEach(analysis => {
        const key = analysis.status || 'unknown';
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(analysis);
      });
    } else if (groupBy === 'date') {
      filtered.forEach(analysis => {
        const key = format(new Date(analysis.uploadedAt), 'MMM d, yyyy');
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(analysis);
      });
    } else if (groupBy === 'month') {
      filtered.forEach(analysis => {
        const key = format(new Date(analysis.uploadedAt), 'MMMM yyyy');
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(analysis);
      });
    } else if (groupBy === 'year') {
      filtered.forEach(analysis => {
        const key = format(new Date(analysis.uploadedAt), 'yyyy');
        if (!grouped[key]) grouped[key] = [];
        grouped[key].push(analysis);
      });
    }

    return {
      filteredAndSortedAnalyses: filtered,
      groupedAnalyses: grouped,
    };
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
        return <CheckCircle2 className="w-4 h-4" />;
      case "processing":
        return <Clock className="w-4 h-4" />;
      case "failed":
        return <XCircle className="w-4 h-4" />;
      default:
        return <FileVideo className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default" className="gap-1">{getStatusIcon(status)} Completed</Badge>;
      case "processing":
        return <Badge variant="secondary" className="gap-1">{getStatusIcon(status)} Processing</Badge>;
      case "failed":
        return <Badge variant="destructive" className="gap-1">{getStatusIcon(status)} Failed</Badge>;
      default:
        return <Badge variant="outline" className="gap-1">{getStatusIcon(status)} {status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1920px] mx-auto">
          <div className="text-center space-y-4 py-16">
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-muted-foreground">Loading analyses...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1920px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">
            My Analyses
          </h1>
          <p className="text-muted-foreground mt-2">
            View and manage all your video threat analyses
          </p>
        </div>
        <Button asChild data-testid="button-upload">
          <Link href="/upload">
            <FileVideo className="w-4 h-4 mr-2" />
            New Analysis
          </Link>
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total</p>
                <p className="text-3xl font-bold mt-1" data-testid="stat-total">
                  {stats.total}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <FileVideo className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold mt-1 text-green-600" data-testid="stat-completed">
                  {stats.completed}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-green-600/10 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processing</p>
                <p className="text-3xl font-bold mt-1 text-blue-600" data-testid="stat-processing">
                  {stats.processing}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-blue-600/10 flex items-center justify-center">
                <Clock className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Failed</p>
                <p className="text-3xl font-bold mt-1 text-destructive" data-testid="stat-failed">
                  {stats.failed}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <XCircle className="w-6 h-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by filename..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Analyses List */}
      {filteredAndSortedAnalyses.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
              <FileVideo className="w-8 h-8 text-muted-foreground" />
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-2">
                {searchQuery || statusFilter !== "all" ? "No analyses found" : "No analyses yet"}
              </h3>
              <p className="text-muted-foreground">
                {searchQuery || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "Upload your first surveillance video to get started"}
              </p>
            </div>
            {!searchQuery && statusFilter === "all" && (
              <Button asChild data-testid="button-upload-first">
                <Link href="/upload">
                  <FileVideo className="w-4 h-4 mr-2" />
                  Upload Video
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedAnalyses).map(([groupKey, groupAnalyses]) => (
            <div key={groupKey}>
              {groupKey !== 'all' && (
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  {groupKey.charAt(0).toUpperCase() + groupKey.slice(1)}
                  <Badge variant="outline">{groupAnalyses.length}</Badge>
                </h2>
              )}
              <div className={preferences?.analysisViewMode === 'list' ? "space-y-4" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"}>
                {groupAnalyses.map((analysis) => (
                  <Card key={analysis.id} className="hover-elevate" data-testid={`analysis-${analysis.id}`}>
                    <CardContent className="p-6">
                      <div className="flex flex-col gap-4">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                            <FileVideo className="w-6 h-6 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold truncate" data-testid={`text-filename-${analysis.id}`}>
                              {analysis.filename}
                            </h3>
                            <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{format(new Date(analysis.uploadedAt), "MMM d, yyyy")}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{format(new Date(analysis.uploadedAt), "h:mm a")}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {getStatusBadge(analysis.status)}
                          {analysis.status === "completed" && analysis.vehicles && (
                            <Badge variant="outline">
                              {analysis.vehicles.length} vehicles detected
                            </Badge>
                          )}
                        </div>

                        <div className="flex gap-2">
                          {analysis.status === "completed" && (
                            <Button variant="default" className="w-full" asChild data-testid={`button-view-${analysis.id}`}>
                              <Link href={`/analysis/${analysis.id}`}>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </Link>
                            </Button>
                          )}
                          {analysis.status === "processing" && (
                            <Button variant="outline" className="w-full" disabled>
                              <Clock className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </Button>
                          )}
                          {analysis.status === "failed" && (
                            <Button variant="outline" className="w-full" disabled>
                              <XCircle className="w-4 h-4 mr-2" />
                              Failed
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
