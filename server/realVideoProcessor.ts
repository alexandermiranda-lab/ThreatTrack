import { storage } from "./storage";
import type { InsertDetectedVehicle, InsertLicensePlate } from "@shared/schema";
import { extractFrames, cleanupFrames, getVideoMetadata } from "./frameExtractor";
import { analyzeFrameForVehicles } from "./aiVisionAnalyzer";
import { uploadObject } from "./objectStorage";
import { drawBoundingBox } from "./imageAnnotator";
import path from 'path';

/**
 * Process a video file using real AI vision analysis
 * Extracts frames, analyzes each with GPT-4 Vision, and stores results
 */
export async function processVideoWithAI(analysisId: string, videoPath: string) {
  try {
    console.log(`[${analysisId}] Starting AI-powered video analysis`);
    
    // Update status to processing
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 5);

    // Get video metadata
    console.log(`[${analysisId}] Extracting video metadata...`);
    const metadata = await getVideoMetadata(videoPath);
    console.log(`[${analysisId}] Video metadata:`, metadata);

    // Extract frames from video
    console.log(`[${analysisId}] Extracting frames from video...`);
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 15);
    
    const frames = await extractFrames(videoPath, {
      interval: 2, // Extract frame every 2 seconds
      maxFrames: 30, // Maximum 30 frames (1 minute of footage at 2s intervals)
    });
    
    console.log(`[${analysisId}] Extracted ${frames.length} frames`);
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 25);

    if (frames.length === 0) {
      throw new Error('No frames could be extracted from video');
    }

    // Analyze each frame with AI
    let totalDetections = 0;
    const frameProgressIncrement = 60 / frames.length; // 60% progress for frame analysis

    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      console.log(`[${analysisId}] Analyzing frame ${i + 1}/${frames.length} at ${frame.timestamp}s...`);

      try {
        // Analyze frame with GPT-4 Vision
        const detections = await analyzeFrameForVehicles(frame.imageBuffer);
        console.log(`[${analysisId}] Found ${detections.length} vehicles in frame ${i + 1}`);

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
          const thumbnailFilename = `thumbnails/${analysisId}-frame${frame.frameNumber}-${Date.now()}.jpg`;
          const thumbnailUrl = await uploadObject(thumbnailFilename, annotatedFrame, 'image/jpeg');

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

          const vehicle = await storage.createDetectedVehicle(vehicleData);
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
            console.log(`[${analysisId}] Detected plate: ${plateData.plateNumber}`);
          }
        }
      } catch (frameError) {
        console.error(`[${analysisId}] Error analyzing frame ${i + 1}:`, frameError);
        // Continue with next frame
      }

      // Update progress
      const progress = Math.min(95, 25 + Math.floor((i + 1) * frameProgressIncrement));
      await storage.updateVideoAnalysisStatus(analysisId, "processing", progress);
    }

    // Clean up temporary frame files
    console.log(`[${analysisId}] Cleaning up temporary files...`);
    await cleanupFrames(frames);

    // Complete the analysis
    const totalFrames = Math.floor(metadata.duration * metadata.frameRate);
    await storage.completeVideoAnalysis(analysisId, totalFrames, metadata.duration);

    console.log(`[${analysisId}] Video analysis completed. Total detections: ${totalDetections}`);

    // Generate AI analysis report
    console.log(`[${analysisId}] Generating AI analysis report...`);
    try {
      const completedAnalysis = await storage.getVideoAnalysisWithVehicles(analysisId);
      if (completedAnalysis && completedAnalysis.vehicles.length > 0) {
        const { AIAnalysisAgent } = await import('./aiAnalysisAgent');
        const aiAnalysisAgent = new AIAnalysisAgent();
        const aiReport = await aiAnalysisAgent.generateComprehensiveReport(completedAnalysis);
        await storage.updateVideoAnalysisAIReport(analysisId, aiReport);
        console.log(`[${analysisId}] AI analysis report generated successfully`);
      } else {
        console.log(`[${analysisId}] Skipping AI report generation - no vehicles detected`);
      }
    } catch (aiError) {
      console.error(`[${analysisId}] Error generating AI report:`, aiError);
      // Don't fail the entire analysis if AI report generation fails
    }
  } catch (error) {
    console.error(`[${analysisId}] Error processing video:`, error);
    await storage.updateVideoAnalysisStatus(analysisId, "failed", 0);
    throw error;
  }
}
