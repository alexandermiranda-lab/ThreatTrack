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
import { Shield, ArrowLeft, RefreshCw } from "lucide-react";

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

  const handleUploadComplete = (analysisId: string) => {
    setSelectedAnalysisId(analysisId);
    refetchAnalyses();
  };

  const handleBackToUpload = () => {
    setSelectedAnalysisId(null);
  };

  const handleRefresh = () => {
    refetchAnalyses();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-card-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground" data-testid="text-app-title">
                  Vehicle Threat Analysis
                </h1>
                <p className="text-sm text-muted-foreground">
                  AI-Powered Surveillance System
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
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
              
              {analyses && analyses.length > 1 && (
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
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!selectedAnalysisId ? (
          <div className="space-y-8">
            <UploadZone onUploadComplete={handleUploadComplete} />

            {/* Recent Analyses */}
            {analyses && analyses.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold text-foreground">Recent Analyses</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {analyses.slice(0, 6).map((analysis) => (
                    <Card
                      key={analysis.id}
                      className="p-4 hover-elevate cursor-pointer"
                      onClick={() => setSelectedAnalysisId(analysis.id)}
                      data-testid={`card-analysis-${analysis.id}`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium text-foreground truncate flex-1">
                            {analysis.filename}
                          </p>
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
                        <p className="text-sm text-muted-foreground">
                          {new Date(analysis.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            {isLoadingAnalysis ? (
              <Card className="p-12">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-muted-foreground">Loading analysis...</p>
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
