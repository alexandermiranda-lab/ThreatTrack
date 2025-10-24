import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle,
  Shield,
  Eye,
  Car,
  Calendar,
  MapPin,
  FileText,
  Search,
  ExternalLink,
  Edit,
  Archive,
} from "lucide-react";
import type { ThreatRegistryWithAppearances } from "@shared/schema";
import { Link } from "wouter";
import { format } from "date-fns";

const STATUS_OPTIONS = [
  { value: "active", label: "Active", variant: "destructive" as const },
  { value: "monitoring", label: "Monitoring", variant: "default" as const },
  { value: "resolved", label: "Resolved", variant: "secondary" as const },
  { value: "archived", label: "Archived", variant: "outline" as const },
];

const PRIORITY_OPTIONS = [
  { value: "critical", label: "Critical", color: "text-destructive" },
  { value: "high", label: "High", color: "text-orange-600" },
  { value: "medium", label: "Medium", color: "text-yellow-600" },
  { value: "low", label: "Low", color: "text-blue-600" },
];

export default function ThreatRegistryPage() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedEntry, setSelectedEntry] = useState<ThreatRegistryWithAppearances | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    registryStatus: "",
    priority: "",
    notes: "",
    assignedTo: "",
  });

  // Fetch all threat registry entries
  const { data: registryEntries, isLoading } = useQuery<ThreatRegistryWithAppearances[]>({
    queryKey: ["/api/threat-registry"],
  });

  // Update threat registry entry mutation
  const updateEntryMutation = useMutation({
    mutationFn: async (data: { id: string; updates: any }) => {
      return apiRequest(`/api/threat-registry/${data.id}`, "PATCH", data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threat-registry"] });
      toast({
        title: "Success",
        description: "Threat registry entry updated successfully",
      });
      setEditDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update threat registry entry",
        variant: "destructive",
      });
    },
  });

  // Delete threat registry entry mutation
  const deleteEntryMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest(`/api/threat-registry/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/threat-registry"] });
      toast({
        title: "Success",
        description: "Threat registry entry deleted successfully",
      });
      setDetailDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete threat registry entry",
        variant: "destructive",
      });
    },
  });

  // Filter entries
  const filteredEntries = registryEntries?.filter(entry => {
    const matchesSearch = 
      entry.plateNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.vehicleMake?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.vehicleModel?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.notes?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || entry.registryStatus === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const handleViewDetails = (entry: ThreatRegistryWithAppearances) => {
    setSelectedEntry(entry);
    setDetailDialogOpen(true);
  };

  const handleEditEntry = (entry: ThreatRegistryWithAppearances) => {
    setSelectedEntry(entry);
    setEditForm({
      registryStatus: entry.registryStatus || "active",
      priority: entry.priority || "medium",
      notes: entry.notes || "",
      assignedTo: entry.assignedTo || "",
    });
    setEditDialogOpen(true);
  };

  const handleUpdateEntry = () => {
    if (!selectedEntry) return;
    
    // Filter out empty strings to avoid FK constraint violations
    const updates: any = {
      registryStatus: editForm.registryStatus,
      priority: editForm.priority,
      notes: editForm.notes || undefined,
      assignedTo: editForm.assignedTo || undefined,
    };
    
    updateEntryMutation.mutate({
      id: selectedEntry.id,
      updates,
    });
  };

  const handleDeleteEntry = () => {
    if (!selectedEntry) return;
    
    if (confirm("Are you sure you want to delete this threat registry entry? This action cannot be undone.")) {
      deleteEntryMutation.mutate(selectedEntry.id);
    }
  };

  const getStatusBadge = (registryStatus: string) => {
    const statusOption = STATUS_OPTIONS.find(opt => opt.value === registryStatus);
    return statusOption ? (
      <Badge variant={statusOption.variant} data-testid={`badge-status-${registryStatus}`}>
        {statusOption.label}
      </Badge>
    ) : (
      <Badge variant="outline">{registryStatus}</Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const priorityOption = PRIORITY_OPTIONS.find(opt => opt.value === priority);
    return (
      <Badge variant="outline" className={priorityOption?.color} data-testid={`badge-priority-${priority}`}>
        {priority?.charAt(0).toUpperCase() + priority?.slice(1) || "Unknown"}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-muted-foreground">Loading threat registry...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="heading-threat-registry">Threat Registry</h1>
          <p className="text-muted-foreground mt-1">
            Track and manage identified threats across multiple analyses
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search" data-testid="label-search">Search</Label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by plate, make, model, or notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                  data-testid="input-search"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="status-filter" data-testid="label-status-filter">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status-filter" data-testid="select-status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  {STATUS_OPTIONS.map(opt => (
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

      {/* Threat Registry Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Registered Threats ({filteredEntries.length})
          </CardTitle>
          <CardDescription>
            Comprehensive list of all identified threats and their appearances
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground" data-testid="text-no-threats">
                {searchQuery || statusFilter !== "all" 
                  ? "No threats match your filters"
                  : "No threats registered yet"}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Plate Number</TableHead>
                    <TableHead>Vehicle</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Appearances</TableHead>
                    <TableHead>First Seen</TableHead>
                    <TableHead>Last Seen</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEntries.map((entry) => (
                    <TableRow key={entry.id} data-testid={`row-threat-${entry.id}`}>
                      <TableCell className="font-mono font-semibold" data-testid={`text-plate-${entry.id}`}>
                        {entry.plateNumber || "Unknown"}
                      </TableCell>
                      <TableCell data-testid={`text-vehicle-${entry.id}`}>
                        {entry.vehicleMake && entry.vehicleModel
                          ? `${entry.vehicleMake} ${entry.vehicleModel}`
                          : entry.vehicleMake || entry.vehicleModel || "Unknown"}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(entry.registryStatus || "active")}
                      </TableCell>
                      <TableCell>
                        {getPriorityBadge(entry.priority || "medium")}
                      </TableCell>
                      <TableCell data-testid={`text-appearances-${entry.id}`}>
                        <Badge variant="secondary">
                          {entry.appearances?.length || 0}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-first-seen-${entry.id}`}>
                        {entry.firstSeenAt 
                          ? format(new Date(entry.firstSeenAt), "MMM d, yyyy")
                          : "N/A"}
                      </TableCell>
                      <TableCell data-testid={`text-last-seen-${entry.id}`}>
                        {entry.lastSeenAt 
                          ? format(new Date(entry.lastSeenAt), "MMM d, yyyy")
                          : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewDetails(entry)}
                            data-testid={`button-view-${entry.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditEntry(entry)}
                            data-testid={`button-edit-${entry.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto" data-testid="dialog-detail">
          {selectedEntry && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Car className="h-5 w-5" />
                  Threat Details: {selectedEntry.plateNumber}
                </DialogTitle>
                <DialogDescription>
                  Complete information and appearance history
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
                        {selectedEntry.plateNumber}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Vehicle</Label>
                      <p data-testid="text-detail-vehicle">
                        {selectedEntry.vehicleMake && selectedEntry.vehicleModel
                          ? `${selectedEntry.vehicleMake} ${selectedEntry.vehicleModel}`
                          : "Unknown"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Status</Label>
                      <div className="mt-1">
                        {getStatusBadge(selectedEntry.registryStatus || "active")}
                      </div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Priority</Label>
                      <div className="mt-1">
                        {getPriorityBadge(selectedEntry.priority || "medium")}
                      </div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">First Seen</Label>
                      <p data-testid="text-detail-first-seen">
                        {selectedEntry.firstSeenAt 
                          ? format(new Date(selectedEntry.firstSeenAt), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Last Seen</Label>
                      <p data-testid="text-detail-last-seen">
                        {selectedEntry.lastSeenAt 
                          ? format(new Date(selectedEntry.lastSeenAt), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Notes */}
                {selectedEntry.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Investigation Notes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="whitespace-pre-wrap" data-testid="text-detail-notes">
                        {selectedEntry.notes}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Appearances */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Appearance History ({selectedEntry.appearances?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(!selectedEntry.appearances || selectedEntry.appearances.length === 0) ? (
                      <p className="text-muted-foreground" data-testid="text-no-appearances">
                        No appearances recorded
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedEntry.appearances.map((appearance, idx) => (
                          <Card key={appearance.id}>
                            <CardContent className="pt-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-muted-foreground">Detection Time</Label>
                                  <p className="text-sm" data-testid={`text-appearance-time-${idx}`}>
                                    {appearance.detectionTimestamp 
                                      ? format(new Date(appearance.detectionTimestamp), "PPP p")
                                      : "N/A"}
                                  </p>
                                </div>
                                <div>
                                  <Label className="text-muted-foreground">Analysis</Label>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Link href={`/analysis/${appearance.analysisId}`}>
                                      <Button variant="ghost" size="sm" data-testid={`button-view-analysis-${idx}`}>
                                        <ExternalLink className="h-3 w-3 mr-1" />
                                        View Analysis
                                      </Button>
                                    </Link>
                                  </div>
                                </div>
                              </div>
                              {appearance.locationName && (
                                <div className="mt-3">
                                  <Label className="text-muted-foreground">Location</Label>
                                  <p className="text-sm flex items-center gap-1" data-testid={`text-appearance-location-${idx}`}>
                                    <MapPin className="h-3 w-3" />
                                    {appearance.locationName}
                                  </p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <DialogFooter className="flex items-center justify-between">
                <Button
                  variant="destructive"
                  onClick={handleDeleteEntry}
                  disabled={deleteEntryMutation.isPending}
                  data-testid="button-delete-entry"
                >
                  <Archive className="h-4 w-4 mr-2" />
                  Delete Entry
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setDetailDialogOpen(false)}
                    data-testid="button-close-detail"
                  >
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      setDetailDialogOpen(false);
                      handleEditEntry(selectedEntry);
                    }}
                    data-testid="button-edit-from-detail"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent data-testid="dialog-edit">
          {selectedEntry && (
            <>
              <DialogHeader>
                <DialogTitle>Edit Threat Entry</DialogTitle>
                <DialogDescription>
                  Update the status, priority, and investigation notes
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-status" data-testid="label-edit-status">Status</Label>
                  <Select
                    value={editForm.registryStatus}
                    onValueChange={(value) => setEditForm({ ...editForm, registryStatus: value })}
                  >
                    <SelectTrigger id="edit-status" data-testid="select-edit-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-priority" data-testid="label-edit-priority">Priority</Label>
                  <Select
                    value={editForm.priority}
                    onValueChange={(value) => setEditForm({ ...editForm, priority: value })}
                  >
                    <SelectTrigger id="edit-priority" data-testid="select-edit-priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITY_OPTIONS.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-notes" data-testid="label-edit-notes">Investigation Notes</Label>
                  <Textarea
                    id="edit-notes"
                    placeholder="Enter investigation notes, observations, or updates..."
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    rows={4}
                    data-testid="textarea-edit-notes"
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
                  onClick={handleUpdateEntry}
                  disabled={updateEntryMutation.isPending}
                  data-testid="button-save-edit"
                >
                  {updateEntryMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
