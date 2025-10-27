import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import {
  DollarSign,
  Plus,
  Edit,
  Trash2,
  Check,
  X,
  FileVideo,
  Zap,
  TrendingUp,
  Shield,
  Sparkles,
} from "lucide-react";
import type { SubscriptionPlan } from "@shared/schema";

export default function PlansPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Check if user is super_admin (only super_admin can delete plans)
  const canDeletePlans = user?.role === "super_admin";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [planToDelete, setPlanToDelete] = useState<string | null>(null);
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeature, setNewFeature] = useState("");
  const [trialFeatures, setTrialFeatures] = useState<string[]>([]);
  const [newTrialFeature, setNewTrialFeature] = useState("");
  const [trialDays, setTrialDays] = useState<string | null>(null);

  const { data: plans = [], isLoading } = useQuery<SubscriptionPlan[]>({
    queryKey: ["/api/admin/plans"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: Partial<SubscriptionPlan>) => {
      return await apiRequest("/api/admin/plans", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
      toast({ title: "Plan created successfully" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error creating plan",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<SubscriptionPlan> }) => {
      return await apiRequest(`/api/admin/plans/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
      toast({ title: "Plan updated successfully" });
      setDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error updating plan",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest(`/api/admin/plans/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/plans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/subscription-plans"] });
      toast({ title: "Plan deleted successfully" });
      setDeleteDialogOpen(false);
      setPlanToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting plan",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    // Parse and validate numeric fields with defaults
    const priceMonthlyStr = formData.get("priceMonthly") as string;
    const priceYearlyStr = formData.get("priceYearly") as string;
    const videoLimitStr = formData.get("videoLimit") as string;
    const sortOrderStr = formData.get("sortOrder") as string;

    const priceMonthly = parseFloat(priceMonthlyStr) || 0;
    const priceYearly = priceYearlyStr ? parseFloat(priceYearlyStr) : null;
    const videoLimit = parseInt(videoLimitStr) || 0;
    const sortOrder = parseInt(sortOrderStr) || 0;

    const data: any = {
      name: formData.get("name"),
      displayName: formData.get("displayName"),
      description: formData.get("description"),
      priceMonthly: Math.round(priceMonthly * 100), // Convert to cents
      priceYearly: priceYearly !== null ? Math.round(priceYearly * 100) : null,
      videoLimit,
      features: features,
      trialFeatures: trialDays ? trialFeatures : null, // Only include trial features if trial is enabled
      allowCustomThreatSettings: formData.get("allowCustomThreatSettings") === "on",
      allowAdvancedAnalytics: formData.get("allowAdvancedAnalytics") === "on",
      allowApiAccess: formData.get("allowApiAccess") === "on",
      priorityProcessing: formData.get("priorityProcessing") === "on",
      isActive: formData.get("isActive") === "on",
      sortOrder,
      trialDays: trialDays ? parseInt(trialDays) : null,
    };

    if (editingPlan) {
      updateMutation.mutate({ id: editingPlan.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setFeatures([]);
    setNewFeature("");
    setTrialFeatures([]);
    setNewTrialFeature("");
    setTrialDays(null);
  };

  const handleEdit = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFeatures(Array.isArray(plan.features) ? plan.features as string[] : []);
    setTrialFeatures(Array.isArray(plan.trialFeatures) ? plan.trialFeatures as string[] : []);
    setTrialDays(plan.trialDays ? plan.trialDays.toString() : null);
    setDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setPlanToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (planToDelete) {
      deleteMutation.mutate(planToDelete);
    }
  };

  const addFeature = () => {
    if (newFeature.trim()) {
      setFeatures([...features, newFeature.trim()]);
      setNewFeature("");
    }
  };

  const removeFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  const addTrialFeature = () => {
    if (newTrialFeature.trim()) {
      setTrialFeatures([...trialFeatures, newTrialFeature.trim()]);
      setNewTrialFeature("");
    }
  };

  const removeTrialFeature = (index: number) => {
    setTrialFeatures(trialFeatures.filter((_, i) => i !== index));
  };

  const formatPrice = (cents: number | null) => {
    if (cents === null) return "—";
    return `$${(cents / 100).toFixed(2)}`;
  };

  const activePlans = plans.filter(p => p.isActive);
  const inactivePlans = plans.filter(p => !p.isActive);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-plans-title">
            Subscription Plans
          </h1>
          <p className="text-muted-foreground">
            Manage pricing tiers, features, and limits
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="button-create-plan">
          <Plus className="w-4 h-4 mr-2" />
          Create Plan
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Plans</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-plans">{plans.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Plans</CardTitle>
            <Check className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-active-plans">{activePlans.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lowest Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-lowest-price">
              {plans.length > 0 ? formatPrice(Math.min(...plans.map(p => p.priceMonthly))) : "—"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Highest Price</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-highest-price">
              {plans.length > 0 ? formatPrice(Math.max(...plans.map(p => p.priceMonthly))) : "—"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plans Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading plans...</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Plans */}
          {activePlans.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Active Plans</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {activePlans.sort((a, b) => a.sortOrder - b.sortOrder).map((plan) => (
                  <Card key={plan.id} data-testid={`card-plan-${plan.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle>{plan.displayName}</CardTitle>
                          <CardDescription>{plan.description}</CardDescription>
                        </div>
                        <Badge variant="default">
                          Active
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Pricing */}
                      <div className="space-y-2">
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-bold">{formatPrice(plan.priceMonthly)}</span>
                          <span className="text-muted-foreground">/month</span>
                        </div>
                        {plan.priceYearly && (
                          <div className="text-sm text-muted-foreground">
                            {formatPrice(plan.priceYearly)}/year
                          </div>
                        )}
                      </div>

                      {/* Video Limit */}
                      <div className="flex items-center gap-2 text-sm">
                        <FileVideo className="w-4 h-4 text-primary" />
                        <span>
                          {plan.videoLimit === -1 ? "Unlimited" : plan.videoLimit} videos/month
                        </span>
                      </div>

                      {/* Trial Period */}
                      {plan.trialDays && (
                        <div className="flex items-center gap-2 text-sm">
                          <Sparkles className="w-4 h-4 text-primary" />
                          <span>{plan.trialDays} day free trial</span>
                        </div>
                      )}

                      {/* Features */}
                      <div className="space-y-2">
                        {Array.isArray(plan.features) && (plan.features as string[]).slice(0, 3).map((feature, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-sm">
                            <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <span>{feature}</span>
                          </div>
                        ))}
                        {Array.isArray(plan.features) && (plan.features as string[]).length > 3 && (
                          <p className="text-sm text-muted-foreground">
                            +{(plan.features as string[]).length - 3} more features
                          </p>
                        )}
                      </div>

                      {/* Premium Features */}
                      <div className="flex flex-wrap gap-1">
                        {plan.allowCustomThreatSettings && (
                          <Badge variant="secondary" className="text-xs">Custom Threats</Badge>
                        )}
                        {plan.allowAdvancedAnalytics && (
                          <Badge variant="secondary" className="text-xs">Analytics</Badge>
                        )}
                        {plan.allowApiAccess && (
                          <Badge variant="secondary" className="text-xs">API Access</Badge>
                        )}
                        {plan.priorityProcessing && (
                          <Badge variant="secondary" className="text-xs">Priority</Badge>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleEdit(plan)}
                        data-testid={`button-edit-${plan.id}`}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(plan.id)}
                        disabled={!canDeletePlans}
                        title={!canDeletePlans ? "Only Super Admin can delete subscription plans" : "Delete plan"}
                        data-testid={`button-delete-${plan.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Inactive Plans */}
          {inactivePlans.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Inactive Plans</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {inactivePlans.map((plan) => (
                  <Card key={plan.id} className="opacity-60">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle>{plan.displayName}</CardTitle>
                          <CardDescription>{plan.description}</CardDescription>
                        </div>
                        <Badge variant="outline">
                          Inactive
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold">{formatPrice(plan.priceMonthly)}</span>
                        <span className="text-muted-foreground">/month</span>
                      </div>
                    </CardContent>
                    <CardFooter className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleEdit(plan)}
                        data-testid={`button-edit-inactive-${plan.id}`}
                      >
                        <Edit className="w-4 h-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(plan.id)}
                        disabled={!canDeletePlans}
                        title={!canDeletePlans ? "Only Super Admin can delete subscription plans" : "Delete plan"}
                        data-testid={`button-delete-inactive-${plan.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {plans.length === 0 && (
            <div className="text-center py-12">
              <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No plans yet</h3>
              <p className="text-muted-foreground mb-4">Create your first subscription plan to get started</p>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Plan
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPlan ? "Edit Plan" : "Create New Plan"}</DialogTitle>
            <DialogDescription>
              Configure pricing, limits, and features for this subscription tier
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              {/* Basic Info */}
              <div className="space-y-2 col-span-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  name="displayName"
                  placeholder="e.g., Professional"
                  defaultValue={editingPlan?.displayName}
                  required
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="name">Internal Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g., professional"
                  defaultValue={editingPlan?.name}
                  required
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Brief description of this plan..."
                  defaultValue={editingPlan?.description}
                  required
                />
              </div>

              {/* Pricing */}
              <div className="space-y-2">
                <Label htmlFor="priceMonthly">Monthly Price ($)</Label>
                <Input
                  id="priceMonthly"
                  name="priceMonthly"
                  type="number"
                  step="0.01"
                  placeholder="29.99"
                  defaultValue={editingPlan ? (editingPlan.priceMonthly / 100).toFixed(2) : ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="priceYearly">Yearly Price ($, optional)</Label>
                <Input
                  id="priceYearly"
                  name="priceYearly"
                  type="number"
                  step="0.01"
                  placeholder="299.99"
                  defaultValue={editingPlan?.priceYearly ? (editingPlan.priceYearly / 100).toFixed(2) : ""}
                />
              </div>

              {/* Limits */}
              <div className="space-y-2">
                <Label htmlFor="videoLimit">Video Limit/Month (-1 = Unlimited)</Label>
                <Input
                  id="videoLimit"
                  name="videoLimit"
                  type="number"
                  placeholder="10"
                  defaultValue={editingPlan?.videoLimit}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sortOrder">Sort Order</Label>
                <Input
                  id="sortOrder"
                  name="sortOrder"
                  type="number"
                  placeholder="0"
                  defaultValue={editingPlan?.sortOrder || 0}
                />
              </div>

              {/* Trial Period */}
              <div className="space-y-2 col-span-2">
                <Label htmlFor="trialDays">Trial Period</Label>
                <Select value={trialDays || "none"} onValueChange={(value) => setTrialDays(value === "none" ? null : value)}>
                  <SelectTrigger id="trialDays" data-testid="select-trial-period">
                    <SelectValue placeholder="Select trial period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Trial</SelectItem>
                    <SelectItem value="7">7 Days Trial</SelectItem>
                    <SelectItem value="15">15 Days Trial</SelectItem>
                    <SelectItem value="30">30 Days Trial</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Optional trial period for new subscriptions (typically for Starter plan)
                </p>
              </div>

              {/* Base Subscription Features */}
              <div className="space-y-2 col-span-2">
                <Label className="text-base font-semibold">Base Subscription Features</Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Features available after trial ends (or immediately if no trial)
                </p>
                <div className="space-y-2">
                  {features.map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input value={feature} readOnly className="flex-1" />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => removeFeature(idx)}
                        data-testid={`button-remove-base-feature-${idx}`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <Input
                      value={newFeature}
                      onChange={(e) => setNewFeature(e.target.value)}
                      placeholder="Add a base feature..."
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addFeature();
                        }
                      }}
                      data-testid="input-new-base-feature"
                    />
                    <Button type="button" variant="outline" onClick={addFeature} data-testid="button-add-base-feature">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Trial Features - Only show if trial is enabled */}
              {trialDays && (
                <div className="space-y-2 col-span-2 border rounded-lg p-4 bg-blue-50/50 dark:bg-blue-950/20">
                  <Label className="text-base font-semibold text-blue-900 dark:text-blue-100">Trial Features</Label>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mb-2">
                    Features only available during the {trialDays}-day trial period. After trial ends, users will only have Base Subscription Features.
                  </p>
                  <div className="space-y-2">
                    {trialFeatures.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input value={feature} readOnly className="flex-1 bg-white dark:bg-background" />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => removeTrialFeature(idx)}
                          data-testid={`button-remove-trial-feature-${idx}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    <div className="flex items-center gap-2">
                      <Input
                        value={newTrialFeature}
                        onChange={(e) => setNewTrialFeature(e.target.value)}
                        placeholder="Add a trial-only feature..."
                        className="bg-white dark:bg-background"
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTrialFeature();
                          }
                        }}
                        data-testid="input-new-trial-feature"
                      />
                      <Button type="button" variant="outline" onClick={addTrialFeature} data-testid="button-add-trial-feature">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Premium Features */}
              <div className="col-span-2 space-y-4 border rounded-lg p-4">
                <h4 className="font-semibold">Premium Features</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="allowCustomThreatSettings">Custom Threat Settings</Label>
                    <Switch
                      id="allowCustomThreatSettings"
                      name="allowCustomThreatSettings"
                      defaultChecked={editingPlan?.allowCustomThreatSettings}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="allowAdvancedAnalytics">Advanced Analytics</Label>
                    <Switch
                      id="allowAdvancedAnalytics"
                      name="allowAdvancedAnalytics"
                      defaultChecked={editingPlan?.allowAdvancedAnalytics}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="allowApiAccess">API Access</Label>
                    <Switch
                      id="allowApiAccess"
                      name="allowApiAccess"
                      defaultChecked={editingPlan?.allowApiAccess}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="priorityProcessing">Priority Processing</Label>
                    <Switch
                      id="priorityProcessing"
                      name="priorityProcessing"
                      defaultChecked={editingPlan?.priorityProcessing}
                    />
                  </div>
                </div>
              </div>

              {/* Status */}
              <div className="col-span-2 flex items-center justify-between">
                <Label htmlFor="isActive">Plan Active</Label>
                <Switch
                  id="isActive"
                  name="isActive"
                  defaultChecked={editingPlan?.isActive ?? true}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? "Saving..." : "Save Plan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this subscription plan. This action cannot be undone.
              Users with this plan will need to be reassigned to another plan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
