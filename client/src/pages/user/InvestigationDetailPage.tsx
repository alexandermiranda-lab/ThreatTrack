import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { InvestigationWithAnalyses, AnalysisWithVehicles } from "@shared/schema";
import { 
  ArrowLeft,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Trash2,
  FileText,
  Car,
  Calendar,
  MapPin,
  Edit,
} from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function InvestigationDetailPage() {
  const [, params] = useRoute("/user/investigations/:id");
  const investigationId = params?.id;
  const [addAnalysisDialogOpen, setAddAnalysisDialogOpen] = useState(false);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [findings, setFindings] = useState("");
  const [notes, setNotes] = useState("");
  const { toast } = useToast();

  const { data: investigation, isLoading } = useQuery<InvestigationWithAnalyses>({
    queryKey: ["/api/investigations", investigationId],
    enabled: !!investigationId,
  });

  const { data: userAnalyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { findings?: string; notes?: string }) => {
      return await apiRequest(`/api/investigations/${investigationId}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId] });
      toast({
        title: "Success",
        description: "Investigation updated successfully",
      });
      setEditDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update investigation",
        variant: "destructive",
      });
    },
  });

  const addAnalysisMutation = useMutation({
    mutationFn: async (analysisId: string) => {
      return await apiRequest(`/api/investigations/${investigationId}/analyses`, "POST", { analysisId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId] });
      toast({
        title: "Success",
        description: "Analysis added to investigation",
      });
      setAddAnalysisDialogOpen(false);
      setSelectedAnalysisId("");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add analysis",
        variant: "destructive",
      });
    },
  });

  const removeAnalysisMutation = useMutation({
    mutationFn: async (linkId: string) => {
      return await apiRequest(`/api/investigations/${investigationId}/analyses/${linkId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId] });
      toast({
        title: "Success",
        description: "Analysis removed from investigation",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove analysis",
        variant: "destructive",
      });
    },
  });

  const closeMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/investigations/${investigationId}/close`, "POST");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId] });
      toast({
        title: "Success",
        description: "Investigation closed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to close investigation",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <Clock className="w-12 h-12 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Loading investigation...</p>
        </div>
      </div>
    );
  }

  if (!investigation) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <AlertTriangle className="w-12 h-12 mx-auto text-destructive mb-4" />
          <p className="text-muted-foreground">Investigation not found</p>
          <Button className="mt-4" asChild>
            <Link href="/user/investigations">Back to Investigations</Link>
          </Button>
        </div>
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Clock className="w-4 h-4 text-blue-600" />;
      case "closed":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getPriorityVariant = (priority: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (priority) {
      case "urgent":
        return "destructive";
      case "high":
        return "default";
      case "normal":
        return "secondary";
      case "low":
        return "outline";
      default:
        return "outline";
    }
  };

  const getTargetDisplay = () => {
    if (investigation.targetLicensePlate) return investigation.targetLicensePlate;
    if (investigation.targetDescription) return investigation.targetDescription;
    if (investigation.targetVehicleMake || investigation.targetVehicleModel) {
      return `${investigation.targetVehicleColor || ''} ${investigation.targetVehicleMake || ''} ${investigation.targetVehicleModel || ''}`.trim();
    }
    return "No target specified";
  };

  const availableAnalyses = userAnalyses?.filter(
    analysis => !investigation.analyses?.some(ia => ia.analysisId === analysis.id)
  ) || [];

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" asChild data-testid="button-back">
          <Link href="/user/investigations">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold" data-testid="heading-investigation-name">{investigation.name}</h1>
          <p className="text-muted-foreground">{investigation.description || "No description"}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Investigation Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant={investigation.status === "active" ? "default" : "secondary"}>
                {getStatusIcon(investigation.status)}
                <span className="ml-1 capitalize">{investigation.status}</span>
              </Badge>
              <Badge variant={getPriorityVariant(investigation.priority)}>
                <AlertTriangle className="w-3 h-3 mr-1" />
                {investigation.priority}
              </Badge>
              {investigation.targetType && (
                <Badge variant="outline">
                  {investigation.targetType.replace('_', ' ')}
                </Badge>
              )}
            </div>

            <div className="grid gap-4 text-sm">
              <div>
                <span className="font-medium">Target:</span> {getTargetDisplay()}
              </div>
              {investigation.threatRegistry && (
                <div>
                  <span className="font-medium">Threat Registry Entry:</span>{" "}
                  {investigation.threatRegistry.plateNumber} ({investigation.threatRegistry.vehicleMake} {investigation.threatRegistry.vehicleModel})
                </div>
              )}
              <div>
                <span className="font-medium">Created:</span>{" "}
                {format(new Date(investigation.createdAt), "MMM d, yyyy 'at' h:mm a")}
              </div>
              {investigation.closedAt && (
                <div>
                  <span className="font-medium">Closed:</span>{" "}
                  {format(new Date(investigation.closedAt), "MMM d, yyyy 'at' h:mm a")}
                </div>
              )}
              <div>
                <span className="font-medium">Last Updated:</span>{" "}
                {format(new Date(investigation.updatedAt), "MMM d, yyyy 'at' h:mm a")}
              </div>
            </div>

            {investigation.findings && (
              <div>
                <h4 className="font-medium mb-2">Findings</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{investigation.findings}</p>
              </div>
            )}

            {investigation.notes && (
              <div>
                <h4 className="font-medium mb-2">Notes</h4>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{investigation.notes}</p>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => {
                      setFindings(investigation.findings || "");
                      setNotes(investigation.notes || "");
                    }}
                    data-testid="button-edit-investigation"
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Details
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Edit Investigation</DialogTitle>
                    <DialogDescription>
                      Update findings and notes for this investigation
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Findings</label>
                      <Textarea
                        value={findings}
                        onChange={(e) => setFindings(e.target.value)}
                        placeholder="Document your findings..."
                        rows={4}
                        data-testid="input-findings"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Notes</label>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Additional notes..."
                        rows={4}
                        data-testid="input-notes"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      variant="outline" 
                      onClick={() => setEditDialogOpen(false)}
                      data-testid="button-cancel-edit"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() => updateMutation.mutate({ findings, notes })}
                      disabled={updateMutation.isPending}
                      data-testid="button-save-edit"
                    >
                      {updateMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {investigation.status === "active" && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" data-testid="button-close-investigation">
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Close Investigation
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Close Investigation?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will mark the investigation as closed. You can still view it later.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel data-testid="button-cancel-close">Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => closeMutation.mutate()}
                        data-testid="button-confirm-close"
                      >
                        Close Investigation
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Date & Time Filters</CardTitle>
            <CardDescription>Temporal search criteria</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {investigation.dateRangeStart && (
              <div>
                <span className="font-medium">Date From:</span>{" "}
                {format(new Date(investigation.dateRangeStart), "MMM d, yyyy")}
              </div>
            )}
            {investigation.dateRangeEnd && (
              <div>
                <span className="font-medium">Date To:</span>{" "}
                {format(new Date(investigation.dateRangeEnd), "MMM d, yyyy")}
              </div>
            )}
            {investigation.timeOfDayStart && (
              <div>
                <span className="font-medium">Time From:</span> {investigation.timeOfDayStart}
              </div>
            )}
            {investigation.timeOfDayEnd && (
              <div>
                <span className="font-medium">Time To:</span> {investigation.timeOfDayEnd}
              </div>
            )}
            {!investigation.dateRangeStart && 
             !investigation.dateRangeEnd && 
             !investigation.timeOfDayStart && 
             !investigation.timeOfDayEnd && (
              <p className="text-muted-foreground">No date/time filters set</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Linked Analyses ({investigation.analyses?.length || 0})</CardTitle>
              <CardDescription>Video analyses included in this investigation</CardDescription>
            </div>
            <Dialog open={addAnalysisDialogOpen} onOpenChange={setAddAnalysisDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="button-add-analysis">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Analysis
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Analysis to Investigation</DialogTitle>
                  <DialogDescription>
                    Select an analysis to link to this investigation
                  </DialogDescription>
                </DialogHeader>
                <Select value={selectedAnalysisId} onValueChange={setSelectedAnalysisId}>
                  <SelectTrigger data-testid="select-analysis">
                    <SelectValue placeholder="Select an analysis" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableAnalyses.length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        No available analyses
                      </div>
                    ) : (
                      availableAnalyses.map((analysis) => (
                        <SelectItem key={analysis.id} value={analysis.id}>
                          {analysis.filename} - {format(new Date(analysis.uploadedAt), "MMM d, yyyy")}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      setAddAnalysisDialogOpen(false);
                      setSelectedAnalysisId("");
                    }}
                    data-testid="button-cancel-add"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => selectedAnalysisId && addAnalysisMutation.mutate(selectedAnalysisId)}
                    disabled={!selectedAnalysisId || addAnalysisMutation.isPending}
                    data-testid="button-confirm-add"
                  >
                    {addAnalysisMutation.isPending ? "Adding..." : "Add to Investigation"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {!investigation.analyses || investigation.analyses.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">No analyses linked yet</p>
              <Button 
                size="sm" 
                onClick={() => setAddAnalysisDialogOpen(true)}
                data-testid="button-add-first-analysis"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add First Analysis
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {investigation.analyses.map((invAnalysis) => {
                const analysis = invAnalysis.analysis;
                return (
                  <Card key={invAnalysis.id} className="hover-elevate" data-testid={`card-analysis-${analysis.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            <h4 className="font-medium">{analysis.filename}</h4>
                          </div>
                          <div className="grid gap-2 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <Car className="w-3 h-3" />
                              {analysis.vehicles?.length || 0} vehicles detected
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(analysis.uploadedAt), "MMM d, yyyy 'at' h:mm a")}
                            </div>
                            {analysis.metadata && typeof analysis.metadata === 'object' && 'location' in analysis.metadata && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3 h-3" />
                                {String(analysis.metadata.location)}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            asChild
                            data-testid={`button-view-analysis-${analysis.id}`}
                          >
                            <Link href={`/user/analyses/${analysis.id}`}>
                              <Eye className="w-3 h-3 mr-1" />
                              View
                            </Link>
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                data-testid={`button-remove-analysis-${analysis.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove Analysis?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will unlink "{analysis.filename}" from this investigation.
                                  The analysis itself will not be deleted.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel data-testid="button-cancel-remove">Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => removeAnalysisMutation.mutate(invAnalysis.id)}
                                  data-testid="button-confirm-remove"
                                >
                                  Remove
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
