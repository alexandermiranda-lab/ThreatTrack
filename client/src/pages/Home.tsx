import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UploadZone } from "@/components/UploadZone";
import { AnalysisDashboard } from "@/components/AnalysisDashboard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AnalysisWithVehicles } from "@shared/schema";
import { Shield, ArrowLeft, RefreshCw, FileVideo, Clock, TrendingUp, Eye, FileText } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);

  // Fetch all analyses
  const { data: analyses, refetch: refetchAnalyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch selected analysis with vehicles
  const { data: selectedAnalysis, isLoading: isLoadingAnalysis } = useQuery<AnalysisWithVehicles>({
    queryKey: ["/api/video-analyses", selectedAnalysisId],
    enabled: !!selectedAnalysisId,
    refetchInterval: (query) => {
      const data = query.state.data;
      // Refetch every 3 seconds if still processing
      return data?.status === "processing" ? 3000 : false;
    },
  });

  const handleUploadComplete = (analysisId: number) => {
    setSelectedAnalysisId(String(analysisId));
    refetchAnalyses();
  };

  const handleBackToUpload = () => {
    setSelectedAnalysisId(null);
  };

  const handleRefresh = () => {
    refetchAnalyses();
  };

  const completedCount = analyses?.filter(a => a.status === "completed").length || 0;
  const processingCount = analyses?.filter(a => a.status === "processing").length || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 border-b border-border">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground" data-testid="text-app-title">
                  Vehicle Threat Analysis
                </h1>
                <p className="text-xs text-muted-foreground font-medium">
                  AI-Powered Surveillance System
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/reports">
                <Button 
                  variant="outline" 
                  className="gap-2"
                  data-testid="button-reports"
                >
                  <FileText className="w-4 h-4" />
                  PDF Reports
                </Button>
              </Link>

              {selectedAnalysisId && (
                <Button 
                  variant="outline" 
                  onClick={handleBackToUpload}
                  className="gap-2"
                  data-testid="button-back"
                >
                  <ArrowLeft className="w-4 h-4" />
                  New Analysis
                </Button>
              )}
              
              {analyses && analyses.length > 1 && !selectedAnalysisId && (
                <Select value={selectedAnalysisId || ""} onValueChange={setSelectedAnalysisId}>
                  <SelectTrigger className="w-64" data-testid="select-analysis">
                    <SelectValue placeholder="Select an analysis..." />
                  </SelectTrigger>
                  <SelectContent>
                    {analyses.map((analysis) => (
                      <SelectItem key={analysis.id} value={analysis.id}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{analysis.filename}</span>
                          <Badge 
                            variant={
                              analysis.status === "completed" ? "default" :
                              analysis.status === "failed" ? "destructive" :
                              "secondary"
                            }
                            className="shrink-0"
                          >
                            {analysis.status}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleRefresh}
                data-testid="button-refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-8">
        {!selectedAnalysisId ? (
          <div className="max-w-[1920px] mx-auto space-y-8">
            {/* Stats Overview */}
            {analyses && analyses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Analyses</p>
                      <p className="text-3xl font-bold mt-2" data-testid="stat-total">
                        {analyses.length}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileVideo className="w-6 h-6 text-primary" />
                    </div>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Completed</p>
                      <p className="text-3xl font-bold mt-2 text-green-600" data-testid="stat-completed">
                        {completedCount}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-green-600/10 flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Processing</p>
                      <p className="text-3xl font-bold mt-2 text-amber-600" data-testid="stat-processing">
                        {processingCount}
                      </p>
                    </div>
                    <div className="w-12 h-12 rounded-lg bg-amber-600/10 flex items-center justify-center">
                      <Clock className="w-6 h-6 text-amber-600" />
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Upload Zone */}
            <div className="space-y-4">
              <div>
                <h2 className="text-2xl font-bold text-foreground">Upload New Video</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Start analyzing vehicle surveillance footage for automated threat detection
                </p>
              </div>
              <UploadZone onUploadComplete={handleUploadComplete} />
            </div>

            {/* Recent Analyses */}
            {analyses && analyses.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-foreground">Recent Analyses</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {analyses.slice(0, 6).map((analysis) => (
                    <Card
                      key={analysis.id}
                      className="p-5 hover-elevate active-elevate-2 cursor-pointer"
                      onClick={() => setSelectedAnalysisId(analysis.id)}
                      data-testid={`card-analysis-${analysis.id}`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-foreground truncate" data-testid={`text-filename-${analysis.id}`}>
                              {analysis.filename}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              <Clock className="w-3 h-3 inline mr-1" />
                              {new Date(analysis.uploadedAt).toLocaleString()}
                            </p>
                          </div>
                          <Badge
                            variant={
                              analysis.status === "completed" ? "default" :
                              analysis.status === "failed" ? "destructive" :
                              "secondary"
                            }
                            className="shrink-0"
                            data-testid={`badge-status-${analysis.id}`}
                          >
                            {analysis.status}
                          </Badge>
                        </div>

                        {analysis.status === "processing" && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>Progress</span>
                              <span>{analysis.progress}%</span>
                            </div>
                            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary transition-all duration-300"
                                style={{ width: `${analysis.progress}%` }}
                              />
                            </div>
                          </div>
                        )}

                        {analysis.status === "completed" && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="w-full gap-2"
                            data-testid={`button-view-${analysis.id}`}
                          >
                            <Eye className="w-4 h-4" />
                            View Analysis
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-[1920px] mx-auto">
            {isLoadingAnalysis ? (
              <Card className="p-12">
                <div className="text-center space-y-3">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-muted-foreground font-medium">Loading analysis...</p>
                </div>
              </Card>
            ) : selectedAnalysis ? (
              <AnalysisDashboard analysis={selectedAnalysis} />
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
