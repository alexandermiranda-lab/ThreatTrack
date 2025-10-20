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
  Share2,
  Tag,
  History,
  BarChart3,
  Link as LinkIcon,
  Database,
  MapPin,
  Clock,
  HardDrive,
  User as UserIcon,
  FileVideo,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { AnalysisWithVehicles, VehicleWithPlates } from "@shared/schema";
import { format } from "date-fns";

export default function ThreatsPage() {
  const { toast } = useToast();
  const [selectedTab, setSelectedTab] = useState("threats");
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithPlates | null>(null);
  const [customLabel, setCustomLabel] = useState("");

  // Fetch all analyses
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  const { data: usageData } = useQuery<{
    usage: { videoCount: number };
    limit: number;
    remaining: number;
  }>({
    queryKey: ["/api/user/usage"],
  });

  // Calculate threat statistics
  const getThreatVehicles = () => {
    if (!analyses) return [];
    
    const threatVehicles: Array<{
      vehicle: VehicleWithPlates;
      analysisId: string;
      filename: string;
      count: number;
      threatLevel: string;
    }> = [];

    analyses.forEach(analysis => {
      // Skip analyses without vehicles data
      if (!analysis.vehicles || analysis.vehicles.length === 0) {
        return;
      }

      const plateMap = new Map<string, number>();
      
      analysis.vehicles.forEach(vehicle => {
        vehicle.plates?.forEach(plate => {
          plateMap.set(plate.plateNumber, (plateMap.get(plate.plateNumber) || 0) + 1);
        });
      });

      analysis.vehicles.forEach(vehicle => {
        vehicle.plates?.forEach(plate => {
          const count = plateMap.get(plate.plateNumber) || 0;
          if (count >= 3) { // Threshold for threat
            threatVehicles.push({
              vehicle,
              analysisId: analysis.id,
              filename: analysis.filename,
              count,
              threatLevel: count >= 5 ? "High" : count >= 3 ? "Medium" : "Low",
            });
          }
        });
      });
    });

    return threatVehicles;
  };

  const threatVehicles = getThreatVehicles();
  const completedAnalyses = analyses?.filter(a => a.status === "completed") || [];

  const handleLabelVehicle = (vehicle: VehicleWithPlates) => {
    setSelectedVehicle(vehicle);
    setLabelDialogOpen(true);
  };

  const saveLabelMutation = useMutation({
    mutationFn: async (data: { vehicleId: string; label: string }) => {
      // This would save to backend - for now just show toast
      return Promise.resolve();
    },
    onSuccess: () => {
      toast({
        title: "Label saved",
        description: "Vehicle has been labeled successfully.",
      });
      setLabelDialogOpen(false);
      setCustomLabel("");
    },
  });

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1920px] mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3" data-testid="text-page-title">
            <AlertTriangle className="w-8 h-8 text-primary" />
            Threat Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive threat analysis, sharing, and tracking
          </p>
        </div>

        {/* Main Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
            <TabsTrigger value="threats" data-testid="tab-threats">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Threats
            </TabsTrigger>
            <TabsTrigger value="sharing" data-testid="tab-sharing">
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </TabsTrigger>
            <TabsTrigger value="labeling" data-testid="tab-labeling">
              <Tag className="w-4 h-4 mr-2" />
              Labels
            </TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">
              <History className="w-4 h-4 mr-2" />
              History
            </TabsTrigger>
            <TabsTrigger value="usage" data-testid="tab-usage">
              <BarChart3 className="w-4 h-4 mr-2" />
              Usage
            </TabsTrigger>
            <TabsTrigger value="connectivity" data-testid="tab-connectivity">
              <LinkIcon className="w-4 h-4 mr-2" />
              APIs
            </TabsTrigger>
            <TabsTrigger value="archive" data-testid="tab-archive">
              <Database className="w-4 h-4 mr-2" />
              Archive
            </TabsTrigger>
          </TabsList>

          {/* Threat History Tab */}
          <TabsContent value="threats" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Identified Threats</CardTitle>
                <CardDescription>
                  Vehicles identified as potential threats based on appearance frequency
                </CardDescription>
              </CardHeader>
              <CardContent>
                {threatVehicles.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
                    <p className="text-muted-foreground">No threats detected</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {threatVehicles.map((threat, idx) => (
                      <Card key={idx} className="p-4">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant={
                                  threat.threatLevel === "High" ? "destructive" :
                                  threat.threatLevel === "Medium" ? "default" :
                                  "secondary"
                                }
                              >
                                {threat.threatLevel} Threat
                              </Badge>
                              <span className="font-semibold">
                                {threat.vehicle.vehicleType} - {threat.vehicle.color}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-sm">
                              <div>
                                <p className="text-muted-foreground">Video</p>
                                <p className="font-medium truncate">{threat.filename}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">License Plate</p>
                                <p className="font-medium">
                                  {threat.vehicle.plates?.[0]?.plateNumber || "N/A"}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Appearances</p>
                                <p className="font-medium">{threat.count}x</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Model</p>
                                <p className="font-medium">{threat.vehicle.vehicleModel || "Unknown"}</p>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleLabelVehicle(threat.vehicle)}
                            data-testid={`button-label-${idx}`}
                          >
                            <Tag className="w-4 h-4 mr-2" />
                            Label
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sharing Tab */}
          <TabsContent value="sharing" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserIcon className="w-5 h-5" />
                    Internal Sharing
                  </CardTitle>
                  <CardDescription>
                    Share threat data with other users on the platform
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Coming soon: Share specific threat vehicles or entire analyses with team members
                  </p>
                  <Button variant="outline" disabled className="w-full">
                    Share with Users
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Share2 className="w-5 h-5" />
                    External Sharing
                  </CardTitle>
                  <CardDescription>
                    Share reports securely with anyone via OTP
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Create secure, one-time password protected links to share reports externally
                  </p>
                  <Button asChild className="w-full">
                    <a href="/shares">Go to Secure Sharing</a>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Labeling Tab */}
          <TabsContent value="labeling" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Vehicle Labeling System</CardTitle>
                <CardDescription>
                  Classify and tag vehicles for better tracking
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <div className="p-4 border rounded-lg">
                    <Badge className="mb-2">Suspicious</Badge>
                    <p className="text-sm text-muted-foreground">
                      Vehicles showing suspicious patterns
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Badge variant="destructive" className="mb-2">High Risk</Badge>
                    <p className="text-sm text-muted-foreground">
                      Confirmed threats or high-frequency appearances
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Badge variant="secondary" className="mb-2">Authorized</Badge>
                    <p className="text-sm text-muted-foreground">
                      Known and authorized vehicles
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Badge variant="outline" className="mb-2">Under Review</Badge>
                    <p className="text-sm text-muted-foreground">
                      Vehicles pending investigation
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Badge className="mb-2">False Positive</Badge>
                    <p className="text-sm text-muted-foreground">
                      Misidentified or non-threatening
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <Badge variant="secondary" className="mb-2">Custom</Badge>
                    <p className="text-sm text-muted-foreground">
                      User-defined labels
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Analysis History</CardTitle>
                <CardDescription>
                  Complete record of all video analyses
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!completedAnalyses || completedAnalyses.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No analysis history yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {completedAnalyses.map((analysis) => (
                      <Card key={analysis.id} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">{analysis.filename}</h3>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-sm">
                              <div>
                                <p className="text-muted-foreground">Date</p>
                                <p>{format(new Date(analysis.uploadedAt), "MMM d, yyyy")}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Vehicles</p>
                                <p>{analysis.vehicles?.length || 0}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Duration</p>
                                <p>{analysis.duration ? `${Math.round(analysis.duration)}s` : "N/A"}</p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Status</p>
                                <Badge variant="default">{analysis.status}</Badge>
                              </div>
                            </div>
                          </div>
                          <Button asChild variant="outline" size="sm">
                            <a href={`/analysis/${analysis.id}`}>View</a>
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Usage Tab */}
          <TabsContent value="usage" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Videos Analyzed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {usageData?.usage?.videoCount || 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {usageData?.limit === -1 
                      ? "Unlimited plan" 
                      : `of ${usageData?.limit || 0} limit`}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Vehicles Detected
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold">
                    {analyses?.reduce((sum, a) => sum + (a.vehicles?.length || 0), 0) || 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Across all analyses
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Threats Identified
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-destructive">
                    {threatVehicles.length}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    High & medium risk vehicles
                  </p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Third-Party Connectivity Tab */}
          <TabsContent value="connectivity" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Third-Party Integrations</CardTitle>
                <CardDescription>
                  Connect with external platforms and services
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Law Enforcement APIs</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Connect to law enforcement databases for plate verification
                    </p>
                    <Button variant="outline" size="sm" disabled>
                      Configure
                    </Button>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Security Systems</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Integration with existing security infrastructure
                    </p>
                    <Button variant="outline" size="sm" disabled>
                      Configure
                    </Button>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">Webhook Notifications</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Real-time alerts to your systems when threats are detected
                    </p>
                    <Button variant="outline" size="sm" disabled>
                      Configure
                    </Button>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <h3 className="font-semibold mb-2">API Access</h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Programmatic access to analysis data and threat information
                    </p>
                    <Button variant="outline" size="sm" disabled>
                      Generate Key
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Video Archive Tab */}
          <TabsContent value="archive" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Video Archive</CardTitle>
                <CardDescription>
                  Complete metadata and information for all uploaded videos
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!analyses || analyses.length === 0 ? (
                  <div className="text-center py-12">
                    <Database className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No videos in archive</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {analyses.map((analysis) => (
                      <Card key={analysis.id} className="p-4">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold text-lg">{analysis.filename}</h3>
                            <Badge>{analysis.status}</Badge>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-sm">
                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <Clock className="w-4 h-4" />
                                <span>Uploaded</span>
                              </div>
                              <p className="font-medium">
                                {format(new Date(analysis.uploadedAt), "MMM d, yyyy HH:mm")}
                              </p>
                            </div>

                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <FileVideo className="w-4 h-4" />
                                <span>Vehicles</span>
                              </div>
                              <p className="font-medium">
                                {analysis.vehicles?.length || 0}
                              </p>
                            </div>

                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <FileVideo className="w-4 h-4" />
                                <span>Frames</span>
                              </div>
                              <p className="font-medium">{analysis.frameCount || "N/A"}</p>
                            </div>

                            <div>
                              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                <Clock className="w-4 h-4" />
                                <span>Duration</span>
                              </div>
                              <p className="font-medium">
                                {analysis.duration ? `${Math.round(analysis.duration)}s` : "N/A"}
                              </p>
                            </div>

                            {(analysis.latitude && analysis.longitude) && (
                              <div>
                                <div className="flex items-center gap-2 text-muted-foreground mb-1">
                                  <MapPin className="w-4 h-4" />
                                  <span>Location</span>
                                </div>
                                <p className="font-medium truncate">
                                  {analysis.locationName || 
                                   `${analysis.latitude.toFixed(4)}, ${analysis.longitude.toFixed(4)}`}
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Additional Metadata */}
                          {(analysis.recordedAt || analysis.cameraSource || analysis.weatherConditions) ? (
                            <div className="pt-4 border-t grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                              {analysis.recordedAt ? (
                                <div>
                                  <p className="text-muted-foreground">Recording Date</p>
                                  <p className="font-medium">
                                    {format(new Date(analysis.recordedAt), "MMM d, yyyy")}
                                  </p>
                                </div>
                              ) : null}
                              {analysis.cameraSource ? (
                                <div>
                                  <p className="text-muted-foreground">Camera Source</p>
                                  <p className="font-medium">{analysis.cameraSource}</p>
                                </div>
                              ) : null}
                              {analysis.weatherConditions ? (
                                <div>
                                  <p className="text-muted-foreground">Weather</p>
                                  <p className="font-medium">{analysis.weatherConditions}</p>
                                </div>
                              ) : null}
                            </div>
                          ) : null}

                          {/* Tags */}
                          {analysis.tags && Array.isArray(analysis.tags) && analysis.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {analysis.tags.map((tag: string, i: number) => (
                                <Badge key={i} variant="outline">{tag}</Badge>
                              ))}
                            </div>
                          )}

                          {/* Notes */}
                          {analysis.notes && (
                            <div className="pt-2 border-t">
                              <p className="text-sm text-muted-foreground">Notes</p>
                              <p className="text-sm mt-1">{analysis.notes}</p>
                            </div>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Label Dialog */}
      <Dialog open={labelDialogOpen} onOpenChange={setLabelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Label Vehicle</DialogTitle>
            <DialogDescription>
              Assign a label to this vehicle for better tracking
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="preset-label">Preset Labels</Label>
              <Select>
                <SelectTrigger id="preset-label">
                  <SelectValue placeholder="Choose a preset label..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="suspicious">Suspicious</SelectItem>
                  <SelectItem value="high-risk">High Risk</SelectItem>
                  <SelectItem value="authorized">Authorized</SelectItem>
                  <SelectItem value="under-review">Under Review</SelectItem>
                  <SelectItem value="false-positive">False Positive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-label">Or Custom Label</Label>
              <Input
                id="custom-label"
                placeholder="Enter custom label..."
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setLabelDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => saveLabelMutation.mutate({ 
              vehicleId: selectedVehicle?.id || "", 
              label: customLabel 
            })}>
              Save Label
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
