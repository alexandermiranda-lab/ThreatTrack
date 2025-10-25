import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { Settings, AlertTriangle, Info } from "lucide-react";
import type { ThreatType, ThreatTypeTuningConfig } from "@shared/schema";

const severityColors = {
  none: { bg: "bg-green-500/10", text: "text-green-500" },
  low: { bg: "bg-blue-500/10", text: "text-blue-500" },
  medium: { bg: "bg-amber-500/10", text: "text-amber-500" },
  high: { bg: "bg-orange-500/10", text: "text-orange-500" },
  critical: { bg: "bg-red-500/10", text: "text-red-500" },
};

// Severity-based constraints for tuning
const severityConstraints = {
  critical: {
    minAppearances: { min: 5, max: 10, description: "Critical threats need 5-10 appearances minimum" },
    maxAppearances: { min: 20, max: 100, description: "20-100 or leave empty for unlimited" },
    temporalWindow: { min: 6, max: 48, description: "Within 6-48 hours for critical assessment" },
    patternSensitivity: { min: 0.6, max: 1.0, description: "High sensitivity required (0.6-1.0)" },
    minConfidence: { min: 0.6, max: 1.0, description: "High confidence required (0.6-1.0)" },
  },
  high: {
    minAppearances: { min: 3, max: 8, description: "High threats need 3-8 appearances minimum" },
    maxAppearances: { min: 5, max: 20, description: "5-20 appearances maximum range" },
    temporalWindow: { min: 12, max: 72, description: "Within 12-72 hours" },
    patternSensitivity: { min: 0.5, max: 0.9, description: "Moderate to high sensitivity (0.5-0.9)" },
    minConfidence: { min: 0.5, max: 0.9, description: "Moderate to high confidence (0.5-0.9)" },
  },
  medium: {
    minAppearances: { min: 2, max: 4, description: "Medium threats need 2-4 appearances minimum" },
    maxAppearances: { min: 3, max: 10, description: "3-10 appearances maximum range" },
    temporalWindow: { min: 24, max: 168, description: "Within 1-7 days" },
    patternSensitivity: { min: 0.3, max: 0.7, description: "Moderate sensitivity (0.3-0.7)" },
    minConfidence: { min: 0.3, max: 0.7, description: "Moderate confidence (0.3-0.7)" },
  },
  low: {
    minAppearances: { min: 1, max: 2, description: "Low threats need 1-2 appearances minimum" },
    maxAppearances: { min: 1, max: 5, description: "1-5 appearances maximum range" },
    temporalWindow: { min: 48, max: 336, description: "Within 2-14 days" },
    patternSensitivity: { min: 0.2, max: 0.6, description: "Low to moderate sensitivity (0.2-0.6)" },
    minConfidence: { min: 0.2, max: 0.6, description: "Low to moderate confidence (0.2-0.6)" },
  },
  none: {
    minAppearances: { min: 1, max: 1, description: "No threat baseline (1 appearance)" },
    maxAppearances: { min: 1, max: 2, description: "1-2 appearances maximum range" },
    temporalWindow: { min: 72, max: 720, description: "Extended time window (3-30 days)" },
    patternSensitivity: { min: 0.1, max: 0.5, description: "Low sensitivity (0.1-0.5)" },
    minConfidence: { min: 0.1, max: 0.5, description: "Low confidence baseline (0.1-0.5)" },
  },
};

export default function ThreatTuningPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Check if user is super_admin (only super_admin can update threat tuning configs)
  const canUpdateTuning = user?.role === "super_admin";
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedThreat, setSelectedThreat] = useState<ThreatType | null>(null);
  const [tuningConfig, setTuningConfig] = useState<Partial<ThreatTypeTuningConfig>>({});

  const { data: threatTypes, isLoading: loadingThreats } = useQuery<ThreatType[]>({
    queryKey: ["/api/admin/threat-types"],
  });

  const { data: tuningConfigs, isLoading: loadingConfigs } = useQuery<ThreatTypeTuningConfig[]>({
    queryKey: ["/api/admin/threat-tuning-configs"],
  });

  const updateMutation = useMutation({
    mutationFn: async ({ threatTypeId, data }: { threatTypeId: string; data: Partial<ThreatTypeTuningConfig> }) => {
      await apiRequest(`/api/admin/threat-types/${threatTypeId}/tuning`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/threat-tuning-configs"] });
      setDialogOpen(false);
      toast({ title: "Tuning configuration updated successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating tuning configuration",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleEditTuning = (threat: ThreatType) => {
    setSelectedThreat(threat);
    const existingConfig = tuningConfigs?.find((c) => c.threatTypeId === threat.id);
    if (existingConfig) {
      setTuningConfig(existingConfig);
    }
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!selectedThreat) return;

    // Validate constraints based on severity
    const constraints = severityConstraints[selectedThreat.severity as keyof typeof severityConstraints];
    
    const minApp = Number(tuningConfig.minAppearances);
    const maxApp = tuningConfig.maxAppearances ? Number(tuningConfig.maxAppearances) : null;
    const tempWindow = Number(tuningConfig.temporalWindowHours);
    const patternSens = Number(tuningConfig.patternSensitivity);
    const minConf = Number(tuningConfig.minConfidenceScore);

    if (minApp < constraints.minAppearances.min || minApp > constraints.minAppearances.max) {
      toast({
        title: "Validation Error",
        description: `Min appearances must be between ${constraints.minAppearances.min} and ${constraints.minAppearances.max} for ${selectedThreat.severity} severity`,
        variant: "destructive",
      });
      return;
    }

    if (maxApp !== null && (maxApp < constraints.maxAppearances.min || maxApp > constraints.maxAppearances.max)) {
      toast({
        title: "Validation Error",
        description: `Max appearances must be between ${constraints.maxAppearances.min} and ${constraints.maxAppearances.max} for ${selectedThreat.severity} severity`,
        variant: "destructive",
      });
      return;
    }

    updateMutation.mutate({ threatTypeId: selectedThreat.id, data: tuningConfig });
  };

  if (loadingThreats || loadingConfigs) {
    return <div className="flex items-center justify-center p-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Threat Type Tuning</h2>
        <p className="text-muted-foreground">
          Fine-tune detection thresholds and parameters for each threat severity level
        </p>
      </div>

      <div className="grid gap-4">
        {threatTypes?.map((threat) => {
          const config = tuningConfigs?.find((c) => c.threatTypeId === threat.id);
          const colors = severityColors[threat.severity as keyof typeof severityColors];

          return (
            <Card key={threat.id} data-testid={`card-threat-tuning-${threat.id}`}>
              <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-lg">{threat.displayName}</CardTitle>
                    <Badge variant="outline" className={`${colors.bg} ${colors.text}`}>
                      {threat.severity}
                    </Badge>
                  </div>
                  <CardDescription className="mt-1">{threat.description}</CardDescription>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => handleEditTuning(threat)}
                  disabled={!canUpdateTuning}
                  title={!canUpdateTuning ? "Only Super Admin can update threat tuning configurations" : "Configure tuning"}
                  data-testid={`button-edit-tuning-${threat.id}`}
                >
                  <Settings className="w-4 h-4" />
                </Button>
              </CardHeader>
              {config && (
                <CardContent className="pt-4 border-t">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Min Appearances</div>
                      <div className="font-medium" data-testid={`text-min-app-${threat.id}`}>
                        {config.minAppearances}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Max Appearances</div>
                      <div className="font-medium" data-testid={`text-max-app-${threat.id}`}>
                        {config.maxAppearances ?? "Unlimited"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Time Window</div>
                      <div className="font-medium" data-testid={`text-time-window-${threat.id}`}>
                        {config.temporalWindowHours}h
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Pattern Sensitivity</div>
                      <div className="font-medium" data-testid={`text-pattern-sens-${threat.id}`}>
                        {(config.patternSensitivity * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {selectedThreat && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Tune {selectedThreat.displayName} Detection</DialogTitle>
              <DialogDescription>
                Configure detection parameters for {selectedThreat.severity} severity threats.
                Constraints are enforced based on severity level.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Severity constraints info */}
              <div className={`p-3 rounded-md ${severityColors[selectedThreat.severity as keyof typeof severityColors].bg} flex items-start gap-2`}>
                <Info className="w-4 h-4 mt-0.5" />
                <div className="text-sm">
                  <strong>Severity: {selectedThreat.severity}</strong> - This severity level has specific constraints
                  to ensure accurate threat assessment.
                </div>
              </div>

              {/* Appearance Thresholds */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="minAppearances">Minimum Appearances *</Label>
                  <Input
                    id="minAppearances"
                    type="number"
                    value={tuningConfig.minAppearances ?? ""}
                    onChange={(e) => setTuningConfig({ ...tuningConfig, minAppearances: parseInt(e.target.value) })}
                    placeholder="e.g., 5"
                    data-testid="input-min-appearances"
                  />
                  <p className="text-xs text-muted-foreground">
                    {severityConstraints[selectedThreat.severity as keyof typeof severityConstraints].minAppearances.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxAppearances">Maximum Appearances</Label>
                  <Input
                    id="maxAppearances"
                    type="number"
                    value={tuningConfig.maxAppearances ?? ""}
                    onChange={(e) => setTuningConfig({ ...tuningConfig, maxAppearances: e.target.value ? parseInt(e.target.value) : null })}
                    placeholder="Leave empty for unlimited"
                    data-testid="input-max-appearances"
                  />
                  <p className="text-xs text-muted-foreground">
                    Leave empty for unlimited (recommended for critical)
                  </p>
                </div>
              </div>

              {/* Time Window */}
              <div className="space-y-2">
                <Label htmlFor="temporalWindow">Temporal Window (hours) *</Label>
                <Input
                  id="temporalWindow"
                  type="number"
                  value={tuningConfig.temporalWindowHours ?? ""}
                  onChange={(e) => setTuningConfig({ ...tuningConfig, temporalWindowHours: parseInt(e.target.value) })}
                  placeholder="e.g., 24"
                  data-testid="input-temporal-window"
                />
                <p className="text-xs text-muted-foreground">
                  {severityConstraints[selectedThreat.severity as keyof typeof severityConstraints].temporalWindow.description}
                </p>
              </div>

              {/* Sensitivity Controls */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="patternSensitivity">Pattern Sensitivity (0-1) *</Label>
                  <Input
                    id="patternSensitivity"
                    type="number"
                    step="0.1"
                    min="0"
                    max="1"
                    value={tuningConfig.patternSensitivity ?? ""}
                    onChange={(e) => setTuningConfig({ ...tuningConfig, patternSensitivity: parseFloat(e.target.value) })}
                    placeholder="e.g., 0.7"
                    data-testid="input-pattern-sensitivity"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="minConfidence">Min Confidence Score (0-1) *</Label>
                  <Input
                    id="minConfidence"
                    type="number"
                    step="0.1"
                    min="0"
                    max="1"
                    value={tuningConfig.minConfidenceScore ?? ""}
                    onChange={(e) => setTuningConfig({ ...tuningConfig, minConfidenceScore: parseFloat(e.target.value) })}
                    placeholder="e.g., 0.7"
                    data-testid="input-min-confidence"
                  />
                </div>
              </div>

              {/* Pattern Requirements */}
              <div className="space-y-3">
                <Label>Pattern Requirements</Label>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-medium">Require Following Pattern</div>
                    <div className="text-xs text-muted-foreground">Must show evidence of following behavior</div>
                  </div>
                  <Switch
                    checked={tuningConfig.requireFollowingPattern ?? false}
                    onCheckedChange={(checked) => setTuningConfig({ ...tuningConfig, requireFollowingPattern: checked })}
                    data-testid="switch-require-following"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="font-medium">Require Surveillance Pattern</div>
                    <div className="text-xs text-muted-foreground">Must show evidence of surveillance behavior</div>
                  </div>
                  <Switch
                    checked={tuningConfig.requireSurveillancePattern ?? false}
                    onCheckedChange={(checked) => setTuningConfig({ ...tuningConfig, requireSurveillancePattern: checked })}
                    data-testid="switch-require-surveillance"
                  />
                </div>
              </div>

              {/* Custom Description */}
              <div className="space-y-2">
                <Label htmlFor="customDescription">Custom Description (Optional)</Label>
                <Textarea
                  id="customDescription"
                  value={tuningConfig.customDescription ?? ""}
                  onChange={(e) => setTuningConfig({ ...tuningConfig, customDescription: e.target.value })}
                  placeholder="Override the default threat description with custom text..."
                  rows={3}
                  data-testid="textarea-custom-description"
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Admin Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={tuningConfig.notes ?? ""}
                  onChange={(e) => setTuningConfig({ ...tuningConfig, notes: e.target.value })}
                  placeholder="Internal notes about this tuning configuration..."
                  rows={2}
                  data-testid="textarea-notes"
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={updateMutation.isPending} data-testid="button-save-tuning">
                {updateMutation.isPending ? "Saving..." : "Save Configuration"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
