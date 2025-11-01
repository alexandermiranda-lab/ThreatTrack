import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useVideoProgress, type Detection } from "@/hooks/useVideoProgress";
import { Activity, Car, Hash, Clock, AlertCircle, CheckCircle2, Wifi, WifiOff } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LiveAnalysisFeedProps {
  analysisId: string;
}

export function LiveAnalysisFeed({ analysisId }: LiveAnalysisFeedProps) {
  const progress = useVideoProgress(analysisId);

  const getConfidenceBadgeVariant = (confidence: number) => {
    if (confidence >= 0.8) return "default";
    if (confidence >= 0.6) return "secondary";
    return "outline";
  };

  const formatTimestamp = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatETA = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  };

  return (
    <Card className="w-full" data-testid="card-live-analysis-feed">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <CardTitle className="text-lg">Live Analysis Feed</CardTitle>
          </div>
          <Badge
            variant={progress.connected ? "default" : "outline"}
            className="gap-1"
            data-testid="badge-connection-status"
          >
            {progress.connected ? (
              <>
                <Wifi className="h-3 w-3" />
                Connected
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                Disconnected
              </>
            )}
          </Badge>
        </div>
        <CardDescription>
          Real-time updates as frames are analyzed
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Update */}
        {progress.status && (
          <div className="space-y-2" data-testid="section-status">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                {progress.status.message || 'Processing...'}
              </span>
              <span className="font-medium">
                {progress.status.progress}%
              </span>
            </div>
            <Progress value={progress.status.progress} data-testid="progress-status" />
          </div>
        )}

        {/* Current Frame */}
        {progress.currentFrame && !progress.complete && (
          <div className="rounded-lg border p-3 space-y-2" data-testid="section-current-frame">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">
                  Frame {progress.currentFrame.frameNumber} / {progress.currentFrame.totalFrames}
                </span>
              </div>
              <Badge variant="outline" className="text-xs">
                @ {formatTimestamp(progress.currentFrame.timestamp)}
              </Badge>
            </div>
            {progress.currentFrame.etaMs && (
              <p className="text-xs text-muted-foreground">
                Estimated time remaining: {formatETA(progress.currentFrame.etaMs)}
              </p>
            )}
            <Progress
              value={(progress.currentFrame.frameNumber / progress.currentFrame.totalFrames) * 100}
              className="h-1"
              data-testid="progress-frame"
            />
          </div>
        )}

        {/* Error State */}
        {progress.error && (
          <div
            className="rounded-lg border border-destructive bg-destructive/10 p-3 flex items-start gap-2"
            data-testid="section-error"
          >
            <AlertCircle className="h-4 w-4 text-destructive mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-destructive">Analysis Failed</p>
              <p className="text-xs text-muted-foreground mt-1">
                {progress.error}
              </p>
            </div>
          </div>
        )}

        {/* Complete State */}
        {progress.complete && (
          <div
            className="rounded-lg border border-green-500/50 bg-green-500/10 p-3 space-y-2"
            data-testid="section-complete"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              <p className="text-sm font-medium text-green-600 dark:text-green-400">
                Analysis Complete!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-muted-foreground">Total Detections:</span>
                <span className="ml-1 font-medium">{progress.complete.totalDetections}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Frames Analyzed:</span>
                <span className="ml-1 font-medium">{progress.complete.totalFrames}</span>
              </div>
              <div className="col-span-2">
                <span className="text-muted-foreground">Processing Time:</span>
                <span className="ml-1 font-medium">
                  {Math.round(progress.complete.duration / 1000)}s
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Detections Feed */}
        <div className="space-y-2" data-testid="section-detections">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Detections</h4>
            <Badge variant="secondary" data-testid="badge-detection-count">
              {progress.detections.length}
            </Badge>
          </div>

          {progress.detections.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground">
              {progress.complete
                ? "No vehicles detected"
                : "Waiting for detections..."}
            </div>
          ) : (
            <ScrollArea className="h-[300px] rounded-md border">
              <div className="p-3 space-y-2">
                {progress.detections.map((detection, index) => (
                  <div
                    key={index}
                    className="rounded-lg border bg-card p-3 space-y-2 hover-elevate"
                    data-testid={`detection-${index}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Car className="h-4 w-4 text-primary" />
                        <div>
                          <p className="text-sm font-medium">
                            {detection.vehicleType || 'Vehicle'}
                          </p>
                          {detection.licensePlate && (
                            <div className="flex items-center gap-1 mt-1">
                              <Hash className="h-3 w-3 text-muted-foreground" />
                              <span className="text-xs font-mono">
                                {detection.licensePlate}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant={getConfidenceBadgeVariant(detection.confidence)}
                        className="text-xs"
                        data-testid={`badge-confidence-${index}`}
                      >
                        {Math.round(detection.confidence * 100)}%
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Frame {detection.frameNumber}</span>
                      <span>@ {formatTimestamp(detection.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
