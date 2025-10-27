import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Link as LinkIcon,
  Image,
  File,
  ClipboardList,
  Target,
  Layers,
  BookOpen,
  PlayCircle,
  PauseCircle,
  CheckCircleIcon,
  XCircle,
  Network,
  TrendingUp,
  Activity,
  Zap,
  Download,
  Video,
  Camera,
  CloudRain,
} from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type InvestigationEvidence = {
  id: string;
  investigationId: string;
  type: string;
  analysisId?: string | null;
  communityAnalysisId?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  mimeType?: string | null;
  title?: string | null;
  content?: string | null;
  url?: string | null;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

type InvestigationPhase = {
  id: string;
  investigationId: string;
  name: string;
  description?: string | null;
  order: number;
  status: string;
  tasks: Array<{ id: string; description: string; completed: boolean; notes?: string }>;
  findings?: string | null;
  notes?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type InvestigationTactic = {
  id: string;
  investigationId: string;
  name: string;
  category: string;
  description?: string | null;
  methodology?: string | null;
  findings?: string | null;
  effectiveness?: string | null;
  appliedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

type InvestigationTemplate = {
  id: string;
  name: string;
  description: string;
  category: string;
  defaultPhases: Array<{ name: string; description: string; tasks: string[] }>;
  defaultTactics: Array<{ name: string; category: string; description: string }>;
  requiredEvidence: string[];
  icon?: string | null;
  isPublic: boolean;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
};

type CrossAnalysisCorrelation = {
  id: string;
  investigationId?: string | null;
  licensePlate?: string | null;
  vehicleDescription: string;
  confidenceScore: number;
  matchType: string;
  analysisIds: string[];
  vehicleIds: string[];
  appearances: number;
  firstSeenAt?: string | null;
  lastSeenAt?: string | null;
  timeSpan?: number | null;
  locations: string[];
  estimatedRoute?: string | null;
  threatEscalation: boolean;
  maxThreatLevel?: string | null;
  threatPattern?: string | null;
  correlationNotes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export default function InvestigationDetailPage() {
  const [, params] = useRoute("/user/investigations/:id");
  const investigationId = params?.id;
  const [activeTab, setActiveTab] = useState("overview");
  
  // Overview tab state
  const [addAnalysisDialogOpen, setAddAnalysisDialogOpen] = useState(false);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [findings, setFindings] = useState("");
  const [notes, setNotes] = useState("");
  
  // Evidence tab state
  const [evidenceDialogOpen, setEvidenceDialogOpen] = useState(false);
  const [evidenceType, setEvidenceType] = useState<string>("note");
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceContent, setEvidenceContent] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [evidenceAnalysisId, setEvidenceAnalysisId] = useState("");
  
  // Phase tab state
  const [phaseDialogOpen, setPhaseDialogOpen] = useState(false);
  const [phaseName, setPhaseName] = useState("");
  const [phaseDescription, setPhaseDescription] = useState("");
  
  // Tactic tab state
  const [tacticDialogOpen, setTacticDialogOpen] = useState(false);
  const [tacticName, setTacticName] = useState("");
  const [tacticCategory, setTacticCategory] = useState("surveillance_detection");
  const [tacticDescription, setTacticDescription] = useState("");
  const [tacticMethodology, setTacticMethodology] = useState("");
  
  const { toast } = useToast();

  const { data: investigation, isLoading } = useQuery<InvestigationWithAnalyses>({
    queryKey: ["/api/investigations", investigationId],
    enabled: !!investigationId,
  });

  const { data: userAnalyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  const { data: evidence = [] } = useQuery<InvestigationEvidence[]>({
    queryKey: ["/api/investigations", investigationId, "evidence"],
    enabled: !!investigationId,
  });

  const { data: phases = [] } = useQuery<InvestigationPhase[]>({
    queryKey: ["/api/investigations", investigationId, "phases"],
    enabled: !!investigationId,
  });

  const { data: tactics = [] } = useQuery<InvestigationTactic[]>({
    queryKey: ["/api/investigations", investigationId, "tactics"],
    enabled: !!investigationId,
  });

  const { data: templates = [] } = useQuery<InvestigationTemplate[]>({
    queryKey: ["/api/investigation-templates"],
  });

  const { data: correlations = [] } = useQuery<CrossAnalysisCorrelation[]>({
    queryKey: ["/api/investigations", investigationId, "correlations"],
    enabled: !!investigationId,
  });

  const runCorrelationMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/investigations/${investigationId}/correlate`, "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "correlations"] });
      toast({
        title: "Success",
        description: "Correlation analysis completed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to run correlation analysis",
        variant: "destructive",
      });
    },
  });

  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const handleGenerateReport = async () => {
    try {
      setIsGeneratingReport(true);
      const response = await fetch(`/api/investigations/${investigationId}/correlations/report`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to generate report');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `correlation-report-${investigation?.title || 'investigation'}-${Date.now()}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Success",
        description: "Correlation report generated successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate report",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingReport(false);
    }
  };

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

  const addEvidenceMutation = useMutation({
    mutationFn: async (data: {
      type: string;
      title?: string;
      content?: string;
      url?: string;
      analysisId?: string;
    }) => {
      return await apiRequest(`/api/investigations/${investigationId}/evidence`, "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "evidence"] });
      toast({
        title: "Success",
        description: "Evidence added successfully",
      });
      resetEvidenceForm();
      setEvidenceDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add evidence",
        variant: "destructive",
      });
    },
  });

  const deleteEvidenceMutation = useMutation({
    mutationFn: async (evidenceId: string) => {
      return await apiRequest(`/api/investigations/evidence/${evidenceId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "evidence"] });
      toast({
        title: "Success",
        description: "Evidence removed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove evidence",
        variant: "destructive",
      });
    },
  });

  const addPhaseMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; order: number }) => {
      return await apiRequest(`/api/investigations/${investigationId}/phases`, "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "phases"] });
      toast({
        title: "Success",
        description: "Phase added successfully",
      });
      resetPhaseForm();
      setPhaseDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add phase",
        variant: "destructive",
      });
    },
  });

  const updatePhaseMutation = useMutation({
    mutationFn: async ({ phaseId, data }: { phaseId: string; data: { status?: string; findings?: string; notes?: string } }) => {
      return await apiRequest(`/api/investigations/phases/${phaseId}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "phases"] });
      toast({
        title: "Success",
        description: "Phase updated successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update phase",
        variant: "destructive",
      });
    },
  });

  const deletePhaseMutation = useMutation({
    mutationFn: async (phaseId: string) => {
      return await apiRequest(`/api/investigations/phases/${phaseId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "phases"] });
      toast({
        title: "Success",
        description: "Phase removed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove phase",
        variant: "destructive",
      });
    },
  });

  const addTacticMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      category: string;
      description?: string;
      methodology?: string;
    }) => {
      return await apiRequest(`/api/investigations/${investigationId}/tactics`, "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "tactics"] });
      toast({
        title: "Success",
        description: "Tactic added successfully",
      });
      resetTacticForm();
      setTacticDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add tactic",
        variant: "destructive",
      });
    },
  });

  const deleteTacticMutation = useMutation({
    mutationFn: async (tacticId: string) => {
      return await apiRequest(`/api/investigations/tactics/${tacticId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "tactics"] });
      toast({
        title: "Success",
        description: "Tactic removed successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove tactic",
        variant: "destructive",
      });
    },
  });

  const applyTemplateMutation = useMutation({
    mutationFn: async (templateId: string) => {
      return await apiRequest(`/api/investigations/${investigationId}/apply-template/${templateId}`, "POST");
    },
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "phases"] });
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", investigationId, "tactics"] });
      toast({
        title: "Success",
        description: `Applied template: ${response.phases?.length || 0} phases and ${response.tactics?.length || 0} tactics created`,
      });
      setActiveTab("phases"); // Switch to phases tab to show results
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to apply template",
        variant: "destructive",
      });
    },
  });

  const resetEvidenceForm = () => {
    setEvidenceType("note");
    setEvidenceTitle("");
    setEvidenceContent("");
    setEvidenceUrl("");
    setEvidenceAnalysisId("");
  };

  const resetPhaseForm = () => {
    setPhaseName("");
    setPhaseDescription("");
  };

  const resetTacticForm = () => {
    setTacticName("");
    setTacticCategory("surveillance_detection");
    setTacticDescription("");
    setTacticMethodology("");
  };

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
          <Button className="mt-4" asChild data-testid="button-not-found-back">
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

  const getEvidenceIcon = (type: string) => {
    switch (type) {
      case "video_analysis":
      case "community_analysis":
        return <FileText className="w-4 h-4" />;
      case "document":
        return <File className="w-4 h-4" />;
      case "note":
        return <ClipboardList className="w-4 h-4" />;
      case "image":
        return <Image className="w-4 h-4" />;
      case "link":
        return <LinkIcon className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getPhaseStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircleIcon className="w-4 h-4 text-green-600" />;
      case "in_progress":
        return <PlayCircle className="w-4 h-4 text-blue-600" />;
      case "pending":
        return <PauseCircle className="w-4 h-4 text-muted-foreground" />;
      case "skipped":
        return <XCircle className="w-4 h-4 text-muted-foreground" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const handleAddEvidence = () => {
    const data: any = { type: evidenceType };
    
    if (evidenceType === "note") {
      data.title = evidenceTitle;
      data.content = evidenceContent;
    } else if (evidenceType === "link") {
      data.title = evidenceTitle;
      data.url = evidenceUrl;
    } else if (evidenceType === "video_analysis") {
      data.analysisId = evidenceAnalysisId;
    }
    
    addEvidenceMutation.mutate(data);
  };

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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4" data-testid="investigation-tabs">
        <TabsList className="grid w-full grid-cols-6" data-testid="tabs-list">
          <TabsTrigger value="overview" data-testid="tab-overview">
            <Eye className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="correlations" data-testid="tab-correlations">
            <Network className="w-4 h-4 mr-2" />
            Correlations ({correlations.length})
          </TabsTrigger>
          <TabsTrigger value="evidence" data-testid="tab-evidence">
            <Layers className="w-4 h-4 mr-2" />
            Evidence ({evidence.length})
          </TabsTrigger>
          <TabsTrigger value="phases" data-testid="tab-phases">
            <ClipboardList className="w-4 h-4 mr-2" />
            Phases ({phases.length})
          </TabsTrigger>
          <TabsTrigger value="tactics" data-testid="tab-tactics">
            <Target className="w-4 h-4 mr-2" />
            Tactics ({tactics.length})
          </TabsTrigger>
          <TabsTrigger value="templates" data-testid="tab-templates">
            <BookOpen className="w-4 h-4 mr-2" />
            Templates
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Investigation Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={investigation.status === "active" ? "default" : "secondary"} data-testid="badge-status">
                    {getStatusIcon(investigation.status)}
                    <span className="ml-1 capitalize">{investigation.status}</span>
                  </Badge>
                  <Badge variant={getPriorityVariant(investigation.priority)} data-testid="badge-priority">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    {investigation.priority}
                  </Badge>
                  {investigation.targetType && (
                    <Badge variant="outline" data-testid="badge-target-type">
                      {investigation.targetType.replace('_', ' ')}
                    </Badge>
                  )}
                </div>

                <div className="grid gap-4 text-sm">
                  <div>
                    <span className="font-medium">Target:</span> <span data-testid="text-target">{getTargetDisplay()}</span>
                  </div>
                  {investigation.threatRegistry && (
                    <div>
                      <span className="font-medium">Threat Registry Entry:</span>{" "}
                      <span data-testid="text-threat-registry">
                        {investigation.threatRegistry.plateNumber} ({investigation.threatRegistry.vehicleMake} {investigation.threatRegistry.vehicleModel})
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-medium">Created:</span>{" "}
                    <span data-testid="text-created-at">
                      {format(new Date(investigation.createdAt), "MMM d, yyyy 'at' h:mm a")}
                    </span>
                  </div>
                  {investigation.closedAt && (
                    <div>
                      <span className="font-medium">Closed:</span>{" "}
                      <span data-testid="text-closed-at">
                        {format(new Date(investigation.closedAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                  )}
                  <div>
                    <span className="font-medium">Last Updated:</span>{" "}
                    <span data-testid="text-updated-at">
                      {format(new Date(investigation.updatedAt), "MMM d, yyyy 'at' h:mm a")}
                    </span>
                  </div>
                </div>

                {investigation.findings && (
                  <div>
                    <h4 className="font-medium mb-2">Findings</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-findings">
                      {investigation.findings}
                    </p>
                  </div>
                )}

                {investigation.notes && (
                  <div>
                    <h4 className="font-medium mb-2">Notes</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap" data-testid="text-notes">
                      {investigation.notes}
                    </p>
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
                    <span data-testid="text-date-from">
                      {format(new Date(investigation.dateRangeStart), "MMM d, yyyy")}
                    </span>
                  </div>
                )}
                {investigation.dateRangeEnd && (
                  <div>
                    <span className="font-medium">Date To:</span>{" "}
                    <span data-testid="text-date-to">
                      {format(new Date(investigation.dateRangeEnd), "MMM d, yyyy")}
                    </span>
                  </div>
                )}
                {investigation.timeOfDayStart && (
                  <div>
                    <span className="font-medium">Time From:</span> <span data-testid="text-time-from">{investigation.timeOfDayStart}</span>
                  </div>
                )}
                {investigation.timeOfDayEnd && (
                  <div>
                    <span className="font-medium">Time To:</span> <span data-testid="text-time-to">{investigation.timeOfDayEnd}</span>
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
                                {analysis.locationName && (
                                  <div className="flex items-center gap-2">
                                    <MapPin className="w-3 h-3" />
                                    {analysis.locationName}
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
        </TabsContent>

        {/* Correlations Tab */}
        <TabsContent value="correlations" className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">Cross-Analysis Correlations</h3>
              <p className="text-sm text-muted-foreground">
                Detect vehicles appearing across multiple analyses
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleGenerateReport}
                disabled={isGeneratingReport || correlations.length === 0}
                data-testid="button-generate-report"
              >
                <Download className="w-4 h-4 mr-2" />
                {isGeneratingReport ? "Generating..." : "Generate Report"}
              </Button>
              <Button
                onClick={() => runCorrelationMutation.mutate()}
                disabled={runCorrelationMutation.isPending || !investigation?.analyses || investigation.analyses.length < 2}
                data-testid="button-run-correlation"
              >
                <Zap className="w-4 h-4 mr-2" />
                {runCorrelationMutation.isPending ? "Analyzing..." : "Run Correlation Analysis"}
              </Button>
            </div>
          </div>

          {!investigation?.analyses || investigation.analyses.length < 2 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Network className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">At Least 2 Analyses Required</h3>
                <p className="text-muted-foreground">
                  Add at least 2 video analyses to this investigation to run correlation analysis.
                </p>
              </CardContent>
            </Card>
          ) : correlations.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <Activity className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Correlations Yet</h3>
                <p className="text-muted-foreground mb-4">
                  Click "Run Correlation Analysis" to detect vehicles appearing across multiple analyses.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Network className="w-5 h-5 text-blue-500" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Matches</p>
                        <p className="text-2xl font-bold" data-testid="stat-total-correlations">{correlations.length}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Car className="w-5 h-5 text-green-500" />
                      <div>
                        <p className="text-sm text-muted-foreground">Exact Plate Matches</p>
                        <p className="text-2xl font-bold" data-testid="stat-exact-matches">
                          {correlations.filter(c => c.matchType === 'exact_plate').length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-orange-500" />
                      <div>
                        <p className="text-sm text-muted-foreground">Threat Escalations</p>
                        <p className="text-2xl font-bold" data-testid="stat-threat-escalations">
                          {correlations.filter(c => c.threatEscalation).length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                      <div>
                        <p className="text-sm text-muted-foreground">High Frequency</p>
                        <p className="text-2xl font-bold" data-testid="stat-high-frequency">
                          {correlations.filter(c => c.appearances >= 3).length}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Correlation List */}
              <Card>
                <CardHeader>
                  <CardTitle>Detected Correlations</CardTitle>
                  <CardDescription>Vehicles found across multiple analyses</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {correlations.map((correlation) => {
                      const correlatedAnalysisIds = (correlation.analysisIds as string[]) || [];
                      const correlatedAnalyses = investigation?.analyses
                        ?.filter(invAnalysis => correlatedAnalysisIds.includes(invAnalysis.analysisId))
                        .map(invAnalysis => invAnalysis.analysis) || [];

                      return (<Card key={correlation.id} className="hover-elevate" data-testid={`correlation-card-${correlation.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 space-y-3">
                              {/* Header */}
                              <div className="flex items-center gap-2 flex-wrap">
                                {correlation.licensePlate && (
                                  <Badge variant="default" className="text-base font-mono" data-testid="badge-plate">
                                    {correlation.licensePlate}
                                  </Badge>
                                )}
                                <Badge
                                  variant={correlation.matchType === 'exact_plate' ? 'default' : 'secondary'}
                                  data-testid="badge-match-type"
                                >
                                  {correlation.matchType.replace('_', ' ')}
                                </Badge>
                                {correlation.threatEscalation && (
                                  <Badge variant="destructive" data-testid="badge-threat-escalation">
                                    <TrendingUp className="w-3 h-3 mr-1" />
                                    Escalating Threat
                                  </Badge>
                                )}
                                <Badge variant="outline" data-testid="badge-appearances">
                                  {correlation.appearances} appearances across {correlatedAnalysisIds.length} analyses
                                </Badge>
                              </div>

                              {/* Vehicle Description */}
                              <p className="text-sm" data-testid="text-vehicle-description">
                                <span className="font-medium">Vehicle:</span> {correlation.vehicleDescription}
                              </p>

                              {/* Details Grid */}
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                {correlation.maxThreatLevel && (
                                  <div>
                                    <span className="text-muted-foreground">Max Threat:</span>{" "}
                                    <Badge variant="outline" className="ml-1" data-testid="badge-max-threat">
                                      {correlation.maxThreatLevel}
                                    </Badge>
                                  </div>
                                )}
                                {correlation.threatPattern && (
                                  <div>
                                    <span className="text-muted-foreground">Pattern:</span>{" "}
                                    <span className="capitalize" data-testid="text-threat-pattern">{correlation.threatPattern}</span>
                                  </div>
                                )}
                                {correlation.locations && correlation.locations.length > 0 && (
                                  <div className="col-span-2">
                                    <span className="text-muted-foreground">Locations:</span>{" "}
                                    <span data-testid="text-locations">{correlation.locations.join(', ')}</span>
                                  </div>
                                )}
                                {correlation.estimatedRoute && (
                                  <div className="col-span-2">
                                    <span className="text-muted-foreground">Route:</span>{" "}
                                    <span data-testid="text-route">{correlation.estimatedRoute}</span>
                                  </div>
                                )}
                                {correlation.firstSeenAt && (
                                  <div>
                                    <span className="text-muted-foreground">First Seen:</span>{" "}
                                    <span data-testid="text-first-seen">
                                      {format(new Date(correlation.firstSeenAt), 'MMM d, yyyy HH:mm')}
                                    </span>
                                  </div>
                                )}
                                {correlation.lastSeenAt && (
                                  <div>
                                    <span className="text-muted-foreground">Last Seen:</span>{" "}
                                    <span data-testid="text-last-seen">
                                      {format(new Date(correlation.lastSeenAt), 'MMM d, yyyy HH:mm')}
                                    </span>
                                  </div>
                                )}
                                {correlation.timeSpan !== null && correlation.timeSpan !== undefined && (
                                  <div>
                                    <span className="text-muted-foreground">Time Span:</span>{" "}
                                    <span data-testid="text-timespan">
                                      {Math.floor(correlation.timeSpan / 3600)}h {Math.floor((correlation.timeSpan % 3600) / 60)}m
                                    </span>
                                  </div>
                                )}
                                <div>
                                  <span className="text-muted-foreground">Confidence:</span>{" "}
                                  <span data-testid="text-confidence">{(correlation.confidenceScore * 100).toFixed(0)}%</span>
                                </div>
                              </div>

                              {/* Video Analysis Details */}
                              {correlatedAnalyses.length > 0 && (
                                <div className="border-t pt-3 mt-3">
                                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                                    <Video className="w-4 h-4" />
                                    Associated Video Analyses ({correlatedAnalyses.length})
                                  </p>
                                  <div className="space-y-2">
                                    {correlatedAnalyses.map((analysis) => (
                                      <div key={analysis.id} className="text-sm p-2 bg-muted/50 rounded" data-testid={`analysis-metadata-${analysis.id}`}>
                                        <div className="font-medium mb-1">
                                          <Link href={`/analysis/${analysis.id}`} className="hover:underline">
                                            {analysis.filename}
                                          </Link>
                                        </div>
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                          {analysis.recordedAt && (
                                            <div className="flex items-center gap-1">
                                              <Calendar className="w-3 h-3" />
                                              <span>{format(new Date(analysis.recordedAt), 'MMM d, yyyy HH:mm')}</span>
                                            </div>
                                          )}
                                          {analysis.locationName && (
                                            <div className="flex items-center gap-1">
                                              <MapPin className="w-3 h-3" />
                                              <span>{analysis.locationName}</span>
                                            </div>
                                          )}
                                          {analysis.cameraSource && (
                                            <div className="flex items-center gap-1">
                                              <Camera className="w-3 h-3" />
                                              <span>{analysis.cameraSource}</span>
                                            </div>
                                          )}
                                          {analysis.weatherConditions && (
                                            <div className="flex items-center gap-1">
                                              <CloudRain className="w-3 h-3" />
                                              <span>{analysis.weatherConditions}</span>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Notes */}
                              {correlation.correlationNotes && (
                                <div className="p-3 bg-muted rounded-lg">
                                  <p className="text-sm" data-testid="text-notes">{correlation.correlationNotes}</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>)
                    }))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Evidence Tab */}
        <TabsContent value="evidence" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Evidence Timeline</CardTitle>
                  <CardDescription>All evidence collected for this investigation</CardDescription>
                </div>
                <Dialog open={evidenceDialogOpen} onOpenChange={setEvidenceDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-evidence">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Evidence
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Evidence</DialogTitle>
                      <DialogDescription>
                        Add new evidence to this investigation
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Evidence Type</label>
                        <Select value={evidenceType} onValueChange={setEvidenceType}>
                          <SelectTrigger data-testid="select-evidence-type">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="note">Note</SelectItem>
                            <SelectItem value="link">External Link</SelectItem>
                            <SelectItem value="video_analysis">Video Analysis</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {evidenceType === "note" && (
                        <>
                          <div>
                            <label className="text-sm font-medium mb-2 block">Title</label>
                            <Input
                              value={evidenceTitle}
                              onChange={(e) => setEvidenceTitle(e.target.value)}
                              placeholder="Evidence title..."
                              data-testid="input-evidence-title"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium mb-2 block">Content</label>
                            <Textarea
                              value={evidenceContent}
                              onChange={(e) => setEvidenceContent(e.target.value)}
                              placeholder="Evidence details..."
                              rows={4}
                              data-testid="input-evidence-content"
                            />
                          </div>
                        </>
                      )}

                      {evidenceType === "link" && (
                        <>
                          <div>
                            <label className="text-sm font-medium mb-2 block">Title</label>
                            <Input
                              value={evidenceTitle}
                              onChange={(e) => setEvidenceTitle(e.target.value)}
                              placeholder="Link title..."
                              data-testid="input-evidence-title"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium mb-2 block">URL</label>
                            <Input
                              value={evidenceUrl}
                              onChange={(e) => setEvidenceUrl(e.target.value)}
                              placeholder="https://..."
                              data-testid="input-evidence-url"
                            />
                          </div>
                        </>
                      )}

                      {evidenceType === "video_analysis" && (
                        <div>
                          <label className="text-sm font-medium mb-2 block">Select Analysis</label>
                          <Select value={evidenceAnalysisId} onValueChange={setEvidenceAnalysisId}>
                            <SelectTrigger data-testid="select-evidence-analysis">
                              <SelectValue placeholder="Select an analysis" />
                            </SelectTrigger>
                            <SelectContent>
                              {userAnalyses?.map((analysis) => (
                                <SelectItem key={analysis.id} value={analysis.id}>
                                  {analysis.filename}
                                </SelectItem>
                              )) || <div className="p-4 text-sm text-muted-foreground">No analyses available</div>}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setEvidenceDialogOpen(false);
                          resetEvidenceForm();
                        }}
                        data-testid="button-cancel-evidence"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleAddEvidence}
                        disabled={addEvidenceMutation.isPending}
                        data-testid="button-save-evidence"
                      >
                        {addEvidenceMutation.isPending ? "Adding..." : "Add Evidence"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {evidence.length === 0 ? (
                <div className="text-center py-8">
                  <Layers className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No evidence added yet</p>
                  <Button 
                    size="sm" 
                    onClick={() => setEvidenceDialogOpen(true)}
                    data-testid="button-add-first-evidence"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Evidence
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {evidence
                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                    .map((item) => (
                      <Card key={item.id} className="hover-elevate" data-testid={`card-evidence-${item.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                {getEvidenceIcon(item.type)}
                                <h4 className="font-medium">
                                  {item.title || item.type.replace('_', ' ')}
                                </h4>
                                <Badge variant="outline" className="ml-2">
                                  {item.type.replace('_', ' ')}
                                </Badge>
                              </div>
                              {item.content && (
                                <p className="text-sm text-muted-foreground mb-2 whitespace-pre-wrap">
                                  {item.content}
                                </p>
                              )}
                              {item.url && (
                                <a 
                                  href={item.url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-sm text-primary hover:underline flex items-center gap-1"
                                >
                                  <LinkIcon className="w-3 h-3" />
                                  {item.url}
                                </a>
                              )}
                              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                                <Calendar className="w-3 h-3" />
                                {format(new Date(item.createdAt), "MMM d, yyyy 'at' h:mm a")}
                              </div>
                            </div>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  data-testid={`button-delete-evidence-${item.id}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Remove Evidence?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will permanently delete this evidence from the investigation.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel data-testid="button-cancel-delete-evidence">Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => deleteEvidenceMutation.mutate(item.id)}
                                    data-testid="button-confirm-delete-evidence"
                                  >
                                    Remove
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Phases Tab */}
        <TabsContent value="phases" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Investigation Phases</CardTitle>
                  <CardDescription>Sequential workflow tracking</CardDescription>
                </div>
                <Dialog open={phaseDialogOpen} onOpenChange={setPhaseDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-phase">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Phase
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Investigation Phase</DialogTitle>
                      <DialogDescription>
                        Create a new phase for this investigation
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Phase Name</label>
                        <Input
                          value={phaseName}
                          onChange={(e) => setPhaseName(e.target.value)}
                          placeholder="e.g., Initial Assessment"
                          data-testid="input-phase-name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Description</label>
                        <Textarea
                          value={phaseDescription}
                          onChange={(e) => setPhaseDescription(e.target.value)}
                          placeholder="Describe this phase..."
                          rows={3}
                          data-testid="input-phase-description"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setPhaseDialogOpen(false);
                          resetPhaseForm();
                        }}
                        data-testid="button-cancel-phase"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          addPhaseMutation.mutate({
                            name: phaseName,
                            description: phaseDescription,
                            order: phases.length + 1,
                          });
                        }}
                        disabled={!phaseName || addPhaseMutation.isPending}
                        data-testid="button-save-phase"
                      >
                        {addPhaseMutation.isPending ? "Adding..." : "Add Phase"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {phases.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No phases defined yet</p>
                  <Button 
                    size="sm" 
                    onClick={() => setPhaseDialogOpen(true)}
                    data-testid="button-add-first-phase"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Phase
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {phases
                    .sort((a, b) => a.order - b.order)
                    .map((phase, index) => (
                      <Card key={phase.id} className="hover-elevate" data-testid={`card-phase-${phase.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant="outline" className="font-mono">
                                  #{index + 1}
                                </Badge>
                                {getPhaseStatusIcon(phase.status)}
                                <h4 className="font-medium">{phase.name}</h4>
                                <Badge variant={
                                  phase.status === "completed" ? "default" :
                                  phase.status === "in_progress" ? "secondary" :
                                  "outline"
                                }>
                                  {phase.status.replace('_', ' ')}
                                </Badge>
                              </div>
                              {phase.description && (
                                <p className="text-sm text-muted-foreground mb-2">
                                  {phase.description}
                                </p>
                              )}
                              {phase.findings && (
                                <div className="mt-2 p-2 bg-muted rounded-md">
                                  <p className="text-xs font-medium mb-1">Findings:</p>
                                  <p className="text-sm whitespace-pre-wrap">{phase.findings}</p>
                                </div>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Select
                                value={phase.status}
                                onValueChange={(value) => {
                                  updatePhaseMutation.mutate({
                                    phaseId: phase.id,
                                    data: { status: value },
                                  });
                                }}
                              >
                                <SelectTrigger className="w-[140px]" data-testid={`select-phase-status-${phase.id}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="pending">Pending</SelectItem>
                                  <SelectItem value="in_progress">In Progress</SelectItem>
                                  <SelectItem value="completed">Completed</SelectItem>
                                  <SelectItem value="skipped">Skipped</SelectItem>
                                </SelectContent>
                              </Select>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    data-testid={`button-delete-phase-${phase.id}`}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Remove Phase?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete "{phase.name}" from the investigation.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel data-testid="button-cancel-delete-phase">Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deletePhaseMutation.mutate(phase.id)}
                                      data-testid="button-confirm-delete-phase"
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
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tactics Tab */}
        <TabsContent value="tactics" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Counter-Intelligence Tactics</CardTitle>
                  <CardDescription>Tactical methodologies applied to this investigation</CardDescription>
                </div>
                <Dialog open={tacticDialogOpen} onOpenChange={setTacticDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" data-testid="button-add-tactic">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Tactic
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Counter-Intelligence Tactic</DialogTitle>
                      <DialogDescription>
                        Document a tactical approach used in this investigation
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Tactic Name</label>
                        <Input
                          value={tacticName}
                          onChange={(e) => setTacticName(e.target.value)}
                          placeholder="e.g., Pattern Analysis"
                          data-testid="input-tactic-name"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Category</label>
                        <Select value={tacticCategory} onValueChange={setTacticCategory}>
                          <SelectTrigger data-testid="select-tactic-category">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="surveillance_detection">Surveillance Detection</SelectItem>
                            <SelectItem value="pattern_analysis">Pattern Analysis</SelectItem>
                            <SelectItem value="network_mapping">Network Mapping</SelectItem>
                            <SelectItem value="behavioral_analysis">Behavioral Analysis</SelectItem>
                            <SelectItem value="custom">Custom</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Description</label>
                        <Textarea
                          value={tacticDescription}
                          onChange={(e) => setTacticDescription(e.target.value)}
                          placeholder="Describe the tactic..."
                          rows={3}
                          data-testid="input-tactic-description"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Methodology</label>
                        <Textarea
                          value={tacticMethodology}
                          onChange={(e) => setTacticMethodology(e.target.value)}
                          placeholder="How will this tactic be applied..."
                          rows={3}
                          data-testid="input-tactic-methodology"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button 
                        variant="outline" 
                        onClick={() => {
                          setTacticDialogOpen(false);
                          resetTacticForm();
                        }}
                        data-testid="button-cancel-tactic"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => {
                          addTacticMutation.mutate({
                            name: tacticName,
                            category: tacticCategory,
                            description: tacticDescription,
                            methodology: tacticMethodology,
                          });
                        }}
                        disabled={!tacticName || addTacticMutation.isPending}
                        data-testid="button-save-tactic"
                      >
                        {addTacticMutation.isPending ? "Adding..." : "Add Tactic"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              {tactics.length === 0 ? (
                <div className="text-center py-8">
                  <Target className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No tactics documented yet</p>
                  <Button 
                    size="sm" 
                    onClick={() => setTacticDialogOpen(true)}
                    data-testid="button-add-first-tactic"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Tactic
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {tactics.map((tactic) => (
                    <Card key={tactic.id} className="hover-elevate" data-testid={`card-tactic-${tactic.id}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <Target className="w-4 h-4 text-muted-foreground" />
                              <h4 className="font-medium">{tactic.name}</h4>
                              <Badge variant="outline">
                                {tactic.category.replace('_', ' ')}
                              </Badge>
                            </div>
                            {tactic.description && (
                              <p className="text-sm text-muted-foreground mb-2">
                                {tactic.description}
                              </p>
                            )}
                            {tactic.methodology && (
                              <div className="mt-2 p-2 bg-muted rounded-md">
                                <p className="text-xs font-medium mb-1">Methodology:</p>
                                <p className="text-sm whitespace-pre-wrap">{tactic.methodology}</p>
                              </div>
                            )}
                            {tactic.findings && (
                              <div className="mt-2 p-2 bg-muted rounded-md">
                                <p className="text-xs font-medium mb-1">Findings:</p>
                                <p className="text-sm whitespace-pre-wrap">{tactic.findings}</p>
                              </div>
                            )}
                          </div>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                data-testid={`button-delete-tactic-${tactic.id}`}
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Remove Tactic?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently delete "{tactic.name}" from the investigation.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel data-testid="button-cancel-delete-tactic">Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => deleteTacticMutation.mutate(tactic.id)}
                                  data-testid="button-confirm-delete-tactic"
                                >
                                  Remove
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Templates Tab */}
        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Investigation Templates</CardTitle>
              <CardDescription>Pre-configured workflows for common investigation types</CardDescription>
            </CardHeader>
            <CardContent>
              {templates.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No templates available</p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {templates.map((template) => (
                    <Card key={template.id} className="hover-elevate" data-testid={`card-template-${template.id}`}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <BookOpen className="w-5 h-5" />
                          {template.name}
                        </CardTitle>
                        <CardDescription>{template.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <Badge variant="outline">{template.category.replace('_', ' ')}</Badge>
                        </div>
                        <div className="text-sm">
                          <p className="font-medium mb-1">Includes:</p>
                          <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                            <li>{template.defaultPhases.length} phases</li>
                            <li>{template.defaultTactics.length} tactics</li>
                            {template.requiredEvidence.length > 0 && (
                              <li>{template.requiredEvidence.length} evidence types</li>
                            )}
                          </ul>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => applyTemplateMutation.mutate(template.id)}
                          disabled={applyTemplateMutation.isPending}
                          data-testid={`button-apply-template-${template.id}`}
                        >
                          {applyTemplateMutation.isPending ? "Applying..." : "Apply Template"}
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
