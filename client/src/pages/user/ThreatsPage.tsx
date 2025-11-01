import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle,
  Shield,
  Eye,
  Car,
  MapPin,
  Search,
  Clock,
  TrendingUp,
  Calendar,
  Route,
} from "lucide-react";
import type { AnalysisWithVehicles } from "@shared/schema";
import { Link } from "wouter";
import { format, parseISO, differenceInHours, isSameHour } from "date-fns";

// Aggregated threat data from multiple analyses
interface AggregatedThreat {
  plateNumber: string;
  vehicleType?: string;
  vehicleModel?: string;
  color?: string;
  threatLevel: string;
  totalAppearances: number;
  uniqueAnalyses: number;
  firstSeen: string;
  lastSeen: string;
  analyses: Array<{
    analysisId: string;
    filename: string;
    locationName?: string;
    appearances: number;
    uploadedAt?: string;
  }>;
}

// Pattern types
interface TimePattern {
  plateNumber: string;
  vehicleInfo: string;
  pattern: string;
  occurrences: number;
  timeWindow: string;
  analyses: string[];
  confidence: 'high' | 'medium' | 'low';
}

interface LocationCluster {
  plateNumber: string;
  vehicleInfo: string;
  locations: string[];
  totalAppearances: number;
  analyses: string[];
  threatLevel: string;
}

interface BehavioralPattern {
  plateNumber: string;
  vehicleInfo: string;
  pattern: string;
  description: string;
  analyses: string[];
  severity: 'critical' | 'high' | 'medium' | 'low';
}

const THREAT_LEVEL_OPTIONS = [
  { value: "critical", label: "Critical", variant: "destructive" as const },
  { value: "high", label: "High", variant: "default" as const },
  { value: "medium", label: "Medium", variant: "secondary" as const },
  { value: "low", label: "Low", variant: "outline" as const },
];

export default function ThreatsPage() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("registry");
  const [searchQuery, setSearchQuery] = useState("");
  const [threatLevelFilter, setThreatLevelFilter] = useState<string>("all");
  
  // Registry state
  const [selectedThreat, setSelectedThreat] = useState<AggregatedThreat | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Fetch all analyses for pattern detection
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch aggregated threats from all analyses (registry view)
  const { data: registryThreats, isLoading: isLoadingRegistry } = useQuery<AggregatedThreat[]>({
    queryKey: ["/api/threats/aggregated"],
  });

  // Detect time-based patterns
  const detectTimePatterns = (): TimePattern[] => {
    if (!registryThreats) return [];
    
    const patterns: TimePattern[] = [];
    
    registryThreats.forEach(threat => {
      if (threat.uniqueAnalyses < 2) return; // Need at least 2 analyses
      
      // Group analyses by hour of day
      const hourMap = new Map<number, string[]>();
      threat.analyses.forEach(analysis => {
        if (analysis.uploadedAt) {
          const date = parseISO(analysis.uploadedAt);
          const hour = date.getHours();
          if (!hourMap.has(hour)) {
            hourMap.set(hour, []);
          }
          hourMap.get(hour)!.push(analysis.filename);
        }
      });
      
      // Find recurring time windows
      hourMap.forEach((files, hour) => {
        if (files.length >= 2) {
          const timeWindow = `${hour}:00 - ${hour + 1}:00`;
          const confidence = files.length >= 3 ? 'high' : files.length === 2 ? 'medium' : 'low';
          
          patterns.push({
            plateNumber: threat.plateNumber,
            vehicleInfo: `${threat.vehicleModel || threat.vehicleType || 'Unknown'} ${threat.color ? `(${threat.color})` : ''}`.trim(),
            pattern: 'Recurring Time Window',
            occurrences: files.length,
            timeWindow,
            analyses: files,
            confidence,
          });
        }
      });
    });
    
    return patterns.sort((a, b) => b.occurrences - a.occurrences);
  };

  // Detect location clusters
  const detectLocationClusters = (): LocationCluster[] => {
    if (!registryThreats) return [];
    
    const clusters: LocationCluster[] = [];
    
    registryThreats.forEach(threat => {
      const locations = threat.analyses
        .map(a => a.locationName)
        .filter((loc): loc is string => !!loc);
      
      const uniqueLocations = Array.from(new Set(locations));
      
      if (uniqueLocations.length >= 2) {
        clusters.push({
          plateNumber: threat.plateNumber,
          vehicleInfo: `${threat.vehicleModel || threat.vehicleType || 'Unknown'} ${threat.color ? `(${threat.color})` : ''}`.trim(),
          locations: uniqueLocations,
          totalAppearances: threat.totalAppearances,
          analyses: threat.analyses.map(a => a.filename),
          threatLevel: threat.threatLevel,
        });
      }
    });
    
    return clusters.sort((a, b) => b.locations.length - a.locations.length);
  };

  // Detect behavioral patterns
  const detectBehavioralPatterns = (): BehavioralPattern[] => {
    if (!registryThreats) return [];
    
    const patterns: BehavioralPattern[] = [];
    
    registryThreats.forEach(threat => {
      // Multi-location surveillance pattern
      if (threat.uniqueAnalyses >= 3) {
        patterns.push({
          plateNumber: threat.plateNumber,
          vehicleInfo: `${threat.vehicleModel || threat.vehicleType || 'Unknown'} ${threat.color ? `(${threat.color})` : ''}`.trim(),
          pattern: 'Multi-Location Surveillance',
          description: `Detected in ${threat.uniqueAnalyses} different locations with ${threat.totalAppearances} total appearances`,
          analyses: threat.analyses.map(a => a.filename),
          severity: threat.uniqueAnalyses >= 5 ? 'critical' : threat.uniqueAnalyses >= 4 ? 'high' : 'medium',
        });
      }
      
      // Persistent tracking pattern
      if (threat.totalAppearances >= 10) {
        patterns.push({
          plateNumber: threat.plateNumber,
          vehicleInfo: `${threat.vehicleModel || threat.vehicleType || 'Unknown'} ${threat.color ? `(${threat.color})` : ''}`.trim(),
          pattern: 'Persistent Tracking',
          description: `${threat.totalAppearances} total sightings across ${threat.uniqueAnalyses} locations - indicates systematic surveillance`,
          analyses: threat.analyses.map(a => a.filename),
          severity: threat.totalAppearances >= 20 ? 'critical' : threat.totalAppearances >= 15 ? 'high' : 'medium',
        });
      }
      
      // Recent escalation pattern
      if (threat.firstSeen && threat.lastSeen) {
        const daysSinceFirst = differenceInHours(parseISO(threat.lastSeen), parseISO(threat.firstSeen)) / 24;
        if (daysSinceFirst <= 7 && threat.uniqueAnalyses >= 3) {
          patterns.push({
            plateNumber: threat.plateNumber,
            vehicleInfo: `${threat.vehicleModel || threat.vehicleType || 'Unknown'} ${threat.color ? `(${threat.color})` : ''}`.trim(),
            pattern: 'Recent Escalation',
            description: `${threat.uniqueAnalyses} sightings in the last ${Math.ceil(daysSinceFirst)} days - recent increase in surveillance activity`,
            analyses: threat.analyses.map(a => a.filename),
            severity: daysSinceFirst <= 3 ? 'critical' : daysSinceFirst <= 5 ? 'high' : 'medium',
          });
        }
      }
    });
    
    return patterns.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    });
  };

  const timePatterns = detectTimePatterns();
  const locationClusters = detectLocationClusters();
  const behavioralPatterns = detectBehavioralPatterns();

  // Filter registry threats
  const filteredRegistryThreats = registryThreats?.filter(threat => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      (threat.plateNumber || "").toLowerCase().includes(searchLower) ||
      (threat.vehicleType || "").toLowerCase().includes(searchLower) ||
      (threat.vehicleModel || "").toLowerCase().includes(searchLower) ||
      (threat.color || "").toLowerCase().includes(searchLower);
    
    const matchesThreatLevel = threatLevelFilter === "all" || threat.threatLevel === threatLevelFilter;
    
    return matchesSearch && matchesThreatLevel;
  }) || [];

  const getThreatBadge = (threatLevel: string) => {
    const option = THREAT_LEVEL_OPTIONS.find(opt => opt.value === threatLevel);
    return option ? (
      <Badge variant={option.variant} data-testid={`badge-threat-${threatLevel}`}>
        {option.label}
      </Badge>
    ) : (
      <Badge variant="outline">{threatLevel}</Badge>
    );
  };

  const getSeverityBadge = (severity: string) => {
    const variants = {
      critical: 'destructive' as const,
      high: 'default' as const,
      medium: 'secondary' as const,
      low: 'outline' as const,
    };
    return (
      <Badge variant={variants[severity as keyof typeof variants] || 'outline'}>
        {severity.charAt(0).toUpperCase() + severity.slice(1)}
      </Badge>
    );
  };

  const getConfidenceBadge = (confidence: string) => {
    const variants = {
      high: 'default' as const,
      medium: 'secondary' as const,
      low: 'outline' as const,
    };
    return (
      <Badge variant={variants[confidence as keyof typeof variants] || 'outline'} className="gap-1">
        <TrendingUp className="w-3 h-3" />
        {confidence} confidence
      </Badge>
    );
  };

  const handleViewDetails = (threat: AggregatedThreat) => {
    setSelectedThreat(threat);
    setDetailDialogOpen(true);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Threat Intelligence
          </h1>
          <p className="text-muted-foreground mt-2">
            Advanced counter-surveillance intelligence and pattern analysis
          </p>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search" data-testid="label-search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by plate, vehicle, or analysis..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="threat-filter" data-testid="label-threat-filter">Threat Level</Label>
              <Select value={threatLevelFilter} onValueChange={setThreatLevelFilter}>
                <SelectTrigger id="threat-filter" data-testid="select-threat-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Threat Levels</SelectItem>
                  {THREAT_LEVEL_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs for different threat views */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid w-full grid-cols-2" data-testid="tabs-threat-views">
          <TabsTrigger value="registry" data-testid="tab-registry">
            <Shield className="h-4 w-4 mr-2" />
            Threat Registry
            {filteredRegistryThreats.length > 0 && (
              <Badge variant="secondary" className="ml-2">{filteredRegistryThreats.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="patterns" data-testid="tab-patterns">
            <TrendingUp className="h-4 w-4 mr-2" />
            Threat Patterns
            {(timePatterns.length + locationClusters.length + behavioralPatterns.length) > 0 && (
              <Badge variant="secondary" className="ml-2">
                {timePatterns.length + locationClusters.length + behavioralPatterns.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Threat Registry Tab - Aggregated across all analyses */}
        <TabsContent value="registry" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Active Threats ({filteredRegistryThreats.length})
              </CardTitle>
              <CardDescription>
                Vehicles detected across multiple analyses that may pose a threat
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredRegistryThreats.length === 0 ? (
                <div className="text-center py-12">
                  <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2" data-testid="text-no-registry-threats">
                    No Active Threats Detected
                  </h3>
                  <p className="text-muted-foreground">
                    {searchQuery || threatLevelFilter !== "all" 
                      ? "No threats match your current filters."
                      : "No vehicles have appeared across multiple analyses yet. Upload and analyze more videos to identify potential threats."}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Plate Number</TableHead>
                        <TableHead>Vehicle</TableHead>
                        <TableHead>Threat Level</TableHead>
                        <TableHead>Total Appearances</TableHead>
                        <TableHead>Analyses</TableHead>
                        <TableHead>First Seen</TableHead>
                        <TableHead>Last Seen</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRegistryThreats.map((threat, idx) => (
                        <TableRow key={threat.plateNumber || idx} data-testid={`row-registry-threat-${idx}`}>
                          <TableCell className="font-mono font-semibold" data-testid={`text-plate-${idx}`}>
                            {threat.plateNumber || "Unknown"}
                          </TableCell>
                          <TableCell data-testid={`text-vehicle-${idx}`}>
                            <div>
                              <div className="font-medium">
                                {threat.vehicleModel || threat.vehicleType || "Unknown"}
                              </div>
                              {threat.color && (
                                <div className="text-sm text-muted-foreground capitalize">{threat.color}</div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell data-testid={`text-threat-level-${idx}`}>
                            {getThreatBadge(threat.threatLevel)}
                          </TableCell>
                          <TableCell data-testid={`text-appearances-${idx}`}>
                            <Badge variant="outline">{threat.totalAppearances}</Badge>
                          </TableCell>
                          <TableCell data-testid={`text-analyses-${idx}`}>
                            <Badge variant="outline">
                              {threat.uniqueAnalyses} {threat.uniqueAnalyses === 1 ? 'analysis' : 'analyses'}
                            </Badge>
                          </TableCell>
                          <TableCell data-testid={`text-first-seen-${idx}`}>
                            {threat.firstSeen 
                              ? format(new Date(threat.firstSeen), "MMM d, yyyy")
                              : "N/A"}
                          </TableCell>
                          <TableCell data-testid={`text-last-seen-${idx}`}>
                            {threat.lastSeen 
                              ? format(new Date(threat.lastSeen), "MMM d, yyyy")
                              : "N/A"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewDetails(threat)}
                              data-testid={`button-view-${idx}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Threat Patterns Tab - Intelligence Analysis */}
        <TabsContent value="patterns" className="space-y-4">
          {/* Pattern Detection Requirements Alert */}
          {(timePatterns.length === 0 && locationClusters.length === 0 && behavioralPatterns.length === 0) && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/20 p-4">
              <div className="flex gap-3">
                <AlertTriangle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-2 flex-1">
                  <h4 className="font-semibold text-blue-900 dark:text-blue-100">
                    Pattern Detection Needs More Data
                  </h4>
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    To detect surveillance patterns, the system needs multiple analyses with metadata. Here's what's needed:
                  </p>
                  <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1 ml-4">
                    <li>• At least 2-3 completed video analyses</li>
                    <li>• Location metadata (GPS coordinates or location names)</li>
                    <li>• Recording timestamps (when videos were captured)</li>
                    <li>• Same vehicles appearing across multiple analyses</li>
                  </ul>
                  <p className="text-sm text-blue-800 dark:text-blue-200 mt-2">
                    <strong>Tip:</strong> Add metadata when uploading videos, then patterns will automatically appear here.{' '}
                    <Link href="/documentation#threats" className="underline hover:text-blue-950 dark:hover:text-blue-50">
                      Learn more in the documentation
                    </Link>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Time-Based Patterns */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Time-Based Patterns ({timePatterns.length})
              </CardTitle>
              <CardDescription>
                Vehicles appearing at recurring time windows - indicates scheduled surveillance
              </CardDescription>
            </CardHeader>
            <CardContent>
              {timePatterns.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    No time-based patterns detected. Need more analyses to identify recurring schedules.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {timePatterns.map((pattern, idx) => (
                    <Card key={idx} className="hover-elevate" data-testid={`card-time-pattern-${idx}`}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold">{pattern.plateNumber}</span>
                              <span className="text-muted-foreground text-sm">{pattern.vehicleInfo}</span>
                              {getConfidenceBadge(pattern.confidence)}
                            </div>
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1.5">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{pattern.timeWindow}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-muted-foreground" />
                                <span>{pattern.occurrences} occurrences</span>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              Detected in: {pattern.analyses.slice(0, 2).join(', ')}
                              {pattern.analyses.length > 2 && ` +${pattern.analyses.length - 2} more`}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Location Clusters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Location Clusters ({locationClusters.length})
              </CardTitle>
              <CardDescription>
                Vehicles appearing across multiple locations - potential surveillance network
              </CardDescription>
            </CardHeader>
            <CardContent>
              {locationClusters.length === 0 ? (
                <div className="text-center py-8">
                  <MapPin className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    No location clusters detected. Add location metadata to your analyses to track this.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {locationClusters.map((cluster, idx) => (
                    <Card key={idx} className="hover-elevate" data-testid={`card-location-cluster-${idx}`}>
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono font-bold">{cluster.plateNumber}</span>
                              <span className="text-muted-foreground text-sm">{cluster.vehicleInfo}</span>
                              {getThreatBadge(cluster.threatLevel)}
                            </div>
                            <div className="flex items-center gap-1.5 text-sm">
                              <MapPin className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">
                                {cluster.locations.length} locations: {cluster.locations.join(', ')}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {cluster.totalAppearances} total appearances across {cluster.analyses.length} analyses
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Behavioral Patterns */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Route className="h-5 w-5 text-primary" />
                Behavioral Patterns ({behavioralPatterns.length})
              </CardTitle>
              <CardDescription>
                Advanced intelligence: surveillance tactics and escalation patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              {behavioralPatterns.length === 0 ? (
                <div className="text-center py-8">
                  <Route className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    No behavioral patterns detected. More data needed for pattern recognition.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {behavioralPatterns.map((pattern, idx) => (
                    <Card key={idx} className="hover-elevate" data-testid={`card-behavioral-pattern-${idx}`}>
                      <CardContent className="pt-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono font-bold">{pattern.plateNumber}</span>
                                <span className="text-muted-foreground text-sm">{pattern.vehicleInfo}</span>
                                {getSeverityBadge(pattern.severity)}
                              </div>
                              <div className="flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-warning" />
                                <span className="font-semibold text-sm">{pattern.pattern}</span>
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground">{pattern.description}</p>
                          <p className="text-xs text-muted-foreground">
                            Evidence: {pattern.analyses.slice(0, 3).join(', ')}
                            {pattern.analyses.length > 3 && ` +${pattern.analyses.length - 3} more`}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Threat Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="dialog-detail">
          {selectedThreat && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Threat Details: {selectedThreat.plateNumber}
                </DialogTitle>
                <DialogDescription>
                  Complete information across all analyses
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Basic Information */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Basic Information</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Plate Number</Label>
                      <p className="font-mono font-semibold" data-testid="text-detail-plate">
                        {selectedThreat.plateNumber}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Vehicle</Label>
                      <p data-testid="text-detail-vehicle">
                        {selectedThreat.vehicleModel || selectedThreat.vehicleType || "Unknown"}
                        {selectedThreat.color && <span className="text-muted-foreground text-sm"> ({selectedThreat.color})</span>}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Threat Level</Label>
                      <div className="mt-1">
                        {getThreatBadge(selectedThreat.threatLevel)}
                      </div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Total Appearances</Label>
                      <p className="font-semibold">{selectedThreat.totalAppearances}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">First Seen</Label>
                      <p>{selectedThreat.firstSeen ? format(new Date(selectedThreat.firstSeen), "PPP") : "N/A"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Last Seen</Label>
                      <p>{selectedThreat.lastSeen ? format(new Date(selectedThreat.lastSeen), "PPP") : "N/A"}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Analysis Breakdown */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Analysis Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Analysis</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Appearances</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedThreat.analyses.map((analysis, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{analysis.filename}</TableCell>
                            <TableCell>
                              {analysis.locationName || <span className="text-muted-foreground">No location</span>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{analysis.appearances}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button variant="ghost" size="sm" asChild>
                                <Link href={`/analyses/${analysis.analysisId}`}>
                                  View <Eye className="h-4 w-4 ml-1" />
                                </Link>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
