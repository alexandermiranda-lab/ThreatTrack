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
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle,
  Tag,
  Car,
  Shield,
  Eye,
  Database,
  Plus,
} from "lucide-react";
import type { AnalysisWithVehicles, VehicleWithPlates } from "@shared/schema";
import { Link } from "wouter";

const PRESET_LABELS = [
  { value: "suspicious", label: "Suspicious", color: "text-orange-600" },
  { value: "high_risk", label: "High Risk", color: "text-destructive" },
  { value: "authorized", label: "Authorized", color: "text-green-600" },
  { value: "monitor", label: "Monitor", color: "text-blue-600" },
  { value: "vip", label: "VIP", color: "text-purple-600" },
  { value: "custom", label: "Custom", color: "text-gray-600" },
];

export default function SimplifiedThreatsPage() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("threats");
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<{ vehicle: VehicleWithPlates; analysisId: string } | null>(null);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [customLabel, setCustomLabel] = useState("");
  const [labelNotes, setLabelNotes] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [registryDialogOpen, setRegistryDialogOpen] = useState(false);
  const [selectedThreat, setSelectedThreat] = useState<typeof filteredThreats[0] | null>(null);
  const [registryNotes, setRegistryNotes] = useState("");
  const [registryPriority, setRegistryPriority] = useState("high");

  // Fetch all analyses
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Calculate threat vehicles
  const getThreatVehicles = () => {
    if (!analyses) return [];
    
    const threatVehicles: Array<{
      vehicle: VehicleWithPlates;
      analysisId: string;
      analysisFilename: string;
      count: number;
      threatLevel: string;
      plateNumber: string;
    }> = [];

    analyses.forEach(analysis => {
      if (!analysis.vehicles || analysis.vehicles.length === 0) return;

      const plateMap = new Map<string, number>();
      
      analysis.vehicles.forEach(vehicle => {
        vehicle.plates?.forEach(plate => {
          plateMap.set(plate.plateNumber, (plateMap.get(plate.plateNumber) || 0) + 1);
        });
      });

      analysis.vehicles.forEach(vehicle => {
        vehicle.plates?.forEach(plate => {
          const count = plateMap.get(plate.plateNumber) || 0;
          if (count >= 3) {
            threatVehicles.push({
              vehicle,
              analysisId: analysis.id,
              analysisFilename: analysis.filename,
              count,
              threatLevel: count >= 5 ? "High" : "Medium",
              plateNumber: plate.plateNumber,
            });
          }
        });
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

  const handleLabelVehicle = (vehicle: VehicleWithPlates, analysisId: string) => {
    setSelectedVehicle({ vehicle, analysisId });
    setLabelDialogOpen(true);
  };

  const saveLabelMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVehicle) throw new Error("No vehicle selected");
      
      const label = selectedLabel === "custom" ? customLabel : selectedLabel;
      if (!label) throw new Error("Label is required");

      return await apiRequest(`/api/vehicles/${selectedVehicle.vehicle.id}/label`, "POST", {
        label,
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
      setSelectedLabel("");
      setCustomLabel("");
      setLabelNotes("");
      setSelectedVehicle(null);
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
        vehicleMake: vehicle.vehicleMake,
        vehicleModel: vehicle.vehicleModel,
        highestThreatLevel: selectedThreat.threatLevel.toLowerCase(),
        currentThreatLevel: selectedThreat.threatLevel.toLowerCase(),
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
    setRegistryPriority(threat.threatLevel === "High" ? "critical" : "high");
    setRegistryDialogOpen(true);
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Threats</p>
                  <p className="text-2xl font-bold">{threatVehicles.length}</p>
                </div>
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">High Threat</p>
                  <p className="text-2xl font-bold text-destructive">
                    {threatVehicles.filter(t => t.threatLevel === "High").length}
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Medium Threat</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {threatVehicles.filter(t => t.threatLevel === "Medium").length}
                  </p>
                </div>
                <AlertTriangle className="w-8 h-8 text-orange-600" />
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
            <TabsTrigger value="labeling" data-testid="tab-labeling">
              <Tag className="w-4 h-4 mr-2" />
              Vehicle Labels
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
                        : "Threats appear when vehicles are detected 3+ times in an analysis"}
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
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center gap-3">
                            <Badge variant={threat.threatLevel === "High" ? "destructive" : "default"}>
                              {threat.threatLevel} Threat
                            </Badge>
                            <span className="text-lg font-mono font-bold">{threat.plateNumber}</span>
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
                            data-testid={`button-add-registry-${threat.vehicle.id}`}
                          >
                            <Database className="w-4 h-4 mr-2" />
                            Add to Registry
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLabelVehicle(threat.vehicle, threat.analysisId)}
                            data-testid={`button-label-${threat.vehicle.id}`}
                          >
                            <Tag className="w-4 h-4 mr-2" />
                            Label
                          </Button>
                          <Link href={`/analyses/${threat.analysisId}`}>
                            <Button size="sm" variant="outline" className="w-full">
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

          {/* Labeling Tab */}
          <TabsContent value="labeling" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Classification</CardTitle>
                <CardDescription>
                  Label vehicles to organize and track them across analyses
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {PRESET_LABELS.filter(l => l.value !== "custom").map(label => (
                      <Card key={label.value} className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className={`font-semibold ${label.color}`}>{label.label}</p>
                            <p className="text-xs text-muted-foreground mt-1">Quick label option</p>
                          </div>
                          <Tag className={`w-5 h-5 ${label.color}`} />
                        </div>
                      </Card>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground text-center py-4">
                    To label a vehicle, go to the <strong>Active Threats</strong> tab and click the Label button on any vehicle.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Label Dialog */}
        <Dialog open={labelDialogOpen} onOpenChange={setLabelDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Label Vehicle</DialogTitle>
              <DialogDescription>
                Add a classification label to track this vehicle
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Label Type</Label>
                <Select value={selectedLabel} onValueChange={setSelectedLabel}>
                  <SelectTrigger data-testid="select-label-type">
                    <SelectValue placeholder="Select a label" />
                  </SelectTrigger>
                  <SelectContent>
                    {PRESET_LABELS.map(label => (
                      <SelectItem key={label.value} value={label.value}>
                        {label.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {selectedLabel === "custom" && (
                <div className="space-y-2">
                  <Label htmlFor="custom-label">Custom Label</Label>
                  <Input
                    id="custom-label"
                    placeholder="Enter custom label"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    data-testid="input-custom-label"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Input
                  id="notes"
                  placeholder="Add notes about this vehicle"
                  value={labelNotes}
                  onChange={(e) => setLabelNotes(e.target.value)}
                  data-testid="input-label-notes"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLabelDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => saveLabelMutation.mutate()}
                disabled={!selectedLabel || (selectedLabel === "custom" && !customLabel) || saveLabelMutation.isPending}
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
                        <p className="text-muted-foreground">Threat Level</p>
                        <Badge variant={selectedThreat.threatLevel === "High" ? "destructive" : "default"}>
                          {selectedThreat.threatLevel}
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
                <Input
                  id="registry-notes"
                  placeholder="Enter notes about this threat..."
                  value={registryNotes}
                  onChange={(e) => setRegistryNotes(e.target.value)}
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
