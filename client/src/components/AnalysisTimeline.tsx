import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Car, 
  Activity,
  Film
} from "lucide-react";
import { format } from "date-fns";

interface TimelineEvent {
  timestamp: string;
  type: 'frame_start' | 'frame_complete' | 'frame_error' | 'detection';
  frameNumber?: number;
  videoTimestamp?: number;
  data?: any;
}

interface AnalysisTimelineProps {
  timeline: TimelineEvent[];
  totalFrames?: number;
}

export function AnalysisTimeline({ timeline, totalFrames }: AnalysisTimelineProps) {
  if (!timeline || timeline.length === 0) {
    return (
      <Card data-testid="card-timeline-empty">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Analysis Timeline
          </CardTitle>
          <CardDescription>Frame-by-frame processing history</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No timeline data available for this analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const formatTimestamp = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getEventIcon = (event: TimelineEvent) => {
    switch (event.type) {
      case 'frame_start':
        return <Film className="h-4 w-4 text-muted-foreground" />;
      case 'frame_complete':
        return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'frame_error':
        return <AlertCircle className="h-4 w-4 text-destructive" />;
      case 'detection':
        return <Car className="h-4 w-4 text-primary" />;
      default:
        return <Activity className="h-4 w-4" />;
    }
  };

  const getEventTitle = (event: TimelineEvent) => {
    switch (event.type) {
      case 'frame_start':
        return `Frame ${event.frameNumber} started`;
      case 'frame_complete':
        return `Frame ${event.frameNumber} completed`;
      case 'frame_error':
        return `Frame ${event.frameNumber} failed`;
      case 'detection':
        return 'Vehicle detected';
      default:
        return 'Event';
    }
  };

  const getEventDescription = (event: TimelineEvent) => {
    if (event.type === 'detection' && event.data) {
      const parts = [];
      if (event.data.vehicleType) parts.push(event.data.vehicleType);
      if (event.data.licensePlate) parts.push(`Plate: ${event.data.licensePlate}`);
      if (event.data.confidence) parts.push(`${Math.round(event.data.confidence * 100)}% confidence`);
      return parts.join(' • ');
    }
    
    if (event.type === 'frame_complete' && event.data) {
      const parts = [];
      if (event.data.detections !== undefined) {
        parts.push(`${event.data.detections} detection${event.data.detections !== 1 ? 's' : ''}`);
      }
      if (event.data.processingTimeMs) {
        parts.push(`${Math.round(event.data.processingTimeMs)}ms`);
      }
      return parts.join(' • ');
    }
    
    if (event.type === 'frame_error' && event.data) {
      return event.data.errorType || event.data.errorMessage || 'Processing failed';
    }
    
    if (event.type === 'frame_start' && event.data) {
      return `Processing ${event.data.progress}/${event.data.total}`;
    }
    
    return '';
  };

  const formatEventTime = (timestamp: string) => {
    try {
      return format(new Date(timestamp), 'HH:mm:ss.SSS');
    } catch {
      return timestamp;
    }
  };

  // Group events by frame for better display
  const frameEvents = timeline.reduce((acc, event) => {
    const frameNum = event.frameNumber || 0;
    if (!acc[frameNum]) {
      acc[frameNum] = [];
    }
    acc[frameNum].push(event);
    return acc;
  }, {} as Record<number, TimelineEvent[]>);

  const frames = Object.keys(frameEvents).map(Number).sort((a, b) => a - b);

  return (
    <Card data-testid="card-timeline">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Analysis Timeline
        </CardTitle>
        <CardDescription>
          Frame-by-frame processing history ({timeline.length} events across {frames.length} frames)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[600px] pr-4">
          <div className="space-y-6">
            {frames.map((frameNum) => {
              const events = frameEvents[frameNum];
              const frameStart = events.find(e => e.type === 'frame_start');
              const videoTime = frameStart?.videoTimestamp;
              
              return (
                <div key={frameNum} className="space-y-2" data-testid={`timeline-frame-${frameNum}`}>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Frame {frameNum}
                    </Badge>
                    {videoTime !== undefined && (
                      <Badge variant="secondary" className="text-xs">
                        @ {formatTimestamp(videoTime)}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="pl-4 border-l-2 border-muted space-y-3">
                    {events.map((event, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-start gap-2">
                          {getEventIcon(event)}
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-medium">
                                {getEventTitle(event)}
                              </p>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatEventTime(event.timestamp)}
                              </span>
                            </div>
                            {getEventDescription(event) && (
                              <p className="text-xs text-muted-foreground">
                                {getEventDescription(event)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {frameNum < frames[frames.length - 1] && (
                    <Separator className="my-2" />
                  )}
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
