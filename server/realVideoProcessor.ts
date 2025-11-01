import { storage } from "./storage";
import type { InsertDetectedVehicle, InsertLicensePlate } from "@shared/schema";
import { extractFrames, cleanupFrames, getVideoMetadata } from "./frameExtractor";
import { analyzeFrameForVehicles } from "./aiVisionAnalyzer";
import { uploadObject } from "./objectStorage";
import { drawBoundingBox } from "./imageAnnotator";
import path from 'path';
import { progressBroadcaster } from "./websocket";
import { getVideoProcessingSettings } from "./seedVideoSettings";
import { 
  categorizeError, 
  OutOfMemoryError, 
  VideoTooLargeError,
  StorageDownloadError,
  StorageUploadError 
} from "./errors";
import os from 'os';
import { stat } from 'fs/promises';

/**
 * Performance tracker for timing video processing steps
 */
class PerformanceTracker {
  private startTime: number;
  private stepTimes: Map<string, number> = new Map();
  private lastStepTime: number;
  
  constructor(private analysisId: string) {
    this.startTime = Date.now();
    this.lastStepTime = this.startTime;
  }
  
  startStep(stepName: string) {
    this.lastStepTime = Date.now();
    console.log(`[${this.analysisId}] 🔵 Starting: ${stepName}`);
  }
  
  endStep(stepName: string, details?: any) {
    const now = Date.now();
    const stepDuration = now - this.lastStepTime;
    const totalElapsed = now - this.startTime;
    this.stepTimes.set(stepName, stepDuration);
    
    const detailsStr = details ? ` | ${JSON.stringify(details)}` : '';
    console.log(`[${this.analysisId}] ✅ Completed: ${stepName} | Duration: ${this.formatDuration(stepDuration)} | Total Elapsed: ${this.formatDuration(totalElapsed)}${detailsStr}`);
    
    this.lastStepTime = now;
    return stepDuration;
  }
  
  logProgress(message: string, details?: any) {
    const totalElapsed = Date.now() - this.startTime;
    const detailsStr = details ? ` | ${JSON.stringify(details)}` : '';
    console.log(`[${this.analysisId}] ⏱️  ${message} | Elapsed: ${this.formatDuration(totalElapsed)}${detailsStr}`);
  }
  
  getTotalElapsed(): number {
    return Date.now() - this.startTime;
  }
  
  formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  }
  
  getStepTimings(): Map<string, number> {
    return this.stepTimes;
  }
  
  logSummary() {
    const totalElapsed = this.getTotalElapsed();
    console.log(`[${this.analysisId}] 📊 Performance Summary:`);
    console.log(`[${this.analysisId}]   Total Duration: ${this.formatDuration(totalElapsed)}`);
    Array.from(this.stepTimes.entries()).forEach(([step, duration]) => {
      const percentage = ((duration / totalElapsed) * 100).toFixed(1);
      console.log(`[${this.analysisId}]   - ${step}: ${this.formatDuration(duration)} (${percentage}%)`);
    });
  }
}

/**
 * Monitor memory usage and log warnings if approaching limits
 * Only monitors process memory (not system-wide) to avoid false positives
 */
function checkMemoryUsage(analysisId: string, videoSize?: number) {
  const memUsage = process.memoryUsage();
  const heapUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
  const rssMB = Math.round(memUsage.rss / 1024 / 1024);
  const heapTotalMB = Math.round(memUsage.heapTotal / 1024 / 1024);
  
  // Log current process memory usage for monitoring
  console.log(`[${analysisId}] 💾 Memory Usage: ${heapUsedMB}MB heap / ${rssMB}MB RSS (${heapTotalMB}MB heap total)`);
  
  // V8 heap size limit is typically ~2GB on 32-bit or 4GB on 64-bit systems
  // We'll warn if heap usage exceeds reasonable thresholds for this process
  const heapLimitMB = 6000; // Conservative limit for 8GB RAM Reserved VM
  const heapPercentage = (heapUsedMB / heapLimitMB) * 100;
  
  // Critical alert if process heap is very high (>85% of safe limit)
  if (heapPercentage > 85) {
    console.error(`[${analysisId}] ⚠️  CRITICAL: Process heap usage is ${heapUsedMB}MB (${heapPercentage.toFixed(1)}% of safe limit)`);
    throw new OutOfMemoryError(videoSize || 0);
  }
  
  // Warning if heap usage is getting high (>70%)
  if (heapPercentage > 70) {
    console.warn(`[${analysisId}] ⚠️  WARNING: High process heap usage (${heapUsedMB}MB, ${heapPercentage.toFixed(1)}% of safe limit)`);
  }
}

/**
 * Process a video file using real AI vision analysis
 * Extracts frames, analyzes each with GPT-4 Vision, and stores results
 */
export async function processVideoWithAI(analysisId: string, videoPath: string) {
  const tracker = new PerformanceTracker(analysisId);
  
  try {
    console.log(`[${analysisId}] 🚀 Starting AI-powered video analysis`);
    console.log(`[${analysisId}] Video Path: ${videoPath}`);
    console.log(`[${analysisId}] Environment: ${process.env.NODE_ENV || 'development'}`);
    
    // Get video file size for memory monitoring
    let videoSize = 0;
    try {
      const fileStats = await stat(videoPath);
      videoSize = fileStats.size;
      const sizeMB = Math.round(videoSize / (1024 * 1024));
      console.log(`[${analysisId}] 📁 Video file size: ${sizeMB}MB`);
    } catch (statError) {
      console.warn(`[${analysisId}] Could not get video file size:`, statError);
    }
    
    // Load video processing optimization settings
    const settings = await getVideoProcessingSettings();
    console.log(`[${analysisId}] 🔧 Processing Settings:`, {
      frameInterval: `${settings.frameExtractionInterval}s`,
      maxFrames: settings.maxFrames,
      samplingRate: `every ${settings.frameSamplingRate} frame(s)`,
      batchAnalysis: settings.enableBatchAnalysis
    });
    
    // Check initial memory usage
    checkMemoryUsage(analysisId, videoSize);
    
    // Update status to processing
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 5);
    progressBroadcaster.emitStatus(analysisId, "processing", 5, "Starting video analysis");

    // Get video metadata
    tracker.startStep("Extract Video Metadata");
    const metadata = await getVideoMetadata(videoPath);
    tracker.endStep("Extract Video Metadata", { 
      duration: metadata.duration,
      width: metadata.width,
      height: metadata.height,
      fps: metadata.frameRate
    });

    // Extract frames from video using configured settings
    tracker.startStep("Extract Frames");
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 15);
    
    const frames = await extractFrames(videoPath, {
      interval: settings.frameExtractionInterval,
      maxFrames: settings.maxFrames,
    });
    
    tracker.endStep("Extract Frames", { frameCount: frames.length });
    
    // Check memory after frame extraction
    checkMemoryUsage(analysisId, videoSize);
    
    // Apply frame sampling optimization (analyze every Nth frame)
    const samplingRate = settings.frameSamplingRate || 1;
    const framesToAnalyze = frames.filter((_, index) => index % samplingRate === 0);
    
    const skippedFrames = frames.length - framesToAnalyze.length;
    if (skippedFrames > 0) {
      console.log(`[${analysisId}] ⚡ Frame Sampling: Analyzing ${framesToAnalyze.length}/${frames.length} frames (skipping ${skippedFrames}, ${((skippedFrames/frames.length)*100).toFixed(1)}% reduction)`);
    }
    
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 25);
    progressBroadcaster.emitStatus(analysisId, "processing", 25, `Extracted ${frames.length} frames, analyzing ${framesToAnalyze.length} with AI`);

    if (frames.length === 0) {
      throw new Error('No frames could be extracted from video');
    }

    // Analyze each frame with AI
    let totalDetections = 0;
    const frameProgressIncrement = 60 / frames.length; // 60% progress for frame analysis
    let totalFrameTime = 0;
    let totalAITime = 0;
    let totalUploadTime = 0;
    let totalDBTime = 0;
    let successfulFrames = 0;
    let failedFrames = 0;
    const frameErrors: { frameNumber: number; error: string; type: string }[] = [];
    
    // Timeline of analysis events for historical review
    const analysisTimeline: Array<{
      timestamp: string;
      type: 'frame_start' | 'frame_complete' | 'frame_error' | 'detection';
      frameNumber?: number;
      videoTimestamp?: number;
      data?: any;
    }> = [];

    tracker.startStep("Analyze All Frames");
    for (let i = 0; i < framesToAnalyze.length; i++) {
      const frame = framesToAnalyze[i];
      const frameStartTime = Date.now();
      
      // Calculate estimated time remaining based on average time per frame
      let estimatedMs: number | undefined;
      if (i > 0) {
        const avgTimePerFrame = totalFrameTime / i;
        const remainingFrames = framesToAnalyze.length - i;
        estimatedMs = avgTimePerFrame * remainingFrames;
      }
      
      const estimatedStr = estimatedMs ? ` | ETA: ${tracker.formatDuration(estimatedMs)}` : '';
      tracker.logProgress(`Analyzing frame ${i + 1}/${framesToAnalyze.length} at ${frame.timestamp}s${estimatedStr}`);
      
      // Record frame start in timeline
      analysisTimeline.push({
        timestamp: new Date().toISOString(),
        type: 'frame_start',
        frameNumber: frame.frameNumber,
        videoTimestamp: frame.timestamp,
        data: { progress: i + 1, total: framesToAnalyze.length }
      });
      
      // Emit frame progress with raw milliseconds
      progressBroadcaster.emitFrame(
        analysisId,
        i + 1,
        framesToAnalyze.length,
        frame.timestamp,
        estimatedMs
      );

      try {
        // Analyze frame with GPT-4 Vision
        const aiStartTime = Date.now();
        const detections = await analyzeFrameForVehicles(frame.imageBuffer);
        const aiDuration = Date.now() - aiStartTime;
        totalAITime += aiDuration;
        
        tracker.logProgress(`Frame ${i + 1}/${framesToAnalyze.length} AI analysis complete`, { 
          detections: detections.length,
          aiDuration: tracker.formatDuration(aiDuration)
        });

        // Store each detected vehicle
        for (const detection of detections) {
          // Convert percentage-based bounding box to pixel coordinates
          const boundingBox = {
            x: Math.round((detection.boundingBox.x / 100) * metadata.width),
            y: Math.round((detection.boundingBox.y / 100) * metadata.height),
            width: Math.round((detection.boundingBox.width / 100) * metadata.width),
            height: Math.round((detection.boundingBox.height / 100) * metadata.height),
          };

          // Create label for bounding box
          const label = detection.licensePlate?.plateNumber 
            ? detection.licensePlate.plateNumber 
            : detection.vehicleModel || detection.vehicleType;

          // Annotate frame with yellow bounding box
          const annotatedFrame = await drawBoundingBox(
            frame.imageBuffer,
            boundingBox,
            {
              boxColor: '#FFFF00', // Yellow
              boxWidth: 4,
              label: label,
            }
          );

          // Upload annotated thumbnail to object storage
          const uploadStartTime = Date.now();
          const thumbnailFilename = `thumbnails/${analysisId}-frame${frame.frameNumber}-${Date.now()}.jpg`;
          const thumbnailUrl = await uploadObject(thumbnailFilename, annotatedFrame, 'image/jpeg');
          const uploadDuration = Date.now() - uploadStartTime;
          totalUploadTime += uploadDuration;

          const vehicleData: InsertDetectedVehicle = {
            analysisId,
            frameNumber: frame.frameNumber,
            timestamp: frame.timestamp,
            vehicleType: detection.vehicleType,
            vehicleModel: detection.vehicleModel,
            color: detection.color,
            confidence: detection.confidence,
            thumbnailUrl,
            boundingBox,
          };

          const dbStartTime = Date.now();
          const vehicle = await storage.createDetectedVehicle(vehicleData);
          const dbDuration = Date.now() - dbStartTime;
          totalDBTime += dbDuration;
          totalDetections++;

          // Store license plate if detected
          if (detection.licensePlate && detection.licensePlate.plateNumber) {
            const plateData: InsertLicensePlate = {
              vehicleId: vehicle.id,
              plateNumber: detection.licensePlate.plateNumber,
              state: detection.licensePlate.state,
              confidence: detection.licensePlate.confidence,
            };

            await storage.createLicensePlate(plateData);
            tracker.logProgress(`Detected plate: ${plateData.plateNumber}`);
          }
          
          // Emit detection event
          progressBroadcaster.emitDetection(analysisId, {
            frameNumber: frame.frameNumber,
            vehicleType: detection.vehicleType,
            licensePlate: detection.licensePlate?.plateNumber,
            confidence: detection.confidence,
            timestamp: frame.timestamp
          });
          
          // Record detection in timeline
          analysisTimeline.push({
            timestamp: new Date().toISOString(),
            type: 'detection',
            frameNumber: frame.frameNumber,
            videoTimestamp: frame.timestamp,
            data: {
              vehicleType: detection.vehicleType,
              licensePlate: detection.licensePlate?.plateNumber,
              confidence: detection.confidence
            }
          });
        }
        
        // Track total frame processing time
        const frameDuration = Date.now() - frameStartTime;
        totalFrameTime += frameDuration;
        successfulFrames++;
        
        // Record successful frame completion in timeline
        analysisTimeline.push({
          timestamp: new Date().toISOString(),
          type: 'frame_complete',
          frameNumber: frame.frameNumber,
          videoTimestamp: frame.timestamp,
          data: { 
            detections: detections.length,
            processingTimeMs: frameDuration 
          }
        });
        
        tracker.logProgress(`Frame ${i + 1} complete`, {
          frameDuration: tracker.formatDuration(frameDuration),
          avgPerFrame: tracker.formatDuration(totalFrameTime / (i + 1))
        });
      } catch (frameError) {
        failedFrames++;
        const frameDuration = Date.now() - frameStartTime;
        totalFrameTime += frameDuration;
        
        // Categorize the error type for better debugging
        let errorType = 'Unknown Error';
        let errorMessage = frameError instanceof Error ? frameError.message : String(frameError);
        
        if (frameError instanceof Error) {
          const errorName = frameError.constructor.name;
          if (errorName.includes('Timeout')) errorType = 'API Timeout';
          else if (errorName.includes('RateLimit')) errorType = 'Rate Limit';
          else if (errorName.includes('Auth')) errorType = 'Authentication';
          else if (errorName.includes('Storage')) errorType = 'Storage Error';
          else if (errorName.includes('Memory')) errorType = 'Out of Memory';
          else errorType = errorName;
        }
        
        frameErrors.push({
          frameNumber: frame.frameNumber,
          error: errorMessage,
          type: errorType
        });
        
        console.error(`[${analysisId}] ❌ Error analyzing frame ${i + 1} (${errorType}):`, errorMessage);
        tracker.logProgress(`Frame ${i + 1} failed (${errorType})`, { 
          continueProcessing: true,
          successRate: `${successfulFrames}/${i + 1}`
        });
        
        // Record frame error in timeline
        analysisTimeline.push({
          timestamp: new Date().toISOString(),
          type: 'frame_error',
          frameNumber: frame.frameNumber,
          videoTimestamp: frame.timestamp,
          data: {
            errorType,
            errorMessage: errorMessage.substring(0, 200),
            processingTimeMs: frameDuration
          }
        });
        
        // Emit error event for this frame
        progressBroadcaster.emitError(analysisId, `Frame ${frame.frameNumber} failed: ${errorType}`);
        
        // Continue with next frame - don't fail entire video for single frame failures
      }

      // Update progress
      const progress = Math.min(95, 25 + Math.floor((i + 1) * frameProgressIncrement));
      await storage.updateVideoAnalysisStatus(analysisId, "processing", progress);
    }
    
    // Check if we have at least SOME successful frames - require minimum 20% success rate
    const successRate = framesToAnalyze.length > 0 ? (successfulFrames / framesToAnalyze.length) : 0;
    
    if (successfulFrames === 0 && framesToAnalyze.length > 0) {
      const errorSummary = frameErrors.length > 0
        ? `All ${failedFrames} frames failed. First error: ${frameErrors[0].type} - ${frameErrors[0].error}`
        : `All ${failedFrames} frames failed with unknown errors`;
      
      throw new Error(`Video processing failed: ${errorSummary}`);
    }
    
    if (successRate < 0.2 && framesToAnalyze.length >= 5) {
      // If less than 20% success rate with at least 5 frames attempted, fail the analysis
      const errorSummary = frameErrors.length > 0
        ? `High failure rate: only ${successfulFrames}/${framesToAnalyze.length} frames succeeded. Most common error: ${frameErrors[0].type}`
        : `High failure rate: only ${successfulFrames}/${framesToAnalyze.length} frames succeeded`;
      
      throw new Error(`Video processing failed: ${errorSummary}`);
    }
    
    // Log warning if more than 50% of frames failed
    if (failedFrames > successfulFrames) {
      console.warn(`[${analysisId}] ⚠️  High failure rate: ${failedFrames}/${framesToAnalyze.length} frames failed`);
      console.warn(`[${analysisId}] Error breakdown:`, 
        frameErrors.reduce((acc, e) => {
          acc[e.type] = (acc[e.type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      );
    }
    
    tracker.endStep("Analyze All Frames", {
      totalFrames: framesToAnalyze.length,
      extractedFrames: frames.length,
      successfulFrames,
      failedFrames,
      successRate: `${Math.round((successfulFrames / framesToAnalyze.length) * 100)}%`,
      samplingRate: `${samplingRate}x`,
      framesSkipped: skippedFrames,
      totalDetections,
      avgAITime: tracker.formatDuration(totalAITime / Math.max(1, successfulFrames)),
      avgUploadTime: tracker.formatDuration(totalUploadTime / Math.max(1, totalDetections)),
      avgDBTime: tracker.formatDuration(totalDBTime / Math.max(1, totalDetections))
    });

    // Clean up temporary frame files
    tracker.startStep("Cleanup Temporary Files");
    await cleanupFrames(frames);
    tracker.endStep("Cleanup Temporary Files");

    // Complete the analysis
    tracker.startStep("Complete Analysis");
    const totalFrames = Math.floor(metadata.duration * metadata.frameRate);
    await storage.completeVideoAnalysis(analysisId, totalFrames, metadata.duration);
    tracker.endStep("Complete Analysis", { totalDetections });

    // Generate AI analysis report
    tracker.startStep("Generate AI Report");
    try {
      const completedAnalysis = await storage.getVideoAnalysisWithVehicles(analysisId);
      if (completedAnalysis && completedAnalysis.vehicles.length > 0) {
        const { AIAnalysisAgent } = await import('./aiAnalysisAgent');
        const aiAnalysisAgent = new AIAnalysisAgent();
        const aiReport = await aiAnalysisAgent.generateComprehensiveReport(completedAnalysis);
        await storage.updateVideoAnalysisAIReport(analysisId, aiReport);
        tracker.endStep("Generate AI Report", { 
          reportLength: aiReport.length,
          vehicleCount: completedAnalysis.vehicles.length 
        });
      } else {
        tracker.endStep("Generate AI Report", { skipped: true, reason: "no vehicles detected" });
      }
    } catch (aiError) {
      console.error(`[${analysisId}] ❌ Error generating AI report:`, aiError);
      tracker.endStep("Generate AI Report", { error: true });
      // Don't fail the entire analysis if AI report generation fails
    }
    
    // Log final performance summary with graceful degradation info
    if (failedFrames > 0) {
      console.log(`[${analysisId}] ⚠️  Video analysis completed with partial success!`);
      console.log(`[${analysisId}] Successfully analyzed: ${successfulFrames}/${framesToAnalyze.length} frames (${Math.round((successfulFrames / framesToAnalyze.length) * 100)}%)`);
      console.log(`[${analysisId}] Failed frames: ${failedFrames}`);
    } else {
      console.log(`[${analysisId}] ✅ Video analysis completed successfully!`);
    }
    tracker.logSummary();
    
    // Save processing metrics to database with partial failure details
    const errorBreakdown = frameErrors.reduce((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const processingMetrics = {
      totalDurationMs: tracker.getTotalElapsed(),
      framesAnalyzed: framesToAnalyze.length,
      framesExtracted: frames.length,
      frameSamplingRate: samplingRate,
      framesSkipped: skippedFrames,
      successfulFrames,
      failedFrames,
      successRate: Math.round((successfulFrames / framesToAnalyze.length) * 100),
      totalDetections,
      avgTimePerFrameMs: Math.round(totalFrameTime / Math.max(1, framesToAnalyze.length)),
      avgAITimeMs: Math.round(totalAITime / Math.max(1, successfulFrames)),
      avgUploadTimeMs: Math.round(totalUploadTime / Math.max(1, totalDetections)),
      avgDBTimeMs: Math.round(totalDBTime / Math.max(1, totalDetections)),
      stepTimings: Object.fromEntries(tracker.getStepTimings()),
      completedAt: new Date().toISOString(),
      // Partial failure metadata for monitoring and debugging
      partialFailure: failedFrames > 0 ? {
        failedFrameCount: failedFrames,
        failedFrameNumbers: frameErrors.map(e => e.frameNumber),
        errorBreakdown,
        errorSamples: frameErrors.slice(0, 5).map(e => ({
          frame: e.frameNumber,
          type: e.type,
          message: e.error.substring(0, 200) // First 200 chars
        }))
      } : null,
      // Analysis timeline for historical review - complete frame-by-frame progress
      analysisTimeline: analysisTimeline.length > 0 ? analysisTimeline : null
    };
    await storage.updateVideoAnalysisMetrics(analysisId, processingMetrics);
    
    // Emit completion event with detailed partial failure info
    const warnings: string[] = [];
    if (failedFrames > 0) {
      warnings.push(`${failedFrames} of ${framesToAnalyze.length} frames failed to process (${Math.round((failedFrames / framesToAnalyze.length) * 100)}%)`);
      
      // Add top error types
      const topErrors = Object.entries(errorBreakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3);
      
      if (topErrors.length > 0) {
        warnings.push(`Most common errors: ${topErrors.map(([type, count]) => `${type} (${count})`).join(', ')}`);
      }
    }
    
    progressBroadcaster.emitComplete(analysisId, {
      totalDetections,
      totalFrames: framesToAnalyze.length,
      extractedFrames: frames.length,
      successfulFrames,
      failedFrames,
      successRate: Math.round((successfulFrames / framesToAnalyze.length) * 100),
      samplingRate: `${samplingRate}x`,
      duration: tracker.getTotalElapsed(),
      avgTimePerFrame: totalFrameTime / Math.max(1, framesToAnalyze.length),
      processingMetrics,
      warnings,
      partialFailure: failedFrames > 0 ? {
        errorBreakdown,
        errorSamples: frameErrors.slice(0, 3).map(e => ({
          frame: e.frameNumber,
          type: e.type,
          message: e.error.substring(0, 150)
        }))
      } : null
    });
    
  } catch (error) {
    const totalElapsed = tracker.getTotalElapsed();
    console.error(`[${analysisId}] ❌ Error processing video after ${tracker.formatDuration(totalElapsed)}:`, error);
    
    // Categorize the error for better user-facing messages
    const categorizedError = categorizeError(error);
    const userMessage = categorizedError.userMessage;
    const errorCategory = categorizedError.category;
    
    // Log detailed error information
    console.error(`[${analysisId}] Error Category: ${errorCategory}`);
    console.error(`[${analysisId}] User Message: ${userMessage}`);
    console.error(`[${analysisId}] Technical Details:`, categorizedError.message);
    
    // Save error details to database for user visibility
    await storage.updateVideoAnalysisStatus(analysisId, "failed", 0, userMessage);
    
    // Emit error event via WebSocket with user-friendly message
    progressBroadcaster.emitError(analysisId, userMessage);
    
    throw categorizedError;
  }
}
