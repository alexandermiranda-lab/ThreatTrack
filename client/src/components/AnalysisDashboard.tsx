import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VehicleGrid } from "./VehicleGrid";
import { LicensePlateTable } from "./LicensePlateTable";
import { StatisticsPanel } from "./StatisticsPanel";
import { ThreatTimeline } from "./ThreatTimeline";
import { ThreatAnalysis } from "./ThreatAnalysis";
import type { AnalysisWithVehicles } from "@shared/schema";
import { Clock, CheckCircle, XCircle, AlertTriangle } from "lucide-react";

interface AnalysisDashboardProps {
  analysis: AnalysisWithVehicles;
}

export function AnalysisDashboard({ analysis }: AnalysisDashboardProps) {
  const getStatusIcon = () => {
    switch (analysis.status) {
      case "completed":
        return <CheckCircle className="w-4 h-4" />;
      case "failed":
        return <XCircle className="w-4 h-4" />;
      case "processing":
        return <Clock className="w-4 h-4 animate-pulse" />;
      default:
        return <AlertTriangle className="w-4 h-4" />;
    }
  };

  const getStatusVariant = () => {
    switch (analysis.status) {
      case "completed":
        return "default" as const;
      case "failed":
        return "destructive" as const;
      default:
        return "secondary" as const;
    }
  };

  return (
    <div className="space-y-6">
      {/* Analysis Header */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <h2 className="text-2xl font-semibold text-foreground truncate" data-testid="text-filename">
              {analysis.filename}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span data-testid="text-uploaded-at">
                Uploaded {new Date(analysis.uploadedAt).toLocaleString()}
              </span>
              {analysis.duration && (
                <span data-testid="text-duration">
                  Duration: {Math.floor(analysis.duration / 60)}:{String(Math.floor(analysis.duration % 60)).padStart(2, '0')}
                </span>
              )}
              {analysis.frameCount && (
                <span data-testid="text-frame-count">
                  {analysis.frameCount} frames
                </span>
              )}
            </div>
          </div>
          
          <Badge variant={getStatusVariant()} className="gap-2" data-testid="badge-status">
            {getStatusIcon()}
            {analysis.status.charAt(0).toUpperCase() + analysis.status.slice(1)}
          </Badge>
        </div>

        {analysis.status === "processing" && (
          <div className="mt-6 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Processing progress</span>
              <span className="font-medium tabular-nums" data-testid="text-progress">
                {analysis.progress}%
              </span>
            </div>
            <Progress value={analysis.progress} className="h-2" data-testid="progress-analysis" />
          </div>
        )}
      </Card>

      {/* Video Player */}
      {analysis.videoUrl && analysis.status === "completed" && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Video Playback</h3>
          <div className="w-full aspect-video bg-black rounded-lg overflow-hidden">
            <video 
              className="w-full h-full"
              controls
              preload="metadata"
              data-testid="video-player"
            >
              <source src={`/api/video-stream/${analysis.id}`} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>
        </Card>
      )}

      {/* Analysis Results */}
      {analysis.status === "completed" && analysis.vehicles.length > 0 && (
        <Tabs defaultValue="threats" className="w-full">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto">
            <TabsTrigger value="threats" data-testid="tab-threats">Threat Analysis</TabsTrigger>
            <TabsTrigger value="vehicles" data-testid="tab-vehicles">Vehicles</TabsTrigger>
            <TabsTrigger value="plates" data-testid="tab-plates">License Plates</TabsTrigger>
            <TabsTrigger value="statistics" data-testid="tab-statistics">Statistics</TabsTrigger>
            <TabsTrigger value="timeline" data-testid="tab-timeline">Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="threats" className="mt-6">
            <ThreatAnalysis vehicles={analysis.vehicles} duration={analysis.duration || 0} />
          </TabsContent>

          <TabsContent value="vehicles" className="mt-6">
            <VehicleGrid vehicles={analysis.vehicles} />
          </TabsContent>

          <TabsContent value="plates" className="mt-6">
            <LicensePlateTable vehicles={analysis.vehicles} />
          </TabsContent>

          <TabsContent value="statistics" className="mt-6">
            <StatisticsPanel vehicles={analysis.vehicles} />
          </TabsContent>

          <TabsContent value="timeline" className="mt-6">
            <ThreatTimeline vehicles={analysis.vehicles} duration={analysis.duration || 0} />
          </TabsContent>
        </Tabs>
      )}

      {analysis.status === "completed" && analysis.vehicles.length === 0 && (
        <Card className="p-12">
          <div className="text-center space-y-2">
            <p className="text-lg font-medium text-foreground">No vehicles detected</p>
            <p className="text-muted-foreground">
              The analysis completed but no vehicles were found in the video.
            </p>
          </div>
        </Card>
      )}

      {analysis.status === "failed" && (
        <Card className="p-12 border-destructive">
          <div className="text-center space-y-2">
            <XCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">Analysis Failed</p>
            <p className="text-muted-foreground">
              There was an error processing this video. Please try uploading again.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
