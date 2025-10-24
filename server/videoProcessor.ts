import { storage } from "./storage";
import type { InsertDetectedVehicle, InsertLicensePlate } from "@shared/schema";
import { aiAnalysisAgent } from "./aiAnalysisAgent";

// Simulated video processing for MVP
// In production, this would use actual ML models like YOLO for vehicle detection
// and OCR models for license plate recognition

const VEHICLE_TYPES = ["sedan", "suv", "truck", "van", "coupe", "hatchback"];
const VEHICLE_MODELS = [
  "Toyota Camry",
  "Honda Accord",
  "Ford F-150",
  "Chevrolet Silverado",
  "Tesla Model 3",
  "BMW 3 Series",
  "Mercedes C-Class",
  "Jeep Wrangler",
  "Honda CR-V",
  "Toyota RAV4",
];
const VEHICLE_COLORS = ["black", "white", "silver", "gray", "blue", "red", "green"];
const US_STATES = ["CA", "TX", "FL", "NY", "PA", "IL", "OH", "GA", "NC", "MI"];

// Generate realistic license plate
function generateLicensePlate(state: string): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const numbers = "0123456789";
  
  // Format: ABC1234 (common format)
  let plate = "";
  for (let i = 0; i < 3; i++) {
    plate += letters.charAt(Math.floor(Math.random() * letters.length));
  }
  for (let i = 0; i < 4; i++) {
    plate += numbers.charAt(Math.floor(Math.random() * numbers.length));
  }
  
  return plate;
}

// Simulate frame extraction and analysis
export async function processVideo(analysisId: string, videoUrl: string) {
  try {
    // Simulate video metadata
    const duration = 60 + Math.random() * 240; // 60-300 seconds
    const frameRate = 30; // fps
    const totalFrames = Math.floor(duration * frameRate);
    const sampleInterval = 30; // Sample every 30 frames (1 second)
    const framesToAnalyze = Math.floor(totalFrames / sampleInterval);

    // Update progress: processing started
    await storage.updateVideoAnalysisStatus(analysisId, "processing", 10);

    // Simulate some delay for "frame extraction"
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate detections
    const detectionCount = 5 + Math.floor(Math.random() * 25); // 5-30 vehicles
    const platePool: string[] = []; // Pool of plates to create repetitions

    // Create some recurring plates for threat simulation
    for (let i = 0; i < 5; i++) {
      const state = US_STATES[Math.floor(Math.random() * US_STATES.length)];
      platePool.push(generateLicensePlate(state));
    }

    for (let i = 0; i < detectionCount; i++) {
      const frameNumber = Math.floor(Math.random() * totalFrames);
      const timestamp = (frameNumber / frameRate);
      
      const vehicleType = VEHICLE_TYPES[Math.floor(Math.random() * VEHICLE_TYPES.length)];
      const vehicleModel = VEHICLE_MODELS[Math.floor(Math.random() * VEHICLE_MODELS.length)];
      const color = VEHICLE_COLORS[Math.floor(Math.random() * VEHICLE_COLORS.length)];
      const confidence = 0.65 + Math.random() * 0.34; // 0.65 - 0.99

      // Generate realistic placeholder thumbnail URL
      // In production, this would be actual frame captures from the video
      // Using picsum.photos with a seed based on vehicle characteristics for consistent images
      const seed = `${vehicleType}-${vehicleModel}-${i}`.replace(/\s/g, '-').toLowerCase();
      const thumbnailUrl = `https://picsum.photos/seed/${seed}/640/360`;

      const vehicleData: InsertDetectedVehicle = {
        analysisId,
        frameNumber,
        timestamp,
        vehicleType,
        vehicleModel,
        color,
        confidence,
        thumbnailUrl,
        boundingBox: {
          x: Math.floor(Math.random() * 800),
          y: Math.floor(Math.random() * 600),
          width: 200 + Math.floor(Math.random() * 200),
          height: 150 + Math.floor(Math.random() * 150),
        },
      };

      const vehicle = await storage.createDetectedVehicle(vehicleData);

      // 70% chance of having a license plate
      if (Math.random() < 0.7) {
        const state = US_STATES[Math.floor(Math.random() * US_STATES.length)];
        let plateNumber: string;
        
        // 40% chance to reuse an existing plate (creates threat patterns)
        if (Math.random() < 0.4 && platePool.length > 0) {
          plateNumber = platePool[Math.floor(Math.random() * platePool.length)];
        } else {
          plateNumber = generateLicensePlate(state);
          // Sometimes add to pool for potential reuse
          if (Math.random() < 0.3) {
            platePool.push(plateNumber);
          }
        }

        const plateData: InsertLicensePlate = {
          vehicleId: vehicle.id,
          plateNumber,
          state,
          confidence: 0.6 + Math.random() * 0.39, // 0.6 - 0.99
        };

        await storage.createLicensePlate(plateData);
      }

      // Update progress
      const progress = 10 + Math.floor((i / detectionCount) * 80);
      await storage.updateVideoAnalysisStatus(analysisId, "processing", progress);

      // Small delay to simulate processing time
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    // Complete the analysis
    await storage.completeVideoAnalysis(analysisId, totalFrames, duration);

    console.log(`Video analysis completed: ${analysisId}`);
    
    // Generate AI-powered comprehensive analysis report
    console.log(`Generating AI analysis report for: ${analysisId}`);
    try {
      const completedAnalysis = await storage.getVideoAnalysisWithVehicles(analysisId);
      if (completedAnalysis) {
        const aiReport = await aiAnalysisAgent.generateComprehensiveReport(completedAnalysis);
        await storage.updateVideoAnalysisAIReport(analysisId, aiReport);
        console.log(`AI analysis report generated for: ${analysisId}`);
      }
    } catch (aiError) {
      console.error(`Error generating AI report for ${analysisId}:`, aiError);
      // Don't fail the entire analysis if AI report generation fails
    }
  } catch (error) {
    console.error("Error processing video:", error);
    await storage.updateVideoAnalysisStatus(analysisId, "failed", 0);
  }
}
