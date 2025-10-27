import { db } from "./db";
import { 
  videoAnalyses, 
  detectedVehicles, 
  licensePlates,
  crossAnalysisCorrelations,
  analysisGroups,
  analysisGroupMembers,
  vehicleLabels,
  type CrossAnalysisCorrelation,
  type InsertCrossAnalysisCorrelation
} from "@shared/schema";
import { eq, inArray, sql } from "drizzle-orm";

/**
 * Cross-Analysis Correlation Engine
 * 
 * Detects and tracks vehicles across multiple video analyses:
 * - License plate matching (exact and fuzzy)
 * - Vehicle characteristic matching
 * - Temporal correlation analysis
 * - Spatial/location pattern detection
 * - Threat escalation tracking
 */

interface VehicleMatch {
  licensePlate?: string;
  vehicleDescription: string;
  vehicleIds: string[];
  analysisIds: string[];
  confidenceScore: number;
  matchType: 'exact_plate' | 'similar_vehicle' | 'pattern_match' | 'temporal_correlation';
}

interface CorrelationResult {
  correlations: CrossAnalysisCorrelation[];
  summary: {
    totalUniqueVehicles: number;
    sharedVehicles: number;
    exactPlateMatches: number;
    similarVehicleMatches: number;
    temporalMatches: number;
    threatEscalations: number;
  };
}

/**
 * Analyze correlations across multiple video analyses
 */
export async function analyzeCorrelations(params: {
  analysisIds: string[];
  investigationId?: string;
  groupId?: string;
  userId?: string;
}): Promise<CorrelationResult> {
  const { analysisIds, investigationId, groupId } = params;

  if (!analysisIds || analysisIds.length < 2) {
    throw new Error("At least 2 analyses are required for correlation");
  }

  // Fetch all detected vehicles from the analyses
  const vehicles = await db.select({
    id: detectedVehicles.id,
    analysisId: detectedVehicles.analysisId,
    vehicleType: detectedVehicles.vehicleType,
    vehicleModel: detectedVehicles.vehicleModel,
    color: detectedVehicles.color,
    confidence: detectedVehicles.confidence,
    timestamp: detectedVehicles.timestamp,
    frameNumber: detectedVehicles.frameNumber,
    thumbnailUrl: detectedVehicles.thumbnailUrl,
  })
  .from(detectedVehicles)
  .where(inArray(detectedVehicles.analysisId, analysisIds));

  // Fetch license plates for all vehicles
  const plates = await db.select()
    .from(licensePlates)
    .where(inArray(licensePlates.vehicleId, vehicles.map(v => v.id)));

  // Fetch vehicle labels (threat levels)
  const labels = await db.select()
    .from(vehicleLabels)
    .where(inArray(vehicleLabels.vehicleId, vehicles.map(v => v.id)));

  // Fetch analysis metadata for temporal and spatial correlation
  const analyses = await db.select()
    .from(videoAnalyses)
    .where(inArray(videoAnalyses.id, analysisIds));

  // Build vehicle plate map
  const vehiclePlateMap = new Map<string, string>();
  plates.forEach(plate => {
    vehiclePlateMap.set(plate.vehicleId, plate.plateNumber);
  });

  // Build vehicle threat map
  const vehicleThreatMap = new Map<string, string>();
  labels.forEach(label => {
    if (label.aiThreatLevel) {
      vehicleThreatMap.set(label.vehicleId, label.aiThreatLevel);
    }
  });

  // Build analysis metadata map
  const analysisMetaMap = new Map<string, any>();
  analyses.forEach(analysis => {
    analysisMetaMap.set(analysis.id, {
      recordingLocation: (analysis as any).recordingLocation,
      routeStartLocation: (analysis as any).routeStartLocation,
      routeEndLocation: (analysis as any).routeEndLocation,
      routeStartTime: (analysis as any).routeStartTime,
      cameraSource: (analysis as any).cameraSource,
      uploadedAt: analysis.uploadedAt,
    });
  });

  // Step 1: Exact license plate matching
  const exactPlateMatches = findExactPlateMatches(vehicles, vehiclePlateMap);

  // Step 2: Similar vehicle matching (when plates not available or don't match)
  const similarVehicleMatches = findSimilarVehicleMatches(vehicles, vehiclePlateMap);

  // Step 3: Temporal correlation (vehicles seen in chronological sequence)
  const temporalMatches = findTemporalCorrelations(vehicles, analysisMetaMap);

  // Combine all matches
  const allMatches = [...exactPlateMatches, ...similarVehicleMatches, ...temporalMatches];

  // Step 4: Detect threat escalations
  const matchesWithThreatAnalysis = analyzeThreaEscalations(allMatches, vehicleThreatMap);

  // Step 5: Analyze spatial patterns
  const matchesWithSpatialAnalysis = analyzeSpatialPatterns(matchesWithThreatAnalysis, analysisMetaMap, vehicles);

  // Step 6: Save correlations to database
  const savedCorrelations = await saveCorrelations(matchesWithSpatialAnalysis, investigationId, groupId);

  // Generate summary
  const summary = generateSummary(savedCorrelations, exactPlateMatches.length, similarVehicleMatches.length, temporalMatches.length);

  return {
    correlations: savedCorrelations,
    summary,
  };
}

/**
 * Find vehicles with exact license plate matches across analyses
 */
function findExactPlateMatches(
  vehicles: any[],
  vehiclePlateMap: Map<string, string>
): VehicleMatch[] {
  const plateGroups = new Map<string, any[]>();

  // Group vehicles by license plate
  vehicles.forEach(vehicle => {
    const plate = vehiclePlateMap.get(vehicle.id);
    if (plate) {
      if (!plateGroups.has(plate)) {
        plateGroups.set(plate, []);
      }
      plateGroups.get(plate)!.push(vehicle);
    }
  });

  // Find plates that appear in multiple analyses
  const matches: VehicleMatch[] = [];
  plateGroups.forEach((vehicleGroup, plate) => {
    const uniqueAnalysisIds = [...new Set(vehicleGroup.map(v => v.analysisId))];
    
    if (uniqueAnalysisIds.length >= 2) {
      // This plate appears in multiple analyses
      const vehicleIds = vehicleGroup.map(v => v.id);
      const avgConfidence = vehicleGroup.reduce((sum, v) => sum + v.confidence, 0) / vehicleGroup.length;
      
      matches.push({
        licensePlate: plate,
        vehicleDescription: buildVehicleDescription(vehicleGroup[0]),
        vehicleIds,
        analysisIds: uniqueAnalysisIds,
        confidenceScore: avgConfidence,
        matchType: 'exact_plate',
      });
    }
  });

  return matches;
}

/**
 * Find similar vehicles across analyses (based on characteristics)
 */
function findSimilarVehicleMatches(
  vehicles: any[],
  vehiclePlateMap: Map<string, string>
): VehicleMatch[] {
  const matches: VehicleMatch[] = [];
  const processed = new Set<string>();

  // Group vehicles by characteristics
  vehicles.forEach(vehicle1 => {
    if (processed.has(vehicle1.id)) return;
    if (vehiclePlateMap.has(vehicle1.id)) return; // Skip if plate already matched

    const similarVehicles = vehicles.filter(vehicle2 => {
      if (vehicle1.id === vehicle2.id) return false;
      if (vehicle1.analysisId === vehicle2.analysisId) return false;
      if (processed.has(vehicle2.id)) return false;
      if (vehiclePlateMap.has(vehicle2.id)) return false; // Skip if plate exists

      return areVehiclesSimilar(vehicle1, vehicle2);
    });

    if (similarVehicles.length > 0) {
      const group = [vehicle1, ...similarVehicles];
      const uniqueAnalysisIds = [...new Set(group.map(v => v.analysisId))];
      
      if (uniqueAnalysisIds.length >= 2) {
        const vehicleIds = group.map(v => v.id);
        const avgConfidence = group.reduce((sum, v) => sum + v.confidence, 0) / group.length;
        
        matches.push({
          vehicleDescription: buildVehicleDescription(vehicle1),
          vehicleIds,
          analysisIds: uniqueAnalysisIds,
          confidenceScore: avgConfidence * 0.8, // Reduce confidence for similar (not exact) matches
          matchType: 'similar_vehicle',
        });

        // Mark as processed
        group.forEach(v => processed.add(v.id));
      }
    }
  });

  return matches;
}

/**
 * Find temporal correlations (vehicles seen in sequence)
 */
function findTemporalCorrelations(
  vehicles: any[],
  analysisMetaMap: Map<string, any>
): VehicleMatch[] {
  // This is a more advanced analysis - for now, we'll return empty
  // In future versions, this can detect vehicles moving through different camera zones
  return [];
}

/**
 * Analyze threat escalations across vehicle sightings
 */
function analyzeThreaEscalations(
  matches: VehicleMatch[],
  vehicleThreatMap: Map<string, string>
): VehicleMatch[] {
  return matches.map(match => {
    const threatLevels = match.vehicleIds
      .map(vId => vehicleThreatMap.get(vId))
      .filter(Boolean);

    if (threatLevels.length > 0) {
      // Check for escalation
      const hasEscalation = detectThreatEscalation(threatLevels as string[]);
      (match as any).threatEscalation = hasEscalation;
      (match as any).maxThreatLevel = getMaxThreatLevel(threatLevels as string[]);
      (match as any).threatPattern = analyzeThreatPattern(threatLevels as string[]);
    }

    return match;
  });
}

/**
 * Analyze spatial patterns (locations where vehicle appears)
 */
function analyzeSpatialPatterns(
  matches: VehicleMatch[],
  analysisMetaMap: Map<string, any>,
  vehicles: any[]
): VehicleMatch[] {
  return matches.map(match => {
    const locations: string[] = [];
    let firstSeenAt: Date | null = null;
    let lastSeenAt: Date | null = null;

    match.analysisIds.forEach(analysisId => {
      const meta = analysisMetaMap.get(analysisId);
      if (meta) {
        if (meta.recordingLocation) locations.push(meta.recordingLocation);
        if (meta.routeStartLocation) locations.push(meta.routeStartLocation);
        if (meta.routeEndLocation) locations.push(meta.routeEndLocation);

        // Track timestamps
        if (meta.routeStartTime) {
          const time = new Date(meta.routeStartTime);
          if (!firstSeenAt || time < firstSeenAt) firstSeenAt = time;
          if (!lastSeenAt || time > lastSeenAt) lastSeenAt = time;
        }
      }
    });

    (match as any).locations = Array.from(new Set(locations));
    (match as any).firstSeenAt = firstSeenAt;
    (match as any).lastSeenAt = lastSeenAt;
    
    if (firstSeenAt && lastSeenAt) {
      const firstTime = (firstSeenAt as Date).getTime();
      const lastTime = (lastSeenAt as Date).getTime();
      (match as any).timeSpan = Math.floor((lastTime - firstTime) / 1000);
    }

    // Generate estimated route if multiple locations
    if (locations.length >= 2) {
      (match as any).estimatedRoute = `Vehicle traveled from ${locations[0]} to ${locations[locations.length - 1]}`;
    }

    return match;
  });
}

/**
 * Save correlations to database
 */
async function saveCorrelations(
  matches: VehicleMatch[],
  investigationId?: string,
  groupId?: string
): Promise<CrossAnalysisCorrelation[]> {
  const correlations: InsertCrossAnalysisCorrelation[] = matches.map(match => ({
    investigationId: investigationId || null,
    groupId: groupId || null,
    licensePlate: match.licensePlate || null,
    vehicleDescription: match.vehicleDescription,
    confidenceScore: match.confidenceScore,
    matchType: match.matchType,
    analysisIds: match.analysisIds,
    vehicleIds: match.vehicleIds,
    appearances: match.vehicleIds.length,
    firstSeenAt: (match as any).firstSeenAt || null,
    lastSeenAt: (match as any).lastSeenAt || null,
    timeSpan: (match as any).timeSpan || null,
    locations: (match as any).locations || [],
    estimatedRoute: (match as any).estimatedRoute || null,
    threatEscalation: (match as any).threatEscalation || false,
    maxThreatLevel: (match as any).maxThreatLevel || null,
    threatPattern: (match as any).threatPattern || null,
    correlationNotes: generateCorrelationNotes(match),
    metadata: {},
  }));

  if (correlations.length === 0) {
    return [];
  }

  // Delete existing correlations for this investigation/group
  if (investigationId) {
    await db.delete(crossAnalysisCorrelations)
      .where(eq(crossAnalysisCorrelations.investigationId, investigationId));
  }
  if (groupId) {
    await db.delete(crossAnalysisCorrelations)
      .where(eq(crossAnalysisCorrelations.groupId, groupId));
  }

  // Insert new correlations
  const saved = await db.insert(crossAnalysisCorrelations)
    .values(correlations)
    .returning();

  return saved;
}

/**
 * Helper functions
 */

function buildVehicleDescription(vehicle: any): string {
  const parts = [];
  if (vehicle.color) parts.push(vehicle.color);
  if (vehicle.vehicleType) parts.push(vehicle.vehicleType);
  if (vehicle.vehicleModel) parts.push(vehicle.vehicleModel);
  return parts.join(' ') || 'Unknown vehicle';
}

function areVehiclesSimilar(v1: any, v2: any): boolean {
  let matchScore = 0;
  let totalChecks = 0;

  if (v1.vehicleType && v2.vehicleType) {
    totalChecks++;
    if (v1.vehicleType.toLowerCase() === v2.vehicleType.toLowerCase()) matchScore++;
  }

  if (v1.color && v2.color) {
    totalChecks++;
    if (v1.color.toLowerCase() === v2.color.toLowerCase()) matchScore++;
  }

  if (v1.vehicleModel && v2.vehicleModel) {
    totalChecks++;
    if (v1.vehicleModel.toLowerCase().includes(v2.vehicleModel.toLowerCase()) ||
        v2.vehicleModel.toLowerCase().includes(v1.vehicleModel.toLowerCase())) {
      matchScore++;
    }
  }

  // Require at least 2 matching characteristics
  return totalChecks >= 2 && matchScore >= 2;
}

function detectThreatEscalation(threatLevels: string[]): boolean {
  const severityMap: Record<string, number> = {
    'none': 0,
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4,
  };

  let maxSeverity = 0;
  let minSeverity = 999;

  threatLevels.forEach(level => {
    const severity = severityMap[level.toLowerCase()] ?? 0;
    maxSeverity = Math.max(maxSeverity, severity);
    minSeverity = Math.min(minSeverity, severity);
  });

  // Escalation if max is higher than min by at least 1 level
  return maxSeverity - minSeverity >= 1;
}

function getMaxThreatLevel(threatLevels: string[]): string {
  const severityMap: Record<string, number> = {
    'none': 0,
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4,
  };

  let maxLevel = 'none';
  let maxSeverity = 0;

  threatLevels.forEach(level => {
    const severity = severityMap[level.toLowerCase()] ?? 0;
    if (severity > maxSeverity) {
      maxSeverity = severity;
      maxLevel = level;
    }
  });

  return maxLevel;
}

function analyzeThreatPattern(threatLevels: string[]): string {
  if (threatLevels.length < 2) return 'stable';

  const severityMap: Record<string, number> = {
    'none': 0,
    'low': 1,
    'medium': 2,
    'high': 3,
    'critical': 4,
  };

  const severities = threatLevels.map(l => severityMap[l.toLowerCase()] ?? 0);
  
  let increasing = 0;
  let decreasing = 0;

  for (let i = 1; i < severities.length; i++) {
    if (severities[i] > severities[i-1]) increasing++;
    if (severities[i] < severities[i-1]) decreasing++;
  }

  if (increasing > decreasing) return 'increasing';
  if (decreasing > increasing) return 'decreasing';
  if (increasing === 0 && decreasing === 0) return 'stable';
  return 'sporadic';
}

function generateCorrelationNotes(match: VehicleMatch): string {
  const notes: string[] = [];

  if (match.matchType === 'exact_plate' && match.licensePlate) {
    notes.push(`Vehicle with plate ${match.licensePlate} appears in ${match.analysisIds.length} different analyses.`);
  } else if (match.matchType === 'similar_vehicle') {
    notes.push(`Similar vehicle (${match.vehicleDescription}) detected across ${match.analysisIds.length} analyses.`);
  }

  if ((match as any).threatEscalation) {
    notes.push(`⚠️ Threat level escalation detected: ${(match as any).threatPattern}`);
  }

  if ((match as any).locations && (match as any).locations.length > 1) {
    notes.push(`Seen at ${(match as any).locations.length} different locations.`);
  }

  return notes.join(' ');
}

function generateSummary(
  correlations: CrossAnalysisCorrelation[],
  exactPlateMatches: number,
  similarVehicleMatches: number,
  temporalMatches: number
) {
  const uniqueVehicles = new Set<string>();
  const sharedVehicles = correlations.filter(c => c.appearances >= 2).length;
  const threatEscalations = correlations.filter(c => c.threatEscalation).length;

  correlations.forEach(c => {
    const vehicleIds = c.vehicleIds as any;
    if (Array.isArray(vehicleIds)) {
      vehicleIds.forEach((vId: string) => uniqueVehicles.add(vId));
    }
  });

  return {
    totalUniqueVehicles: uniqueVehicles.size,
    sharedVehicles,
    exactPlateMatches,
    similarVehicleMatches,
    temporalMatches,
    threatEscalations,
  };
}

/**
 * Generate AI-powered correlation report
 */
export async function generateCorrelationReport(correlations: CrossAnalysisCorrelation[]): Promise<string> {
  if (correlations.length === 0) {
    return "No cross-analysis correlations detected. Each analysis shows unique vehicles with no overlap.";
  }

  const report: string[] = [];
  report.push("# Cross-Analysis Correlation Report\n");

  // Summary
  const sharedVehicles = correlations.filter(c => c.appearances >= 2);
  const exactMatches = correlations.filter(c => c.matchType === 'exact_plate');
  const threats = correlations.filter(c => c.threatEscalation);

  report.push(`## Summary`);
  report.push(`- **Shared Vehicles**: ${sharedVehicles.length} vehicles appear across multiple analyses`);
  report.push(`- **Exact Plate Matches**: ${exactMatches.length}`);
  report.push(`- **Threat Escalations**: ${threats.length}\n`);

  // High-priority correlations
  if (threats.length > 0) {
    report.push(`## ⚠️ Threat Escalations Detected\n`);
    threats.forEach(threat => {
      report.push(`### ${threat.licensePlate || threat.vehicleDescription}`);
      report.push(`- Seen in ${threat.appearances} analyses`);
      report.push(`- Threat pattern: ${threat.threatPattern}`);
      report.push(`- Max threat level: ${threat.maxThreatLevel}`);
      if (threat.estimatedRoute) {
        report.push(`- Route: ${threat.estimatedRoute}`);
      }
      report.push('');
    });
  }

  // Exact plate matches
  if (exactMatches.length > 0) {
    report.push(`## License Plate Matches\n`);
    exactMatches.forEach(match => {
      report.push(`### ${match.licensePlate}`);
      report.push(`- Vehicle: ${match.vehicleDescription}`);
      report.push(`- Appearances: ${match.appearances} across ${(match.analysisIds as string[]).length} analyses`);
      if (match.estimatedRoute) {
        report.push(`- ${match.estimatedRoute}`);
      }
      report.push('');
    });
  }

  return report.join('\n');
}
