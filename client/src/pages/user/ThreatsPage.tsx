import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Tag,
  Shield,
  Eye,
  Plus,
  Car,
  MapPin,
  ExternalLink,
  Search,
} from "lucide-react";
import type { AnalysisWithVehicles, VehicleWithPlates, StatusTag } from "@shared/schema";
import { Link } from "wouter";
import { format } from "date-fns";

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
  }>;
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
  
  // Analysis threats state
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<{ 
    vehicle: VehicleWithPlates; 
    analysisId: string;
    aiThreatLevel: string;
  } | null>(null);
  const [selectedStatusTagId, setSelectedStatusTagId] = useState("");
  const [labelNotes, setLabelNotes] = useState("");
  const [showNewTagForm, setShowNewTagForm] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const [newTagDescription, setNewTagDescription] = useState("");
  
  // Registry state
  const [selectedThreat, setSelectedThreat] = useState<AggregatedThreat | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Fetch all analyses for analysis threats view
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch user's status tags
  const { data: statusTags } = useQuery<StatusTag[]>({
    queryKey: ["/api/status-tags"],
  });

  // Fetch aggregated threats from all analyses (registry view)
  const { data: registryThreats, isLoading: isLoadingRegistry } = useQuery<AggregatedThreat[]>({
    queryKey: ["/api/threats/aggregated"],
  });

  // Calculate threat vehicles within individual analyses
  const getAnalysisThreats = () => {
    if (!analyses) return [];
    
    const threatVehicles: Array<{
      vehicle: VehicleWithPlates;
      analysisId: string;
      analysisFilename: string;
      count: number;
      threatLevel: 'critical' | 'high' | 'medium' | 'low';
      plateNumber: string;
    }> = [];

    analyses.forEach(analysis => {
      if (!analysis.vehicles || analysis.vehicles.length === 0) return;

      const plateMap = new Map<string, VehicleWithPlates[]>();
      
      analysis.vehicles.forEach(vehicle => {
        vehicle.plates?.forEach(plate => {
          if (!plateMap.has(plate.plateNumber)) {
            plateMap.set(plate.plateNumber, []);
          }
          plateMap.get(plate.plateNumber)!.push(vehicle);
        });
      });

      plateMap.forEach((vehicles, plateNumber) => {
        const count = vehicles.length;
        if (count >= 2) {
          // Calculate AI threat level based on appearances within this analysis
          let threatLevel: 'critical' | 'high' | 'medium' | 'low' = 'low';
          if (count >= 5) {
            threatLevel = 'critical';
          } else if (count >= 3) {
            threatLevel = 'high';
          } else if (count >= 2) {
            threatLevel = 'medium';
          }

          threatVehicles.push({
            vehicle: vehicles[0],
            analysisId: analysis.id,
            analysisFilename: analysis.filename,
            count,
            threatLevel,
            plateNumber,
          });
        }
      });
    });

    return threatVehicles.sort((a, b) => b.count - a.count);
  };

  const analysisThreats = getAnalysisThreats();

  // Filter analysis threats
  const filteredAnalysisThreats = analysisThreats.filter(threat => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      threat.plateNumber.toLowerCase().includes(searchLower) ||
      threat.analysisFilename.toLowerCase().includes(searchLower) ||
      (threat.vehicle.vehicleModel || "").toLowerCase().includes(searchLower) ||
      (threat.vehicle.vehicleType || "").toLowerCase().includes(searchLower);
    
    const matchesThreatLevel = threatLevelFilter === "all" || threat.threatLevel === threatLevelFilter;
    
    return matchesSearch && matchesThreatLevel;
  });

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

  const handleLabelVehicle = (vehicle: VehicleWithPlates, analysisId: string, aiThreatLevel: string) => {
    setSelectedVehicle({ vehicle, analysisId, aiThreatLevel });
    setLabelDialogOpen(true);
    setShowNewTagForm(false);
    setSelectedStatusTagId("");
    setLabelNotes("");
  };

  const handleViewDetails = (threat: AggregatedThreat) => {
    setSelectedThreat(threat);
    setDetailDialogOpen(true);
  };

  const createTagMutation = useMutation({
    mutationFn: async (): Promise<StatusTag> => {
      if (!newTagName.trim()) throw new Error("Tag name is required");
      
      const response = await apiRequest("/api/status-tags", "POST", {
        name: newTagName.trim(),
        color: newTagColor,
        description: newTagDescription.trim() || undefined,
        sortOrder: 0,
      });
      return await response.json();
    },
    onSuccess: (newTag: StatusTag) => {
      queryClient.invalidateQueries({ queryKey: ["/api/status-tags"] });
      toast({
        title: "Status tag created",
        description: `"${newTag.name}" has been created successfully.`,
      });
      setSelectedStatusTagId(newTag.id);
      setShowNewTagForm(false);
      setNewTagName("");
      setNewTagColor("#3b82f6");
      setNewTagDescription("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create status tag.",
        variant: "destructive",
      });
    },
  });

  const saveLabelMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVehicle) throw new Error("No vehicle selected");

      return await apiRequest(`/api/vehicles/${selectedVehicle.vehicle.id}/label`, "POST", {
        statusTagId: selectedStatusTagId || undefined,
        notes: labelNotes || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      toast({
        title: "Label saved",
        description: "Vehicle has been labeled successfully.",
      });
      setLabelDialogOpen(false);
      setSelectedStatusTagId("");
      setLabelNotes("");
      setSelectedVehicle(null);
      setShowNewTagForm(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save label.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Threat Intelligence
          </h1>
          <p className="text-muted-foreground mt-2">
            Monitor and manage potential threats detected in your analyses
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
          <TabsTrigger value="analysis" data-testid="tab-analysis">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Analysis Threats
            {filteredAnalysisThreats.length > 0 && (
              <Badge variant="secondary" className="ml-2">{filteredAnalysisThreats.length}</Badge>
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
                            <div className="space-y-1">
                              <div>
                                {threat.vehicleModel || threat.vehicleType || "Unknown"}
                              </div>
                              {threat.color && (
                                <div className="text-xs text-muted-foreground capitalize">
                                  {threat.color}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            {getThreatBadge(threat.threatLevel)}
                          </TableCell>
                          <TableCell data-testid={`text-appearances-${idx}`}>
                            <Badge variant="secondary">
                              {threat.totalAppearances}
                            </Badge>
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

        {/* Analysis Threats Tab - Within individual videos */}
        <TabsContent value="analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Analysis Threats ({filteredAnalysisThreats.length})
              </CardTitle>
              <CardDescription>
                Vehicles appearing multiple times within individual video analyses
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredAnalysisThreats.length === 0 ? (
                <div className="text-center py-12">
                  <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2" data-testid="text-no-analysis-threats">
                    No Threats Found
                  </h3>
                  <p className="text-muted-foreground">
                    {searchQuery || threatLevelFilter !== "all"
                      ? "No threats match your current filters."
                      : "No vehicles appearing multiple times within individual analyses."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {filteredAnalysisThreats.map((threat, idx) => (
                    <Card key={idx} className="hover-elevate" data-testid={`card-analysis-threat-${idx}`}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-lg" data-testid={`text-analysis-plate-${idx}`}>
                                {threat.plateNumber}
                              </span>
                              {getThreatBadge(threat.threatLevel)}
                              <Badge variant="outline">
                                {threat.count} {threat.count === 1 ? 'appearance' : 'appearances'}
                              </Badge>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-muted-foreground">Vehicle:</span>
                                <span className="ml-2 font-medium">
                                  {threat.vehicle.vehicleModel || threat.vehicle.vehicleType || "Unknown"}
                                </span>
                              </div>
                              {threat.vehicle.color && (
                                <div>
                                  <span className="text-muted-foreground">Color:</span>
                                  <span className="ml-2 font-medium capitalize">{threat.vehicle.color}</span>
                                </div>
                              )}
                              <div>
                                <span className="text-muted-foreground">Analysis:</span>
                                <Link href={`/analyses/${threat.analysisId}`}>
                                  <Button variant="ghost" size="sm" className="h-auto p-0 ml-2">
                                    {threat.analysisFilename}
                                    <ExternalLink className="h-3 w-3 ml-1" />
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          </div>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleLabelVehicle(threat.vehicle, threat.analysisId, threat.threatLevel)}
                            data-testid={`button-label-${idx}`}
                          >
                            <Tag className="h-4 w-4 mr-2" />
                            Label
                          </Button>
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

      {/* Label Vehicle Dialog */}
      <Dialog open={labelDialogOpen} onOpenChange={setLabelDialogOpen}>
        <DialogContent data-testid="dialog-label">
          {selectedVehicle && (
            <>
              <DialogHeader>
                <DialogTitle>Label Vehicle</DialogTitle>
                <DialogDescription>
                  Add a status tag and notes to this vehicle detection
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="p-4 border rounded-md bg-muted/30">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Plate:</span>
                      <span className="ml-2 font-mono font-bold">
                        {selectedVehicle.vehicle.plates?.[0]?.plateNumber || "Unknown"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">AI Threat Level:</span>
                      <span className="ml-2">{getThreatBadge(selectedVehicle.aiThreatLevel)}</span>
                    </div>
                  </div>
                </div>

                {!showNewTagForm ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="status-tag">Status Tag (Optional)</Label>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowNewTagForm(true)}
                          data-testid="button-new-tag"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          New Tag
                        </Button>
                      </div>
                      <Select value={selectedStatusTagId} onValueChange={setSelectedStatusTagId}>
                        <SelectTrigger id="status-tag" data-testid="select-status-tag">
                          <SelectValue placeholder="Select a tag..." />
                        </SelectTrigger>
                        <SelectContent>
                          {statusTags?.map(tag => (
                            <SelectItem key={tag.id} value={tag.id}>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: tag.color }}
                                />
                                {tag.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Create New Tag</CardTitle>
                      <CardDescription>Define a custom status tag</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-tag-name">Tag Name</Label>
                        <Input
                          id="new-tag-name"
                          value={newTagName}
                          onChange={(e) => setNewTagName(e.target.value)}
                          placeholder="e.g., Under Investigation"
                          data-testid="input-new-tag-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="new-tag-color">Color</Label>
                        <div className="flex items-center gap-2">
                          <input
                            id="new-tag-color"
                            type="color"
                            value={newTagColor}
                            onChange={(e) => setNewTagColor(e.target.value)}
                            className="h-10 w-20 rounded cursor-pointer"
                            data-testid="input-new-tag-color"
                          />
                          <Input
                            value={newTagColor}
                            onChange={(e) => setNewTagColor(e.target.value)}
                            placeholder="#3b82f6"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="new-tag-description">Description (Optional)</Label>
                        <Textarea
                          id="new-tag-description"
                          value={newTagDescription}
                          onChange={(e) => setNewTagDescription(e.target.value)}
                          placeholder="Describe what this tag means..."
                          rows={2}
                          data-testid="textarea-new-tag-description"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setShowNewTagForm(false);
                            setNewTagName("");
                            setNewTagColor("#3b82f6");
                            setNewTagDescription("");
                          }}
                          data-testid="button-cancel-new-tag"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={() => createTagMutation.mutate()}
                          disabled={createTagMutation.isPending || !newTagName.trim()}
                          data-testid="button-create-tag"
                        >
                          {createTagMutation.isPending ? "Creating..." : "Create Tag"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="space-y-2">
                  <Label htmlFor="label-notes">Notes (Optional)</Label>
                  <Textarea
                    id="label-notes"
                    placeholder="Add any additional notes or observations..."
                    value={labelNotes}
                    onChange={(e) => setLabelNotes(e.target.value)}
                    rows={3}
                    data-testid="textarea-label-notes"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setLabelDialogOpen(false)}
                  data-testid="button-cancel-label"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => saveLabelMutation.mutate()}
                  disabled={saveLabelMutation.isPending}
                  data-testid="button-save-label"
                >
                  {saveLabelMutation.isPending ? "Saving..." : "Save Label"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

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
                      <p>
                        <Badge variant="secondary">{selectedThreat.totalAppearances}</Badge>
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Unique Analyses</Label>
                      <p>
                        <Badge variant="outline">{selectedThreat.uniqueAnalyses}</Badge>
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">First Seen</Label>
                      <p data-testid="text-detail-first-seen">
                        {selectedThreat.firstSeen 
                          ? format(new Date(selectedThreat.firstSeen), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Last Seen</Label>
                      <p data-testid="text-detail-last-seen">
                        {selectedThreat.lastSeen 
                          ? format(new Date(selectedThreat.lastSeen), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Analysis Appearances */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Analysis Appearances ({selectedThreat.analyses?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(!selectedThreat.analyses || selectedThreat.analyses.length === 0) ? (
                      <p className="text-muted-foreground" data-testid="text-no-appearances">
                        No analyses recorded
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedThreat.analyses.map((analysis, idx) => (
                          <Card key={analysis.analysisId}>
                            <CardContent className="pt-4">
                              <div className="grid grid-cols-1 gap-4">
                                <div>
                                  <div className="flex items-center justify-between mb-2">
                                    <div>
                                      <Label className="text-muted-foreground">Analysis</Label>
                                      <p className="text-sm font-medium" data-testid={`text-appearance-filename-${idx}`}>
                                        {analysis.filename}
                                      </p>
                                    </div>
                                    <Link href={`/analyses/${analysis.analysisId}`}>
                                      <Button variant="outline" size="sm" data-testid={`button-view-analysis-${idx}`}>
                                        <ExternalLink className="h-3 w-3 mr-1" />
                                        View
                                      </Button>
                                    </Link>
                                  </div>
                                  {analysis.locationName && (
                                    <div className="mt-2">
                                      <p className="text-sm flex items-center gap-1 text-muted-foreground" data-testid={`text-appearance-location-${idx}`}>
                                        <MapPin className="h-3 w-3" />
                                        {analysis.locationName}
                                      </p>
                                    </div>
                                  )}
                                  <div className="mt-2">
                                    <p className="text-xs text-muted-foreground">
                                      {analysis.appearances} {analysis.appearances === 1 ? 'appearance' : 'appearances'} in this video
                                    </p>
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
              </div>

              <DialogFooter className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setDetailDialogOpen(false)}
                  data-testid="button-close-detail"
                >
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
