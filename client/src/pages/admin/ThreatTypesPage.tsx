import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import type { ThreatType } from "@shared/schema";

const severityColors = {
  none: { bg: "bg-green-500/10", text: "text-green-500", badge: "outline" as const },
  low: { bg: "bg-blue-500/10", text: "text-blue-500", badge: "default" as const },
  medium: { bg: "bg-amber-500/10", text: "text-amber-500", badge: "secondary" as const },
  high: { bg: "bg-orange-500/10", text: "text-orange-500", badge: "default" as const },
  critical: { bg: "bg-red-500/10", text: "text-red-500", badge: "destructive" as const },
};

export default function ThreatTypesPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Check if user is super_admin (only super_admin can delete threat types)
  const canDeleteThreatTypes = user?.role === "super_admin";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingThreat, setEditingThreat] = useState<ThreatType | null>(null);

  const { data: threatTypes, isLoading } = useQuery<ThreatType[]>({
    queryKey: ["/api/admin/threat-types"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<ThreatType>) => {
      await apiRequest("/api/admin/threat-types", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/threat-types"] });
      setDialogOpen(false);
      toast({ title: "Threat type created successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating threat type", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<ThreatType> }) => {
      await apiRequest(`/api/admin/threat-types/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/threat-types"] });
      setDialogOpen(false);
      setEditingThreat(null);
      toast({ title: "Threat type updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating threat type", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/admin/threat-types/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/threat-types"] });
      toast({ title: "Threat type deleted successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting threat type", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      displayName: formData.get("displayName") as string,
      description: formData.get("description") as string,
      severity: formData.get("severity") as string,
      color: formData.get("color") as string,
      icon: formData.get("icon") as string,
      isActive: formData.get("isActive") === "true",
      sortOrder: parseInt(formData.get("sortOrder") as string || "0"),
    };

    if (editingThreat) {
      updateMutation.mutate({ id: editingThreat.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Threat Types</h2>
          <p className="text-muted-foreground">Configure threat classification and severity levels</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingThreat(null)} data-testid="button-add-threat">
              <Plus className="w-4 h-4 mr-2" />
              Add Threat Type
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingThreat ? "Edit Threat Type" : "Create Threat Type"}</DialogTitle>
              <DialogDescription>
                Define a new threat classification for counter-intelligence analysis
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Internal Name</Label>
                <Input 
                  id="name" 
                  name="name" 
                  defaultValue={editingThreat?.name}
                  placeholder="surveillance_pattern" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input 
                  id="displayName" 
                  name="displayName" 
                  defaultValue={editingThreat?.displayName}
                  placeholder="Surveillance Pattern" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  defaultValue={editingThreat?.description}
                  placeholder="Repeated vehicle appearances indicating potential surveillance" 
                  required 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="severity">Severity</Label>
                  <Select name="severity" defaultValue={editingThreat?.severity || "medium"} required>
                    <SelectTrigger>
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
                  <Label htmlFor="color">Color (Hex)</Label>
                  <Input 
                    id="color" 
                    name="color" 
                    defaultValue={editingThreat?.color || "#ef4444"}
                    placeholder="#ef4444" 
                    required 
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="icon">Icon Name</Label>
                  <Input 
                    id="icon" 
                    name="icon" 
                    defaultValue={editingThreat?.icon || ""}
                    placeholder="AlertTriangle" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sortOrder">Sort Order</Label>
                  <Input 
                    id="sortOrder" 
                    name="sortOrder" 
                    type="number"
                    defaultValue={editingThreat?.sortOrder || 0}
                    placeholder="0" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="isActive">Status</Label>
                <Select name="isActive" defaultValue={editingThreat?.isActive !== false ? "true" : "false"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Active</SelectItem>
                    <SelectItem value="false">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingThreat ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {threatTypes?.map((threat) => {
            const severityStyle = severityColors[threat.severity as keyof typeof severityColors] || 
              { bg: "bg-gray-500/10", text: "text-gray-500", badge: "outline" as const };
            return (
              <Card key={threat.id} data-testid={`threat-card-${threat.name}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-lg ${severityStyle.bg} flex items-center justify-center`}>
                      <AlertTriangle className={`w-6 h-6 ${severityStyle.text}`} />
                    </div>
                    <div className="flex gap-1">
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => {
                          setEditingThreat(threat);
                          setDialogOpen(true);
                        }}
                        data-testid={`button-edit-${threat.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => deleteMutation.mutate(threat.id)}
                        disabled={!canDeleteThreatTypes}
                        title={!canDeleteThreatTypes ? "Only Super Admin can delete threat types" : "Delete threat type"}
                        data-testid={`button-delete-${threat.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="mt-3">{threat.displayName}</CardTitle>
                  <CardDescription className="line-clamp-2">{threat.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <Badge variant={severityStyle.badge}>
                      {threat.severity.toUpperCase()}
                    </Badge>
                    <Badge variant={threat.isActive ? "default" : "secondary"}>
                      {threat.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
