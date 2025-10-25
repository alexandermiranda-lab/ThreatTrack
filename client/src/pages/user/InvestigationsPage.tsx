import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  DialogTrigger,
} from "@/components/ui/dialog";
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
import type { Investigation, ThreatRegistry } from "@shared/schema";
import { 
  FolderSearch, 
  Search, 
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Trash2,
  Archive,
  FileText,
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function InvestigationsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { toast } = useToast();

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [targetType, setTargetType] = useState("license_plate");
  const [targetLicensePlate, setTargetLicensePlate] = useState("");
  const [targetDescription, setTargetDescription] = useState("");
  const [threatRegistryId, setThreatRegistryId] = useState("");
  const [priority, setPriority] = useState("normal");

  const { data: investigations, isLoading } = useQuery<Investigation[]>({
    queryKey: ["/api/investigations"],
  });

  const { data: threatRegistry } = useQuery<ThreatRegistry[]>({
    queryKey: ["/api/threat-registry"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("/api/investigations", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
      toast({
        title: "Success",
        description: "Investigation created successfully",
      });
      setCreateDialogOpen(false);
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create investigation",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/investigations/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
      toast({
        title: "Success",
        description: "Investigation deleted successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete investigation",
        variant: "destructive",
      });
    },
  });

  const closeMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/investigations/${id}/close`, "POST");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations"] });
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

  const resetForm = () => {
    setName("");
    setDescription("");
    setTargetType("license_plate");
    setTargetLicensePlate("");
    setTargetDescription("");
    setThreatRegistryId("");
    setPriority("normal");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const data: any = {
      name,
      description: description || null,
      targetType,
      priority,
    };

    if (targetType === "threat_registry" && threatRegistryId) {
      data.threatRegistryId = threatRegistryId;
    } else if (targetType === "license_plate" && targetLicensePlate) {
      data.targetLicensePlate = targetLicensePlate;
    } else if (targetDescription) {
      data.targetDescription = targetDescription;
    }

    createMutation.mutate(data);
  };

  const processedInvestigations = useMemo(() => {
    let filtered = investigations?.filter((investigation) => {
      const matchesSearch = 
        investigation.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        investigation.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        investigation.targetLicensePlate?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        investigation.targetDescription?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || investigation.status === statusFilter;
      return matchesSearch && matchesStatus;
    }) || [];

    return filtered.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [investigations, searchQuery, statusFilter]);

  const stats = {
    total: investigations?.length || 0,
    active: investigations?.filter(i => i.status === "active").length || 0,
    closed: investigations?.filter(i => i.status === "closed").length || 0,
    archived: investigations?.filter(i => i.status === "archived").length || 0,
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Clock className="w-4 h-4 text-blue-600" />;
      case "closed":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case "archived":
        return <Archive className="w-4 h-4 text-gray-500" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case "active":
        return "default";
      case "closed":
        return "secondary";
      case "archived":
        return "outline";
      default:
        return "outline";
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

  const getTargetDisplay = (inv: Investigation) => {
    if (inv.targetLicensePlate) return inv.targetLicensePlate;
    if (inv.targetDescription) return inv.targetDescription;
    if (inv.targetVehicleMake || inv.targetVehicleModel) {
      return `${inv.targetVehicleColor || ''} ${inv.targetVehicleMake || ''} ${inv.targetVehicleModel || ''}`.trim();
    }
    return "No target specified";
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-investigations">Investigations</h1>
          <p className="text-muted-foreground">Track and manage multi-analysis threat investigations</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-investigation">
              <Plus className="w-4 h-4 mr-2" />
              New Investigation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Investigation</DialogTitle>
              <DialogDescription>
                Create a new investigation to track threats across multiple video analyses
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Investigation Name *</Label>
                <Input 
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Suspicious vehicle tracking"
                  required
                  data-testid="input-investigation-name"
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the investigation purpose and scope..."
                  className="resize-none"
                  rows={3}
                  data-testid="input-investigation-description"
                />
              </div>

              <div>
                <Label htmlFor="priority">Priority Level</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger id="priority" data-testid="select-investigation-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="targetType">Target Type</Label>
                <Select value={targetType} onValueChange={setTargetType}>
                  <SelectTrigger id="targetType" data-testid="select-target-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="license_plate">License Plate</SelectItem>
                    <SelectItem value="vehicle_description">Vehicle Description</SelectItem>
                    <SelectItem value="threat_registry">Threat Registry Entry</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {targetType === "threat_registry" ? (
                <div>
                  <Label htmlFor="threatRegistry">Threat Registry Entry</Label>
                  <Select value={threatRegistryId} onValueChange={setThreatRegistryId}>
                    <SelectTrigger id="threatRegistry" data-testid="select-threat-registry">
                      <SelectValue placeholder="Select a threat from registry" />
                    </SelectTrigger>
                    <SelectContent>
                      {threatRegistry?.map((threat) => (
                        <SelectItem key={threat.id} value={threat.id}>
                          {threat.plateNumber} - {threat.vehicleMake} {threat.vehicleModel} ({threat.currentThreatLevel})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : targetType === "license_plate" ? (
                <div>
                  <Label htmlFor="licensePlate">License Plate</Label>
                  <Input 
                    id="licensePlate"
                    value={targetLicensePlate}
                    onChange={(e) => setTargetLicensePlate(e.target.value)}
                    placeholder="e.g., ABC123"
                    data-testid="input-target-license-plate"
                  />
                </div>
              ) : (
                <div>
                  <Label htmlFor="targetDescription">Target Description</Label>
                  <Input 
                    id="targetDescription"
                    value={targetDescription}
                    onChange={(e) => setTargetDescription(e.target.value)}
                    placeholder="e.g., Red Honda Civic"
                    data-testid="input-target-description"
                  />
                </div>
              )}

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setCreateDialogOpen(false)}
                  data-testid="button-cancel-investigation"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || !name}
                  data-testid="button-submit-investigation"
                >
                  {createMutation.isPending ? "Creating..." : "Create Investigation"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <FolderSearch className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-investigations">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
            <Clock className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600" data-testid="stat-active-investigations">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Closed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="stat-closed-investigations">{stats.closed}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Archived</CardTitle>
            <Archive className="h-4 w-4 text-gray-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-500" data-testid="stat-archived-investigations">{stats.archived}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search investigations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            data-testid="input-search-investigations"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-status-filter">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <Clock className="w-12 h-12 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Loading investigations...</p>
        </div>
      ) : processedInvestigations.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center">
            <FolderSearch className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              {searchQuery || statusFilter !== "all" 
                ? "No investigations match your filters" 
                : "No investigations yet"}
            </p>
            {!searchQuery && statusFilter === "all" && (
              <Button 
                onClick={() => setCreateDialogOpen(true)}
                data-testid="button-create-first-investigation"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Investigation
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {processedInvestigations.map((investigation) => (
            <Card key={investigation.id} className="hover-elevate" data-testid={`card-investigation-${investigation.id}`}>
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-1" data-testid={`text-investigation-name-${investigation.id}`}>
                      {investigation.name}
                    </CardTitle>
                    <CardDescription className="line-clamp-2 mt-1">
                      {investigation.description || "No description provided"}
                    </CardDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Badge variant={getStatusVariant(investigation.status)}>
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
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div>
                    <span className="font-medium">Target:</span> {getTargetDisplay(investigation)}
                  </div>
                  <div>
                    <span className="font-medium">Created:</span>{" "}
                    {format(new Date(investigation.createdAt), "MMM d, yyyy")}
                  </div>
                  {investigation.closedAt && (
                    <div>
                      <span className="font-medium">Closed:</span>{" "}
                      {format(new Date(investigation.closedAt), "MMM d, yyyy")}
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    asChild
                    data-testid={`button-view-investigation-${investigation.id}`}
                  >
                    <Link href={`/user/investigations/${investigation.id}`}>
                      <Eye className="w-3 h-3 mr-1" />
                      View
                    </Link>
                  </Button>
                  {investigation.status === "active" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => closeMutation.mutate(investigation.id)}
                      disabled={closeMutation.isPending}
                      data-testid={`button-close-investigation-${investigation.id}`}
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Close
                    </Button>
                  )}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm"
                        data-testid={`button-delete-investigation-${investigation.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete Investigation?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete the investigation "{investigation.name}" and all its links to analyses.
                          The analyses themselves will not be deleted.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(investigation.id)}
                          data-testid="button-confirm-delete"
                        >
                          Delete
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
    </div>
  );
}
