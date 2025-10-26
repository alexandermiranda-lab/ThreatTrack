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

const STATUS_OPTIONS = [
  { value: "critical", label: "Critical", variant: "destructive" as const },
  { value: "high", label: "High", variant: "default" as const },
  { value: "medium", label: "Medium", variant: "secondary" as const },
  { value: "low", label: "Low", variant: "outline" as const },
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
  const [selectedEntry, setSelectedEntry] = useState<AggregatedThreat | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  // Fetch aggregated threats from user's analyses
  const { data: registryEntries, isLoading } = useQuery<AggregatedThreat[]>({
    queryKey: ["/api/threats/aggregated"],
  });

  // Filter entries
  const filteredEntries = registryEntries?.filter(entry => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      (entry.plateNumber || "").toLowerCase().includes(searchLower) ||
      (entry.vehicleType || "").toLowerCase().includes(searchLower) ||
      (entry.vehicleModel || "").toLowerCase().includes(searchLower) ||
      (entry.color || "").toLowerCase().includes(searchLower);
    
    const matchesStatus = statusFilter === "all" || entry.threatLevel === statusFilter;
    
    return matchesSearch && matchesStatus;
  }) || [];

  const handleViewDetails = (entry: AggregatedThreat) => {
    setSelectedEntry(entry);
    setDetailDialogOpen(true);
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
              <Label htmlFor="status-filter" data-testid="label-status-filter">Threat Level</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger id="status-filter" data-testid="select-status-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Threat Levels</SelectItem>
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
            Active Threats ({filteredEntries.length})
          </CardTitle>
          <CardDescription>
            Vehicles detected across multiple analyses that may pose a threat
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2" data-testid="text-no-threats">
                No Active Threats Detected
              </h3>
              <p className="text-muted-foreground">
                {searchQuery || statusFilter !== "all" 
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
                  {filteredEntries.map((entry, idx) => (
                    <TableRow key={entry.plateNumber || idx} data-testid={`row-threat-${idx}`}>
                      <TableCell className="font-mono font-semibold" data-testid={`text-plate-${idx}`}>
                        {entry.plateNumber || "Unknown"}
                      </TableCell>
                      <TableCell data-testid={`text-vehicle-${idx}`}>
                        <div className="space-y-1">
                          <div>
                            {entry.vehicleModel || entry.vehicleType || "Unknown"}
                          </div>
                          {entry.color && (
                            <div className="text-xs text-muted-foreground capitalize">
                              {entry.color}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(entry.threatLevel)}
                      </TableCell>
                      <TableCell data-testid={`text-appearances-${idx}`}>
                        <Badge variant="secondary">
                          {entry.totalAppearances}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-analyses-${idx}`}>
                        <Badge variant="outline">
                          {entry.uniqueAnalyses} {entry.uniqueAnalyses === 1 ? 'analysis' : 'analyses'}
                        </Badge>
                      </TableCell>
                      <TableCell data-testid={`text-first-seen-${idx}`}>
                        {entry.firstSeen 
                          ? format(new Date(entry.firstSeen), "MMM d, yyyy")
                          : "N/A"}
                      </TableCell>
                      <TableCell data-testid={`text-last-seen-${idx}`}>
                        {entry.lastSeen 
                          ? format(new Date(entry.lastSeen), "MMM d, yyyy")
                          : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(entry)}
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
                        {selectedEntry.plateNumber}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Vehicle</Label>
                      <p data-testid="text-detail-vehicle">
                        {selectedEntry.vehicleModel || selectedEntry.vehicleType || "Unknown"}
                        {selectedEntry.color && <span className="text-muted-foreground text-sm"> ({selectedEntry.color})</span>}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Threat Level</Label>
                      <div className="mt-1">
                        {getStatusBadge(selectedEntry.threatLevel)}
                      </div>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Total Appearances</Label>
                      <p>
                        <Badge variant="secondary">{selectedEntry.totalAppearances}</Badge>
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Unique Analyses</Label>
                      <p>
                        <Badge variant="outline">{selectedEntry.uniqueAnalyses}</Badge>
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">First Seen</Label>
                      <p data-testid="text-detail-first-seen">
                        {selectedEntry.firstSeen 
                          ? format(new Date(selectedEntry.firstSeen), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Last Seen</Label>
                      <p data-testid="text-detail-last-seen">
                        {selectedEntry.lastSeen 
                          ? format(new Date(selectedEntry.lastSeen), "PPP p")
                          : "N/A"}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Analysis Appearances */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Analysis Appearances ({selectedEntry.analyses?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {(!selectedEntry.analyses || selectedEntry.analyses.length === 0) ? (
                      <p className="text-muted-foreground" data-testid="text-no-appearances">
                        No analyses recorded
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {selectedEntry.analyses.map((analysis, idx) => (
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
                                    <Link href={`/analysis/${analysis.analysisId}`}>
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
