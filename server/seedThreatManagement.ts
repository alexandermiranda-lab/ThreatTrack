import { storage } from "./storage";

// Seed the database with initial threat management data
export async function seedThreatManagement() {
  // Check if already seeded
  const existingThreatTypes = await storage.getAllThreatTypes();
  const existingFeatures = await storage.getAllIntelligenceFeatures();
  const existingConfigs = await storage.getAllAnalysisConfigurations();

  if (existingThreatTypes.length > 0 && existingFeatures.length > 0 && existingConfigs.length > 0) {
    console.log("Threat management data already seeded");
    return;
  }

  console.log("Seeding threat management data...");

  // Seed Threat Types
  if (existingThreatTypes.length === 0) {
    await storage.createThreatType({
      name: "critical_threat",
      displayName: "Critical",
      description: "Immediate security threat requiring urgent attention. Vehicle appears 5+ times or exhibits following patterns.",
      severity: "critical",
      color: "#ef4444", // red-500
      icon: "AlertTriangle",
      isActive: true,
      sortOrder: 1,
    });

    await storage.createThreatType({
      name: "high_threat",
      displayName: "High",
      description: "Significant threat requiring investigation. Vehicle appears 3-4 times with suspicious patterns.",
      severity: "high",
      color: "#f97316", // orange-500
      icon: "AlertOctagon",
      isActive: true,
      sortOrder: 2,
    });

    await storage.createThreatType({
      name: "medium_threat",
      displayName: "Medium",
      description: "Moderate concern. Vehicle appears 2 times without clear suspicious behavior patterns.",
      severity: "medium",
      color: "#eab308", // yellow-500
      icon: "AlertCircle",
      isActive: true,
      sortOrder: 3,
    });

    await storage.createThreatType({
      name: "low_threat",
      displayName: "Low",
      description: "Minimal concern. Single vehicle appearance with no suspicious indicators.",
      severity: "low",
      color: "#3b82f6", // blue-500
      icon: "Info",
      isActive: true,
      sortOrder: 4,
    });

    await storage.createThreatType({
      name: "no_threat",
      displayName: "No Threat",
      description: "No threat detected. Normal vehicle activity without any suspicious patterns.",
      severity: "none",
      color: "#22c55e", // green-500
      icon: "CheckCircle",
      isActive: true,
      sortOrder: 5,
    });

    console.log("Threat types seeded successfully!");
  }

  // Seed Intelligence Features
  if (existingFeatures.length === 0) {
    await storage.createIntelligenceFeature({
      name: "vehicle_detection",
      displayName: "Vehicle Detection",
      description: "AI-powered detection of vehicles in video frames using GPT-4 Vision",
      category: "detection",
      isActive: true,
      sortOrder: 1,
    });

    await storage.createIntelligenceFeature({
      name: "license_plate_recognition",
      displayName: "License Plate Recognition",
      description: "Optical character recognition for license plates with state identification",
      category: "detection",
      isActive: true,
      sortOrder: 2,
    });

    await storage.createIntelligenceFeature({
      name: "vehicle_classification",
      displayName: "Vehicle Classification",
      description: "Identify vehicle type, make, model, and color using AI analysis",
      category: "classification",
      isActive: true,
      sortOrder: 3,
    });

    await storage.createIntelligenceFeature({
      name: "frequency_pattern_analysis",
      displayName: "Frequency Pattern Analysis",
      description: "Detect high-frequency vehicle appearances indicating surveillance behavior",
      category: "behavioral",
      isActive: true,
      sortOrder: 4,
    });

    await storage.createIntelligenceFeature({
      name: "following_pattern_detection",
      displayName: "Following Pattern Detection",
      description: "Identify vehicles appearing in consecutive or near-consecutive frames",
      category: "behavioral",
      isActive: true,
      sortOrder: 5,
    });

    await storage.createIntelligenceFeature({
      name: "temporal_pattern_analysis",
      displayName: "Temporal Pattern Analysis",
      description: "Analyze time intervals between appearances to detect surveillance patterns",
      category: "behavioral",
      isActive: true,
      sortOrder: 6,
    });

    await storage.createIntelligenceFeature({
      name: "confidence_scoring",
      displayName: "Confidence Scoring",
      description: "Assign confidence scores to detections for reliability assessment",
      category: "quality",
      isActive: true,
      sortOrder: 7,
    });

    await storage.createIntelligenceFeature({
      name: "threat_level_classification",
      displayName: "Threat Level Classification",
      description: "Automatically classify threat levels based on behavioral patterns",
      category: "analysis",
      isActive: true,
      sortOrder: 8,
    });

    console.log("Intelligence features seeded successfully!");
  }

  // Seed Analysis Configurations
  if (existingConfigs.length === 0) {
    await storage.createAnalysisConfiguration({
      name: "default_configuration",
      description: "Standard analysis settings optimized for general surveillance footage",
      config: JSON.stringify({
        frameExtractionInterval: 2, // Extract frame every 2 seconds
        maxFrames: 30, // Maximum 30 frames per video
        minConfidenceThreshold: 0.6, // Minimum 60% confidence for detections
        threatThresholds: {
          critical: {
            minAppearances: 5,
            followingPatternWeight: 2.0,
            temporalPatternWeight: 1.5,
          },
          high: {
            minAppearances: 3,
            followingPatternWeight: 1.5,
            temporalPatternWeight: 1.2,
          },
          medium: {
            minAppearances: 2,
            followingPatternWeight: 1.0,
            temporalPatternWeight: 1.0,
          },
        },
        enabledFeatures: {
          vehicleDetection: true,
          licensePlateRecognition: true,
          vehicleClassification: true,
          frequencyAnalysis: true,
          followingPatterns: true,
          temporalAnalysis: true,
        },
      }),
      isDefault: true,
    });

    await storage.createAnalysisConfiguration({
      name: "high_sensitivity",
      description: "Increased sensitivity for detecting potential threats in high-security environments",
      config: JSON.stringify({
        frameExtractionInterval: 1, // Extract frame every 1 second for more detail
        maxFrames: 60,
        minConfidenceThreshold: 0.5, // Lower threshold to catch more detections
        threatThresholds: {
          critical: {
            minAppearances: 3, // Lower threshold
            followingPatternWeight: 2.5,
            temporalPatternWeight: 2.0,
          },
          high: {
            minAppearances: 2,
            followingPatternWeight: 2.0,
            temporalPatternWeight: 1.5,
          },
          medium: {
            minAppearances: 1,
            followingPatternWeight: 1.5,
            temporalPatternWeight: 1.2,
          },
        },
        enabledFeatures: {
          vehicleDetection: true,
          licensePlateRecognition: true,
          vehicleClassification: true,
          frequencyAnalysis: true,
          followingPatterns: true,
          temporalAnalysis: true,
        },
      }),
      isDefault: false,
    });

    await storage.createAnalysisConfiguration({
      name: "performance_optimized",
      description: "Faster processing with reduced frame analysis for large video files",
      config: JSON.stringify({
        frameExtractionInterval: 5, // Extract frame every 5 seconds
        maxFrames: 15,
        minConfidenceThreshold: 0.7, // Higher threshold for faster processing
        threatThresholds: {
          critical: {
            minAppearances: 7,
            followingPatternWeight: 1.5,
            temporalPatternWeight: 1.0,
          },
          high: {
            minAppearances: 5,
            followingPatternWeight: 1.2,
            temporalPatternWeight: 1.0,
          },
          medium: {
            minAppearances: 3,
            followingPatternWeight: 1.0,
            temporalPatternWeight: 0.8,
          },
        },
        enabledFeatures: {
          vehicleDetection: true,
          licensePlateRecognition: true,
          vehicleClassification: false, // Disabled for performance
          frequencyAnalysis: true,
          followingPatterns: true,
          temporalAnalysis: false, // Disabled for performance
        },
      }),
      isDefault: false,
    });

    console.log("Analysis configurations seeded successfully!");
  }

  console.log("Threat management data seeded successfully!");
}
