// Video Analysis Timeline Types
// These types define the structure of timeline events saved during video processing

export interface TimelineEvent {
  timestamp: string; // ISO 8601 timestamp
  type: 'frame_start' | 'frame_complete' | 'frame_error' | 'detection';
  frameNumber?: number;
  videoTimestamp?: number; // Timestamp in video (seconds)
  data?: {
    // Frame start data
    progress?: number;
    total?: number;
    
    // Frame complete data
    detections?: number;
    processingTimeMs?: number;
    
    // Frame error data
    errorType?: string;
    errorMessage?: string;
    
    // Detection data
    vehicleType?: string;
    licensePlate?: string;
    confidence?: number;
  };
}

export interface ProcessingMetrics {
  totalDurationMs?: number;
  framesAnalyzed?: number;
  framesExtracted?: number;
  frameSamplingRate?: number;
  framesSkipped?: number;
  successfulFrames?: number;
  failedFrames?: number;
  successRate?: number;
  totalDetections?: number;
  avgTimePerFrameMs?: number;
  avgAITimeMs?: number;
  avgUploadTimeMs?: number;
  avgDBTimeMs?: number;
  stepTimings?: Record<string, number>;
  completedAt?: string;
  partialFailure?: {
    failedFrameCount: number;
    failedFrameNumbers: number[];
    errorBreakdown: Record<string, number>;
    errorSamples: Array<{
      frame: number;
      type: string;
      message: string;
    }>;
  } | null;
  analysisTimeline?: TimelineEvent[] | null;
}
