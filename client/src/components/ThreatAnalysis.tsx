import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { VehicleWithPlates } from "@shared/schema";
import { 
  AlertTriangle, 
  AlertCircle, 
  Shield, 
  Car, 
  Clock,
  TrendingUp,
  Activity
} from "lucide-react";

interface ThreatAnalysisProps {
  vehicles: VehicleWithPlates[];
  duration: number;
}

interface ThreatVehicle {
  vehicle: VehicleWithPlates;
  relatedVehicles: VehicleWithPlates[];
  threatLevel: 'critical' | 'high' | 'medium';
  threatReasons: string[];
  appearanceCount: number;
  plateNumber?: string;
  timeRange: { start: number; end: number };
  followingPattern: boolean;
  regularInterval: boolean;
  confidencePercentage: number;
}

export function ThreatAnalysis({ vehicles, duration }: ThreatAnalysisProps) {
  // Analyze vehicles for threat patterns
  const analyzeThreats = (): ThreatVehicle[] => {
    const threats: ThreatVehicle[] = [];
    
    // Group vehicles by plate number
    const plateGroups = new Map<string, VehicleWithPlates[]>();
    
    vehicles.forEach(vehicle => {
      if (vehicle.plates && vehicle.plates.length > 0) {
        const plateNumber = vehicle.plates[0].plateNumber;
        if (!plateGroups.has(plateNumber)) {
          plateGroups.set(plateNumber, []);
        }
        plateGroups.get(plateNumber)!.push(vehicle);
      }
    });

    // Analyze each plate group for threats
    plateGroups.forEach((groupVehicles, plateNumber) => {
      if (groupVehicles.length < 2) return; // Not a threat if seen only once

      const sortedVehicles = groupVehicles.sort((a, b) => a.timestamp - b.timestamp);
      const appearanceCount = groupVehicles.length;
      const threatReasons: string[] = [];
      let threatLevel: 'critical' | 'high' | 'medium' = 'medium';

      // Check for high frequency
      if (appearanceCount >= 5) {
        threatReasons.push(`Appeared ${appearanceCount} times throughout the video`);
        threatLevel = 'critical';
      } else if (appearanceCount >= 3) {
        threatReasons.push(`Appeared ${appearanceCount} times in the footage`);
        threatLevel = 'high';
      } else {
        threatReasons.push(`Appeared ${appearanceCount} times`);
      }

      // Check for following pattern (consecutive or near-consecutive frames)
      const followingPattern = checkFollowingPattern(sortedVehicles);
      if (followingPattern) {
        threatReasons.push('Appears in consecutive frames, suggesting following behavior');
        threatLevel = threatLevel === 'medium' ? 'high' : 'critical';
      }

      // Check for regular intervals (surveillance pattern)
      const regularInterval = checkRegularInterval(sortedVehicles);
      if (regularInterval) {
        threatReasons.push('Appears at regular intervals, suggesting surveillance');
        if (threatLevel === 'medium') threatLevel = 'high';
      }

      // Calculate time range
      const timeRange = {
        start: sortedVehicles[0].timestamp,
        end: sortedVehicles[sortedVehicles.length - 1].timestamp
      };

      // Calculate confidence percentage based on multiple factors
      const avgDetectionConfidence = sortedVehicles.reduce((sum, v) => sum + (v.confidence || 0), 0) / sortedVehicles.length;
      const plateConfidence = sortedVehicles[0].plates && sortedVehicles[0].plates.length > 0 
        ? sortedVehicles[0].plates[0].confidence || 0 
        : 0;
      
      // Base confidence from detections (80% weight: 40% vehicle + 40% plate)
      let confidence = (avgDetectionConfidence * 0.4 + plateConfidence * 0.4) * 100;
      
      // Pattern strength contribution (20% weight maximum)
      let patternScore = 0;
      if (followingPattern) patternScore += 8;  // 40% of pattern budget
      if (regularInterval) patternScore += 5;   // 25% of pattern budget
      if (appearanceCount >= 5) patternScore += 7;  // 35% of pattern budget
      else if (appearanceCount >= 3) patternScore += 5;
      
      // Add normalized pattern score (max 20 points)
      confidence += Math.min(patternScore, 20);
      
      // Cap at 99% (never 100%)
      const confidencePercentage = Math.min(Math.round(confidence), 99);

      threats.push({
        vehicle: sortedVehicles[0],
        relatedVehicles: sortedVehicles,
        threatLevel,
        threatReasons,
        appearanceCount,
        plateNumber,
        timeRange,
        followingPattern,
        regularInterval,
        confidencePercentage
      });
    });

    // Sort threats by level (critical > high > medium) and appearance count
    return threats.sort((a, b) => {
      const levelPriority = { critical: 3, high: 2, medium: 1 };
      const levelDiff = levelPriority[b.threatLevel] - levelPriority[a.threatLevel];
      if (levelDiff !== 0) return levelDiff;
      return b.appearanceCount - a.appearanceCount;
    });
  };

  const checkFollowingPattern = (vehicles: VehicleWithPlates[]): boolean => {
    if (vehicles.length < 2) return false;
    
    // Check if vehicles appear in consecutive or near-consecutive frames
    for (let i = 0; i < vehicles.length - 1; i++) {
      const frameDiff = Math.abs(vehicles[i + 1].frameNumber - vehicles[i].frameNumber);
      if (frameDiff <= 3) { // Within 3 frames (6 seconds)
        return true;
      }
    }
    return false;
  };

  const checkRegularInterval = (vehicles: VehicleWithPlates[]): boolean => {
    if (vehicles.length < 3) return false;
    
    const intervals: number[] = [];
    for (let i = 0; i < vehicles.length - 1; i++) {
      intervals.push(vehicles[i + 1].timestamp - vehicles[i].timestamp);
    }
    
    // Check if intervals are similar (within 20% variance)
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.every(interval => 
      Math.abs(interval - avgInterval) / avgInterval < 0.2
    );
    
    return variance && avgInterval > 10; // Regular pattern with at least 10 second intervals
  };

  const threats = analyzeThreats();

  const getThreatBadge = (level: 'critical' | 'high' | 'medium') => {
    switch (level) {
      case 'critical':
        return (
          <Badge variant="destructive" className="gap-1.5" data-testid={`badge-threat-critical`}>
            <AlertCircle className="w-3.5 h-3.5" />
            Critical Threat
          </Badge>
        );
      case 'high':
        return (
          <Badge className="gap-1.5 bg-warning text-warning-foreground" data-testid={`badge-threat-high`}>
            <AlertTriangle className="w-3.5 h-3.5" />
            High Threat
          </Badge>
        );
      case 'medium':
        return (
          <Badge variant="secondary" className="gap-1.5" data-testid={`badge-threat-medium`}>
            <Shield className="w-3.5 h-3.5" />
            Medium Threat
          </Badge>
        );
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (threats.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-success" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2" data-testid="text-no-threats">
            No Threats Detected
          </h3>
          <p className="text-sm text-muted-foreground max-w-md">
            All vehicles in this footage appear only once or show no suspicious patterns. No potential threats identified.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Threat Overview */}
      <Alert variant="destructive" data-testid="alert-threats-detected">
        <AlertCircle className="h-5 w-5" />
        <AlertDescription>
          <span className="font-semibold">{threats.length} potential threat{threats.length !== 1 ? 's' : ''} detected</span>
          <span className="text-sm block mt-1">
            Vehicles showing suspicious patterns such as multiple appearances, following behavior, or surveillance indicators.
          </span>
        </AlertDescription>
      </Alert>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Critical Threats</p>
                <p className="text-3xl font-bold mt-2 text-destructive" data-testid="stat-critical-threats">
                  {threats.filter(t => t.threatLevel === 'critical').length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">High Threats</p>
                <p className="text-3xl font-bold mt-2 text-warning" data-testid="stat-high-threats">
                  {threats.filter(t => t.threatLevel === 'high').length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Following Patterns</p>
                <p className="text-3xl font-bold mt-2 text-primary" data-testid="stat-following-patterns">
                  {threats.filter(t => t.followingPattern).length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Activity className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Threat Details */}
      <div className="space-y-4">
        {threats.map((threat, index) => (
          <Card key={`${threat.plateNumber}-${index}`} data-testid={`card-threat-${index}`}>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <CardTitle className="text-xl">
                      {threat.vehicle.vehicleModel || threat.vehicle.vehicleType || 'Unknown Vehicle'}
                    </CardTitle>
                    {getThreatBadge(threat.threatLevel)}
                  </div>
                  <CardDescription className="flex flex-wrap items-center gap-4">
                    {threat.plateNumber && (
                      <span className="font-mono font-semibold text-base text-foreground" data-testid={`text-plate-${index}`}>
                        {threat.plateNumber}
                      </span>
                    )}
                    {threat.vehicle.color && (
                      <span className="flex items-center gap-1.5">
                        <Car className="w-4 h-4" />
                        {threat.vehicle.color}
                      </span>
                    )}
                  </CardDescription>
                </div>
                
                {/* Confidence Percentage Badge */}
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    <span className="text-xs font-medium text-muted-foreground">Confidence</span>
                  </div>
                  <div className="text-3xl font-bold text-primary" data-testid={`confidence-${index}`}>
                    {threat.confidencePercentage}%
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Threat Reasons */}
              <div>
                <h4 className="text-sm font-semibold text-foreground mb-2">Threat Indicators:</h4>
                <ul className="space-y-1.5">
                  {threat.threatReasons.map((reason, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Appearance Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Appearances</p>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-destructive" />
                    {threat.appearanceCount} times
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">First Seen</p>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {formatTime(threat.timeRange.start)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Last Seen</p>
                  <p className="text-lg font-semibold flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {formatTime(threat.timeRange.end)}
                  </p>
                </div>
              </div>

              {/* Timeline of appearances */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-semibold text-foreground mb-3">Appearance Timeline:</h4>
                <div className="flex flex-wrap gap-2">
                  {threat.relatedVehicles.map((vehicle, vIdx) => (
                    <Badge 
                      key={vIdx} 
                      variant="outline" 
                      className="font-mono"
                      data-testid={`badge-timestamp-${index}-${vIdx}`}
                    >
                      {formatTime(vehicle.timestamp)}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Vehicle thumbnail if available */}
              {threat.vehicle.thumbnailUrl && (
                <div className="pt-4 border-t border-border">
                  <h4 className="text-sm font-semibold text-foreground mb-3">Vehicle Image:</h4>
                  <img 
                    src={threat.vehicle.thumbnailUrl} 
                    alt={`${threat.vehicle.vehicleType} ${threat.plateNumber || ''}`}
                    className="w-full max-w-md rounded-lg border border-border"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    data-testid={`img-vehicle-${index}`}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
