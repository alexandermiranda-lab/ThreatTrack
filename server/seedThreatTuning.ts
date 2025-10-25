import { storage } from "./storage";

export async function seedThreatTuning() {
  console.log("[ThreatTuning] Seeding default tuning configurations...");

  const threatTypes = await storage.getAllThreatTypes();
  const existingConfigs = await storage.getAllThreatTypeTuningConfigs();

  if (existingConfigs.length > 0) {
    console.log("[ThreatTuning] Tuning configurations already exist, skipping seed");
    return;
  }

  // Create default tuning configs based on severity constraints
  for (const threatType of threatTypes) {
    let tuningConfig;

    switch (threatType.severity) {
      case "critical":
        tuningConfig = {
          threatTypeId: threatType.id,
          minAppearances: 5, // 5+ appearances
          maxAppearances: null, // unlimited (within constraint range)
          temporalWindowHours: 24, // within 24 hours
          patternSensitivity: 0.7, // high sensitivity
          requireFollowingPattern: true, // must show following
          requireSurveillancePattern: true, // must show surveillance
          minConfidenceScore: 0.7, // high confidence required
          geofenceEnabled: false,
          geofenceRadius: null,
          isActive: true,
          notes: "Critical threats require multiple appearances with clear following and surveillance patterns",
        };
        break;

      case "high":
        tuningConfig = {
          threatTypeId: threatType.id,
          minAppearances: 3, // 3 appearances
          maxAppearances: 10, // within 5-20 constraint range
          temporalWindowHours: 24,
          patternSensitivity: 0.6,
          requireFollowingPattern: false,
          requireSurveillancePattern: true, // must show surveillance
          minConfidenceScore: 0.6,
          geofenceEnabled: false,
          geofenceRadius: null,
          isActive: true,
          notes: "High threats require multiple appearances with surveillance patterns",
        };
        break;

      case "medium":
        tuningConfig = {
          threatTypeId: threatType.id,
          minAppearances: 2, // 2 appearances
          maxAppearances: 5, // within 3-10 constraint range
          temporalWindowHours: 48,
          patternSensitivity: 0.5,
          requireFollowingPattern: false,
          requireSurveillancePattern: false,
          minConfidenceScore: 0.5,
          geofenceEnabled: false,
          geofenceRadius: null,
          isActive: true,
          notes: "Medium threats detected with 2 appearances without clear patterns",
        };
        break;

      case "low":
        tuningConfig = {
          threatTypeId: threatType.id,
          minAppearances: 1, // single appearance
          maxAppearances: 2, // within 1-5 constraint range
          temporalWindowHours: 72,
          patternSensitivity: 0.4,
          requireFollowingPattern: false,
          requireSurveillancePattern: false,
          minConfidenceScore: 0.4,
          geofenceEnabled: false,
          geofenceRadius: null,
          isActive: true,
          notes: "Low threats detected from single appearance",
        };
        break;

      case "none":
        tuningConfig = {
          threatTypeId: threatType.id,
          minAppearances: 1,
          maxAppearances: 1,
          temporalWindowHours: 168, // 7 days
          patternSensitivity: 0.3,
          requireFollowingPattern: false,
          requireSurveillancePattern: false,
          minConfidenceScore: 0.3,
          geofenceEnabled: false,
          geofenceRadius: null,
          isActive: true,
          notes: "No threat - normal vehicle activity",
        };
        break;

      default:
        console.log(`[ThreatTuning] Unknown severity: ${threatType.severity}`);
        continue;
    }

    await storage.createThreatTypeTuningConfig(tuningConfig);
    console.log(`[ThreatTuning] Created tuning config for ${threatType.displayName} (${threatType.severity})`);
  }

  console.log("[ThreatTuning] Threat tuning configurations seeded successfully!");
}
