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
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle,
  Tag,
  Shield,
  Eye,
  Database,
  Plus,
  AlertCircle,
  Settings,
} from "lucide-react";
import type { AnalysisWithVehicles, VehicleWithPlates, StatusTag } from "@shared/schema";
import { Link } from "wouter";

export default function SimplifiedThreatsPage() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("threats");
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<{ 
    vehicle: VehicleWithPlates; 
    analysisId: string;
    aiThreatLevel: string;
  } | null>(null);
  const [selectedStatusTagId, setSelectedStatusTagId] = useState("");
  const [labelNotes, setLabelNotes] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [registryDialogOpen, setRegistryDialogOpen] = useState(false);
  const [selectedThreat, setSelectedThreat] = useState<typeof filteredThreats[0] | null>(null);
  const [registryNotes, setRegistryNotes] = useState("");
  const [registryPriority, setRegistryPriority] = useState("high");
  
  // New tag creation state
  const [showNewTagForm, setShowNewTagForm] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#3b82f6");
  const [newTagDescription, setNewTagDescription] = useState("");

  // Fetch all analyses
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch user's status tags
  const { data: statusTags } = useQuery<StatusTag[]>({
    queryKey: ["/api/status-tags"],
  });

  // Calculate threat vehicles
  const getThreatVehicles = () => {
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
          // Calculate AI threat level based on appearances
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

  const threatVehicles = getThreatVehicles();
  const filteredThreats = searchQuery
    ? threatVehicles.filter(t =>
        t.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.analysisFilename.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : threatVehicles;

  const handleLabelVehicle = (vehicle: VehicleWithPlates, analysisId: string, aiThreatLevel: string) => {
    setSelectedVehicle({ vehicle, analysisId, aiThreatLevel });
    setLabelDialogOpen(true);
    setShowNewTagForm(false);
    setSelectedStatusTagId("");
    setLabelNotes("");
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
      // Auto-select the new tag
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

      // Only send statusTagId and notes - aiThreatLevel is read-only and set by backend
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

  const addToRegistryMutation = useMutation({
    mutationFn: async () => {
      if (!selectedThreat) throw new Error("No threat selected");
      
      const vehicle = selectedThreat.vehicle;
      const firstPlate = vehicle.plates?.[0];
      
      if (!firstPlate) throw new Error("No plate number found");

      return await apiRequest("/api/threat-registry", "POST", {
        plateNumber: firstPlate.plateNumber,
        plateState: firstPlate.state,
        vehicleType: vehicle.vehicleType,
        vehicleColor: vehicle.color,
        vehicleModel: vehicle.vehicleModel,
        highestThreatLevel: selectedThreat.threatLevel,
        currentThreatLevel: selectedThreat.threatLevel,
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
        totalSightings: selectedThreat.count,
        totalAnalyses: 1,
        priority: registryPriority,
        notes: registryNotes || undefined,
        registrationSource: "manual",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threat-registry"] });
      toast({
        title: "Success",
        description: "Threat has been added to the registry.",
      });
      setRegistryDialogOpen(false);
      setRegistryNotes("");
      setRegistryPriority("high");
      setSelectedThreat(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add threat to registry.",
        variant: "destructive",
      });
    },
  });

  const handleAddToRegistry = (threat: typeof filteredThreats[0]) => {
    setSelectedThreat(threat);
    setRegistryPriority(threat.threatLevel === "critical" ? "critical" : "high");
    setRegistryDialogOpen(true);
  };

  const getThreatBadgeVariant = (level: string) => {
    switch (level) {
      case 'critical':
        return 'destructive';
      case 'high':
        return 'default';
      case 'medium':
        return 'secondary';
      case 'low':
        return 'outline';
      default:
        return 'outline';
    }
  };

  const getThreatBadgeIcon = (level: string) => {
    switch (level) {
      case 'critical':
        return <AlertCircle className="w-3.5 h-3.5" />;
      case 'high':
        return <AlertTriangle className="w-3.5 h-3.5" />;
      case 'medium':
        return <Shield className="w-3.5 h-3.5" />;
      default:
        return <Shield className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3" data-testid="text-page-title">
            <Shield className="w-8 h-8 text-primary" />
            Threat Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Monitor and manage potential threats across all analyses
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Threats</p>
                  <p className="text-2xl font-bold">{threatVehicles.length}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Critical</p>
                  <p className="text-2xl font-bold text-destructive">
                    {threatVehicles.filter(t => t.threatLevel === "critical").length}
                  </p>
                </div>
                <AlertCircle className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">High</p>
                  <p className="text-2xl font-bold text-warning">
                    {threatVehicles.filter(t => t.threatLevel === "high").length}
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-warning" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Medium</p>
                  <p className="text-2xl font-bold">
                    {threatVehicles.filter(t => t.threatLevel === "medium").length}
                  </p>
                </div>
                <Shield className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList>
            <TabsTrigger value="threats" data-testid="tab-threats">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Active Threats
            </TabsTrigger>
            <TabsTrigger value="tags" data-testid="tab-tags">
              <Tag className="w-4 h-4 mr-2" />
              Status Tags
            </TabsTrigger>
          </TabsList>

          {/* Threats Tab */}
          <TabsContent value="threats" className="space-y-4">
            {/* Search */}
            <div className="flex items-center gap-4">
              <Input
                placeholder="Search by plate number or filename..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-md"
                data-testid="input-search-threats"
              />
            </div>

            {/* Threats List */}
            {filteredThreats.length === 0 ? (
              <Card>
                <CardContent className="py-16 text-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold mb-2">
                      {searchQuery ? "No threats found" : "No active threats"}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {searchQuery 
                        ? "Try adjusting your search" 
                        : "Threats appear when vehicles are detected 2+ times in an analysis"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredThreats.map((threat, idx) => (
                  <Card key={`${threat.vehicle.id}-${idx}`} className="hover-elevate transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-3">
                          <div className="flex items-center gap-3 flex-wrap">
                            <Badge 
                              variant={getThreatBadgeVariant(threat.threatLevel)} 
                              className="gap-1.5"
                              data-testid={`badge-threat-${threat.threatLevel}`}
                            >
                              {getThreatBadgeIcon(threat.threatLevel)}
                              AI: {threat.threatLevel.toUpperCase()}
                            </Badge>
                            <span className="text-lg font-mono font-bold" data-testid={`text-plate-${idx}`}>
                              {threat.plateNumber}
                            </span>
                            <Badge variant="outline">{threat.count} appearances</Badge>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div>
                              <p className="text-muted-foreground">Type</p>
                              <p className="font-medium">{threat.vehicle.vehicleType || "Unknown"}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Color</p>
                              <p className="font-medium">{threat.vehicle.color || "Unknown"}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Model</p>
                              <p className="font-medium">{threat.vehicle.vehicleModel || "Unknown"}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Source</p>
                              <p className="font-medium truncate">{threat.analysisFilename}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => handleAddToRegistry(threat)}
                            data-testid={`button-add-registry-${idx}`}
                          >
                            <Database className="w-4 h-4 mr-2" />
                            Add to Registry
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLabelVehicle(threat.vehicle, threat.analysisId, threat.threatLevel)}
                            data-testid={`button-label-${idx}`}
                          >
                            <Tag className="w-4 h-4 mr-2" />
                            Label
                          </Button>
                          <Link href={`/analyses/${threat.analysisId}`}>
                            <Button size="sm" variant="outline" className="w-full" data-testid={`button-view-${idx}`}>
                              <Eye className="w-4 h-4 mr-2" />
                              View
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Status Tags Tab */}
          <TabsContent value="tags" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Workflow Status Tags</CardTitle>
                    <CardDescription>
                      Create custom tags to track investigation status
                    </CardDescription>
                  </div>
                  <Link href="/settings">
                    <Button variant="outline" size="sm" data-testid="button-manage-tags">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Tags
                    </Button>
                  </Link>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {!statusTags || statusTags.length === 0 ? (
                    <div className="text-center py-8 space-y-3">
                      <Tag className="w-12 h-12 mx-auto text-muted-foreground" />
                      <div>
                        <p className="font-medium">No status tags yet</p>
                        <p className="text-sm text-muted-foreground mt-1">
                          Create custom tags like "Investigating", "Cleared", or "Authorized"
                        </p>
                      </div>
                      <Link href="/settings">
                        <Button size="sm" data-testid="button-create-first-tag">
                          <Plus className="w-4 h-4 mr-2" />
                          Create First Tag
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {statusTags.map(tag => (
                        <Card key={tag.id} className="p-4">
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-4 h-4 rounded-full shrink-0" 
                              style={{ backgroundColor: tag.color }}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold truncate">{tag.name}</p>
                              {tag.description && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {tag.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground text-center py-2">
                    AI threat levels (Critical/High/Medium/Low) are automatically assigned. 
                    Use status tags to track your workflow.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Label Dialog */}
        <Dialog open={labelDialogOpen} onOpenChange={setLabelDialogOpen}>
          <DialogContent className="max-w-md" data-testid="dialog-label-vehicle">
            <DialogHeader>
              <DialogTitle>Label Vehicle</DialogTitle>
              <DialogDescription>
                Assign a workflow status and add notes for tracking
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {/* AI Threat Level (Read-only) */}
              {selectedVehicle && (
                <div className="space-y-2">
                  <Label>AI Threat Assessment</Label>
                  <div className="p-3 rounded-md border bg-muted/30">
                    <Badge 
                      variant={getThreatBadgeVariant(selectedVehicle.aiThreatLevel)}
                      className="gap-1.5"
                    >
                      {getThreatBadgeIcon(selectedVehicle.aiThreatLevel)}
                      {selectedVehicle.aiThreatLevel.toUpperCase()}
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-2">
                      AI-generated threat level based on detection patterns
                    </p>
                  </div>
                </div>
              )}

              {/* Status Tag Selector */}
              {!showNewTagForm && (
                <div className="space-y-2">
                  <Label>Workflow Status (Optional)</Label>
                  <Select value={selectedStatusTagId} onValueChange={setSelectedStatusTagId}>
                    <SelectTrigger data-testid="select-status-tag">
                      <SelectValue placeholder="Select status tag or skip" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {statusTags && statusTags.map(tag => (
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
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => setShowNewTagForm(true)}
                    data-testid="button-show-new-tag"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create New Status Tag
                  </Button>
                </div>
              )}

              {/* New Tag Form */}
              {showNewTagForm && (
                <div className="space-y-3 border rounded-md p-4 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <Label className="text-base font-semibold">Create New Tag</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowNewTagForm(false)}
                      data-testid="button-cancel-new-tag"
                    >
                      Cancel
                    </Button>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-tag-name">Tag Name</Label>
                    <Input
                      id="new-tag-name"
                      placeholder="e.g., Investigating"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      data-testid="input-new-tag-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-tag-color">Color</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="new-tag-color"
                        type="color"
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className="w-20 h-10"
                        data-testid="input-new-tag-color"
                      />
                      <Input
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        placeholder="#3b82f6"
                        className="flex-1 font-mono"
                        data-testid="input-new-tag-color-hex"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-tag-description">Description (Optional)</Label>
                    <Input
                      id="new-tag-description"
                      placeholder="Brief description..."
                      value={newTagDescription}
                      onChange={(e) => setNewTagDescription(e.target.value)}
                      data-testid="input-new-tag-description"
                    />
                  </div>
                  <Button
                    onClick={() => createTagMutation.mutate()}
                    disabled={!newTagName.trim() || createTagMutation.isPending}
                    className="w-full"
                    data-testid="button-create-tag"
                  >
                    {createTagMutation.isPending ? "Creating..." : "Create Tag"}
                  </Button>
                </div>
              )}

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add context about this vehicle..."
                  value={labelNotes}
                  onChange={(e) => setLabelNotes(e.target.value)}
                  rows={3}
                  data-testid="input-label-notes"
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
          </DialogContent>
        </Dialog>

        {/* Add to Registry Dialog */}
        <Dialog open={registryDialogOpen} onOpenChange={setRegistryDialogOpen}>
          <DialogContent data-testid="dialog-add-registry">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Add Threat to Registry
              </DialogTitle>
              <DialogDescription>
                Register this threat for long-term tracking and correlation
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {selectedThreat && (
                <Card>
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Plate Number</p>
                        <p className="font-mono font-semibold">{selectedThreat.plateNumber}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">AI Threat Level</p>
                        <Badge variant={getThreatBadgeVariant(selectedThreat.threatLevel)}>
                          {selectedThreat.threatLevel.toUpperCase()}
                        </Badge>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Appearances</p>
                        <p className="font-semibold">{selectedThreat.count}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Vehicle Type</p>
                        <p className="font-medium">{selectedThreat.vehicle.vehicleType || "Unknown"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="space-y-2">
                <Label htmlFor="registry-priority" data-testid="label-registry-priority">Priority</Label>
                <Select value={registryPriority} onValueChange={setRegistryPriority}>
                  <SelectTrigger id="registry-priority" data-testid="select-registry-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="registry-notes" data-testid="label-registry-notes">Investigation Notes</Label>
                <Textarea
                  id="registry-notes"
                  placeholder="Enter notes about this threat..."
                  value={registryNotes}
                  onChange={(e) => setRegistryNotes(e.target.value)}
                  rows={3}
                  data-testid="input-registry-notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => setRegistryDialogOpen(false)}
                data-testid="button-cancel-registry"
              >
                Cancel
              </Button>
              <Button
                onClick={() => addToRegistryMutation.mutate()}
                disabled={addToRegistryMutation.isPending}
                data-testid="button-confirm-registry"
              >
                {addToRegistryMutation.isPending ? "Adding..." : "Add to Registry"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
