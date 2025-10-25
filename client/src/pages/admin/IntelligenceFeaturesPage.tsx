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
import { Plus, Pencil, Trash2, Zap, Eye, BarChart3, FileText } from "lucide-react";
import type { IntelligenceFeature } from "@shared/schema";

const categoryIcons = {
  detection: Eye,
  classification: FileText,
  behavioral: BarChart3,
  quality: Zap,
  analysis: BarChart3,
  reporting: FileText,
  automation: Zap,
};

const categoryColors = {
  detection: { bg: "bg-blue-500/10", text: "text-blue-500" },
  classification: { bg: "bg-cyan-500/10", text: "text-cyan-500" },
  behavioral: { bg: "bg-purple-500/10", text: "text-purple-500" },
  quality: { bg: "bg-emerald-500/10", text: "text-emerald-500" },
  analysis: { bg: "bg-indigo-500/10", text: "text-indigo-500" },
  reporting: { bg: "bg-green-500/10", text: "text-green-500" },
  automation: { bg: "bg-amber-500/10", text: "text-amber-500" },
};

export default function IntelligenceFeaturesPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Check if user is super_admin (only super_admin can delete intelligence features)
  const canDeleteFeatures = user?.role === "super_admin";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFeature, setEditingFeature] = useState<IntelligenceFeature | null>(null);

  const { data: features, isLoading } = useQuery<IntelligenceFeature[]>({
    queryKey: ["/api/admin/intelligence-features"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<IntelligenceFeature>) => {
      await apiRequest("/api/admin/intelligence-features", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/intelligence-features"] });
      setDialogOpen(false);
      toast({ title: "Intelligence feature created successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating feature", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<IntelligenceFeature> }) => {
      await apiRequest(`/api/admin/intelligence-features/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/intelligence-features"] });
      setDialogOpen(false);
      setEditingFeature(null);
      toast({ title: "Intelligence feature updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating feature", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/admin/intelligence-features/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/intelligence-features"] });
      toast({ title: "Intelligence feature deleted successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting feature", 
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
      category: formData.get("category") as string,
      requiresSubscription: (formData.get("requiresSubscription") as string) || null,
      isActive: formData.get("isActive") === "true",
      sortOrder: parseInt(formData.get("sortOrder") as string || "0"),
    };

    if (editingFeature) {
      updateMutation.mutate({ id: editingFeature.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Intelligence Features</h2>
          <p className="text-muted-foreground">Manage analysis capabilities and features</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingFeature(null)} data-testid="button-add-feature">
              <Plus className="w-4 h-4 mr-2" />
              Add Feature
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingFeature ? "Edit Feature" : "Create Feature"}</DialogTitle>
              <DialogDescription>
                Define a new intelligence analysis capability
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Internal Name</Label>
                <Input 
                  id="name" 
                  name="name" 
                  defaultValue={editingFeature?.name}
                  placeholder="advanced_pattern_detection" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input 
                  id="displayName" 
                  name="displayName" 
                  defaultValue={editingFeature?.displayName}
                  placeholder="Advanced Pattern Detection" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  defaultValue={editingFeature?.description}
                  placeholder="AI-powered pattern recognition for surveillance detection" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select name="category" defaultValue={editingFeature?.category || "detection"} required>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="detection">Detection</SelectItem>
                    <SelectItem value="analysis">Analysis</SelectItem>
                    <SelectItem value="reporting">Reporting</SelectItem>
                    <SelectItem value="automation">Automation</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="requiresSubscription">Requires Subscription</Label>
                <Select name="requiresSubscription" defaultValue={editingFeature?.requiresSubscription || "null"}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="null">Free (All Users)</SelectItem>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sortOrder">Sort Order</Label>
                  <Input 
                    id="sortOrder" 
                    name="sortOrder" 
                    type="number"
                    defaultValue={editingFeature?.sortOrder || 0}
                    placeholder="0" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="isActive">Status</Label>
                  <Select name="isActive" defaultValue={editingFeature?.isActive !== false ? "true" : "false"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Active</SelectItem>
                      <SelectItem value="false">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingFeature ? "Update" : "Create"}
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
          {features?.map((feature) => {
            const Icon = categoryIcons[feature.category as keyof typeof categoryIcons] || Zap;
            const categoryStyle = categoryColors[feature.category as keyof typeof categoryColors] || 
              { bg: "bg-gray-500/10", text: "text-gray-500" };
            return (
              <Card key={feature.id} data-testid={`feature-card-${feature.name}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className={`w-12 h-12 rounded-lg ${categoryStyle.bg} flex items-center justify-center`}>
                      <Icon className={`w-6 h-6 ${categoryStyle.text}`} />
                    </div>
                    <div className="flex gap-1">
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => {
                          setEditingFeature(feature);
                          setDialogOpen(true);
                        }}
                        data-testid={`button-edit-${feature.name}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => deleteMutation.mutate(feature.id)}
                        disabled={!canDeleteFeatures}
                        title={!canDeleteFeatures ? "Only Super Admin can delete intelligence features" : "Delete intelligence feature"}
                        data-testid={`button-delete-${feature.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <CardTitle className="mt-3">{feature.displayName}</CardTitle>
                  <CardDescription className="line-clamp-2">{feature.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary">{feature.category}</Badge>
                    {feature.requiresSubscription && (
                      <Badge variant="outline">{feature.requiresSubscription}</Badge>
                    )}
                    <Badge variant={feature.isActive ? "default" : "secondary"}>
                      {feature.isActive ? "Active" : "Inactive"}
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
