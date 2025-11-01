import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Video, CheckCircle2, AlertCircle, Clock, XCircle } from "lucide-react";
import type { VideoAnalysis } from "@shared/schema";
import { format } from "date-fns";

export default function VideoAnalysesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: analyses = [], isLoading } = useQuery<VideoAnalysis[]>({
    queryKey: ["/api/admin/video-analyses"],
  });

  const filteredAnalyses = analyses.filter((analysis) => {
    const search = searchQuery.toLowerCase();
    const matchesSearch =
      analysis.filename.toLowerCase().includes(search) ||
      analysis.userId?.toLowerCase().includes(search);
    const matchesStatus =
      statusFilter === "all" || analysis.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const completedAnalyses = analyses.filter((a) => a.status === "completed");
  const processingAnalyses = analyses.filter((a) => a.status === "processing");
  const failedAnalyses = analyses.filter((a) => a.status === "failed");

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      case "processing":
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" />
            Processing
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      case "pending":
        return (
          <Badge variant="outline">
            <AlertCircle className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };


  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "—";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-analyses-title">
          Video Analyses
        </h1>
        <p className="text-muted-foreground">
          Monitor all video analysis jobs across the platform
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-completed-count">
              {completedAnalyses.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Successfully analyzed videos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-processing-count">
              {processingAnalyses.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Currently being analyzed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Failed</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-failed-count">
              {failedAnalyses.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Analysis errors
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4 flex-wrap">
          <div>
            <CardTitle>All Video Analyses</CardTitle>
            <CardDescription>
              {filteredAnalyses.length} of {analyses.length} analyses
            </CardDescription>
          </div>
          <div className="flex gap-2 flex-1 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search by filename or user ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
                data-testid="input-search-analyses"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]" data-testid="select-status-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="processing">Processing</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading analyses...
            </div>
          ) : filteredAnalyses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery || statusFilter !== "all"
                ? "No analyses found"
                : "No analyses yet"}
            </div>
          ) : (
            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Filename</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Frames</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead className="text-right">User ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnalyses.map((analysis) => (
                    <>
                      <TableRow key={analysis.id} data-testid={`row-analysis-${analysis.id}`}>
                        <TableCell className="font-medium max-w-xs truncate">
                          <div className="flex items-center gap-2">
                            <Video className="w-4 h-4 text-muted-foreground" />
                            {analysis.filename}
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(analysis.status)}</TableCell>
                        <TableCell>
                          {analysis.status === "processing" ? (
                            <div className="flex items-center gap-2">
                              <div className="w-full bg-muted rounded-full h-2 max-w-[100px]">
                                <div
                                  className="bg-primary h-2 rounded-full transition-all"
                                  style={{ width: `${analysis.progress}%` }}
                                />
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {analysis.progress}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {formatDuration(analysis.duration)}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {analysis.frameCount || "—"}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(new Date(analysis.uploadedAt), "MMM d, yyyy HH:mm")}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                          {analysis.userId ? `${analysis.userId.slice(0, 8)}...` : "—"}
                        </TableCell>
                      </TableRow>
                      {analysis.status === "failed" && analysis.errorMessage && (
                        <TableRow key={`${analysis.id}-error`}>
                          <TableCell colSpan={7} className="bg-destructive/10 border-l-4 border-l-destructive">
                            <div className="flex items-start gap-2 py-1">
                              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-destructive">Error Details:</p>
                                <p className="text-sm text-muted-foreground" data-testid={`text-error-${analysis.id}`}>
                                  {analysis.errorMessage}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
