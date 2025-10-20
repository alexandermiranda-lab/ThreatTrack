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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Settings, Star } from "lucide-react";
import type { AnalysisConfiguration } from "@shared/schema";

export default function AnalysisConfigPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AnalysisConfiguration | null>(null);
  const [configJson, setConfigJson] = useState("{}");

  const { data: configurations, isLoading } = useQuery<AnalysisConfiguration[]>({
    queryKey: ["/api/admin/analysis-configurations"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<AnalysisConfiguration>) => {
      await apiRequest("/api/admin/analysis-configurations", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analysis-configurations"] });
      setDialogOpen(false);
      setConfigJson("{}");
      toast({ title: "Configuration created successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error creating configuration", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<AnalysisConfiguration> }) => {
      await apiRequest(`/api/admin/analysis-configurations/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analysis-configurations"] });
      setDialogOpen(false);
      setEditingConfig(null);
      setConfigJson("{}");
      toast({ title: "Configuration updated successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error updating configuration", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/admin/analysis-configurations/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analysis-configurations"] });
      toast({ title: "Configuration deleted successfully" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error deleting configuration", 
        description: error.message,
        variant: "destructive" 
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    let parsedConfig;
    try {
      parsedConfig = JSON.parse(configJson);
    } catch (error) {
      toast({ 
        title: "Invalid JSON", 
        description: "Please enter valid JSON for the configuration",
        variant: "destructive" 
      });
      return;
    }

    const data = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      config: parsedConfig,
      isDefault: formData.get("isDefault") === "true",
      isActive: formData.get("isActive") === "true",
    };

    if (editingConfig) {
      updateMutation.mutate({ id: editingConfig.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const openEditDialog = (config: AnalysisConfiguration) => {
    setEditingConfig(config);
    setConfigJson(JSON.stringify(config.config, null, 2));
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Analysis Configurations</h2>
          <p className="text-muted-foreground">Fine-tune threat detection algorithms and thresholds</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => {
              setEditingConfig(null);
              setConfigJson(JSON.stringify({
                threatThreshold: 0.7,
                confidenceMinimum: 0.6,
                patternSensitivity: "high",
                frameAnalysisInterval: 2,
              }, null, 2));
            }} data-testid="button-add-config">
              <Plus className="w-4 h-4 mr-2" />
              Add Configuration
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingConfig ? "Edit Configuration" : "Create Configuration"}</DialogTitle>
              <DialogDescription>
                Define analysis parameters and detection thresholds
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Configuration Name</Label>
                <Input 
                  id="name" 
                  name="name" 
                  defaultValue={editingConfig?.name}
                  placeholder="High Security Profile" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  name="description" 
                  defaultValue={editingConfig?.description}
                  placeholder="Optimized for high-security environments with strict threat detection" 
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="config">Configuration JSON</Label>
                <Textarea 
                  id="config" 
                  name="config" 
                  value={configJson}
                  onChange={(e) => setConfigJson(e.target.value)}
                  className="font-mono text-sm h-64"
                  placeholder='{"threatThreshold": 0.7, "confidenceMinimum": 0.6}'
                  required 
                />
                <p className="text-xs text-muted-foreground">
                  JSON object with detection parameters (threatThreshold, confidenceMinimum, etc.)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="isDefault" 
                    name="isDefault" 
                    value="true"
                    defaultChecked={editingConfig?.isDefault}
                    className="rounded"
                  />
                  <Label htmlFor="isDefault" className="font-normal">Set as Default</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="isActive" 
                    name="isActive" 
                    value="true"
                    defaultChecked={editingConfig?.isActive !== false}
                    className="rounded"
                  />
                  <Label htmlFor="isActive" className="font-normal">Active</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingConfig ? "Update" : "Create"}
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {configurations?.map((config) => (
            <Card key={config.id} data-testid={`config-card-${config.name}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                      {config.isDefault ? (
                        <Star className="w-6 h-6 text-primary fill-primary" />
                      ) : (
                        <Settings className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <div>
                      <CardTitle>{config.name}</CardTitle>
                      {config.isDefault && (
                        <Badge variant="default" className="mt-1">Default</Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => openEditDialog(config)}
                      data-testid={`button-edit-${config.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => deleteMutation.mutate(config.id)}
                      data-testid={`button-delete-${config.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <CardDescription className="mt-2">{config.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <pre className="text-xs font-mono overflow-x-auto">
                      {JSON.stringify(config.config, null, 2)}
                    </pre>
                  </div>
                  <div className="flex items-center justify-between">
                    <Badge variant={config.isActive ? "default" : "secondary"}>
                      {config.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Updated {new Date(config.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
