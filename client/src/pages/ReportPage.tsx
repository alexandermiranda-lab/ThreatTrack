import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type { AnalysisWithVehicles, VehicleWithPlates } from "@shared/schema";
import { FileText, Download, Shield, TrendingUp, CheckCircle2, AlertTriangle, AlertCircle, ArrowLeft, Share2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { VehicleFrequencyTimeline } from "@/components/VehicleFrequencyTimeline";

interface FrequencyData {
  plate: string;
  count: number;
  threatLevel: 'High' | 'Medium' | 'Low';
}

export default function ReportPage() {
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const [, setLocation] = useLocation();

  // Fetch all analyses
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch selected analysis with vehicles
  const { data: selectedAnalysis, isLoading } = useQuery<AnalysisWithVehicles>({
    queryKey: ["/api/video-analyses", selectedAnalysisId],
    enabled: !!selectedAnalysisId,
  });

  const handleDownloadPDF = () => {
    if (!selectedAnalysisId) return;
    
    // Trigger PDF download
    window.open(`/api/video-analyses/${selectedAnalysisId}/report`, '_blank');
  };

  const handleShareReport = () => {
    if (!selectedAnalysisId) return;
    
    // Navigate to shares page - the user can create a share from there
    setLocation('/shares');
  };

  const calculateFrequencyData = (vehicles: VehicleWithPlates[]): FrequencyData[] => {
    const plateMap = new Map<string, number>();

    vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        plateMap.set(plate.plateNumber, (plateMap.get(plate.plateNumber) || 0) + 1);
      });
    });

    return Array.from(plateMap.entries())
      .map(([plate, count]) => ({
        plate,
        count,
        threatLevel: count >= 5 ? 'High' : count >= 3 ? 'Medium' : 'Low' as 'High' | 'Medium' | 'Low'
      }))
      .sort((a, b) => b.count - a.count);
  };

  const frequencyData = selectedAnalysis ? calculateFrequencyData(selectedAnalysis.vehicles) : [];
  const highThreat = frequencyData.filter(d => d.threatLevel === 'High').length;
  const mediumThreat = frequencyData.filter(d => d.threatLevel === 'Medium').length;
  const lowThreat = frequencyData.filter(d => d.threatLevel === 'Low').length;

  const completedAnalyses = analyses?.filter(a => a.status === 'completed') || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 border-b border-border">
        <div className="max-w-[1920px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                <FileText className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground" data-testid="text-report-title">
                  PDF Report Generation
                </h1>
                <p className="text-xs text-muted-foreground font-medium">
                  Generate Professional Threat Analysis Reports
                </p>
              </div>
            </div>

            <Link href="/">
              <Button 
                variant="outline" 
                className="gap-2"
                data-testid="button-back-home"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-[1920px] mx-auto space-y-6">
          {/* Analysis Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                Select Analysis
              </CardTitle>
              <CardDescription>
                Choose a completed video analysis to generate a report
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[300px]">
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Video Analysis
                  </label>
                  <Select
                    value={selectedAnalysisId || undefined}
                    onValueChange={setSelectedAnalysisId}
                    data-testid="select-analysis"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select an analysis..." />
                    </SelectTrigger>
                    <SelectContent>
                      {completedAnalyses.length === 0 ? (
                        <div className="p-4 text-sm text-muted-foreground text-center">
                          No completed analyses available
                        </div>
                      ) : (
                        completedAnalyses.map((analysis) => (
                          <SelectItem key={analysis.id} value={analysis.id}>
                            {analysis.filename} - {new Date(analysis.uploadedAt).toLocaleDateString()}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleDownloadPDF}
                    disabled={!selectedAnalysisId}
                    size="lg"
                    className="gap-2"
                    data-testid="button-download-pdf"
                  >
                    <Download className="w-4 h-4" />
                    Download PDF
                  </Button>
                  <Button
                    onClick={handleShareReport}
                    disabled={!selectedAnalysisId}
                    size="lg"
                    variant="outline"
                    className="gap-2"
                    data-testid="button-share-report"
                  >
                    <Share2 className="w-4 h-4" />
                    Share Report
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Preview */}
          {selectedAnalysis && !isLoading && (
            <div className="space-y-6">
              {/* Analysis Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Analysis Summary</CardTitle>
                  <CardDescription>Overview of the video analysis</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Video File</p>
                      <p className="text-base font-semibold text-foreground mt-1" data-testid="text-filename">
                        {selectedAnalysis.filename}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Upload Date</p>
                      <p className="text-base font-semibold text-foreground mt-1">
                        {new Date(selectedAnalysis.uploadedAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Duration</p>
                      <p className="text-base font-semibold text-foreground mt-1">
                        {selectedAnalysis.duration ? `${Math.round(selectedAnalysis.duration)}s` : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Frames Analyzed</p>
                      <p className="text-base font-semibold text-foreground mt-1">
                        {selectedAnalysis.frameCount || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Vehicles Detected</p>
                      <p className="text-base font-semibold text-foreground mt-1" data-testid="text-vehicle-count">
                        {selectedAnalysis.vehicles.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Status</p>
                      <Badge variant="default" className="mt-1">
                        {selectedAnalysis.status.toUpperCase()}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Threat Assessment */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-primary" />
                    Threat Assessment Overview
                  </CardTitle>
                  <CardDescription>Based on vehicle appearance frequency</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-destructive" />
                        <div>
                          <p className="font-semibold text-foreground">High Threat Vehicles</p>
                          <p className="text-sm text-muted-foreground">5+ appearances - Requires immediate attention</p>
                        </div>
                      </div>
                      <Badge variant="destructive" className="text-lg px-4 py-1" data-testid="badge-high-threat">
                        {highThreat}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-lg bg-warning/10 border border-warning/20">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="w-5 h-5 text-warning" />
                        <div>
                          <p className="font-semibold text-foreground">Medium Threat Vehicles</p>
                          <p className="text-sm text-muted-foreground">3-4 appearances - Monitor for suspicious activity</p>
                        </div>
                      </div>
                      <Badge className="text-lg px-4 py-1 bg-warning text-warning-foreground" data-testid="badge-medium-threat">
                        {mediumThreat}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-lg bg-success/10 border border-success/20">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-5 h-5 text-success" />
                        <div>
                          <p className="font-semibold text-foreground">Low Threat Vehicles</p>
                          <p className="text-sm text-muted-foreground">1-2 appearances - Standard traffic patterns</p>
                        </div>
                      </div>
                      <Badge className="text-lg px-4 py-1 bg-success text-success-foreground" data-testid="badge-low-threat">
                        {lowThreat}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Vehicle Frequency Timeline */}
              <VehicleFrequencyTimeline 
                vehicles={selectedAnalysis.vehicles} 
                videoDuration={selectedAnalysis.duration || undefined}
              />

              {/* Report Contents Preview */}
              <Card>
                <CardHeader>
                  <CardTitle>Report Contents</CardTitle>
                  <CardDescription>The PDF report will include the following sections</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-foreground">Analysis Summary</p>
                        <p className="text-sm text-muted-foreground">
                          Video information, upload date, duration, and detection statistics
                        </p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-foreground">Threat Assessment Overview</p>
                        <p className="text-sm text-muted-foreground">
                          High/Medium/Low threat vehicle counts with severity descriptions
                        </p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-foreground">Vehicle Detection Statistics</p>
                        <p className="text-sm text-muted-foreground">
                          Breakdown by vehicle type and color with percentages
                        </p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-foreground">License Plate Analysis</p>
                        <p className="text-sm text-muted-foreground">
                          Table of all detected plates with frequency counts and threat levels
                        </p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-foreground">Detected Vehicles Detail</p>
                        <p className="text-sm text-muted-foreground">
                          Individual vehicle information including type, model, color, and plate numbers
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Empty State */}
          {!selectedAnalysisId && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <FileText className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No Analysis Selected
                </h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  Select a completed video analysis from the dropdown above to preview and generate a PDF report.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
