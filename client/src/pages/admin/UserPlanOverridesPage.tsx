import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { AdminSidebar } from "@/components/AdminSidebar";
import { Breadcrumb } from "@/components/Breadcrumb";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Settings, Trash2, Users, AlertCircle, CheckCircle2, Plus } from "lucide-react";

type User = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
};

type UserPlanOverride = {
  id: string;
  userId: string;
  videoLimitOverride: number | null;
  featuresOverride: string[] | null;
  reportingFeaturesOverride: string[] | null;
  notes: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  user: User;
};

type SubscriptionWithPlan = {
  id: string;
  userId: string;
  planId: string;
  status: string;
  plan: {
    id: string;
    name: string;
    displayName: string;
    videoLimit: number;
    features: string[];
  };
};

export default function UserPlanOverridesPage() {
  const { toast } = useToast();
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [editingOverride, setEditingOverride] = useState<UserPlanOverride | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [showBulkDialog, setShowBulkDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Form state for override dialog
  const [videoLimitOverride, setVideoLimitOverride] = useState<string>("");
  const [notes, setNotes] = useState("");

  // Fetch all users
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
  });

  // Fetch all subscriptions
  const { data: subscriptions = [], isLoading: subscriptionsLoading } = useQuery<SubscriptionWithPlan[]>({
    queryKey: ["/api/admin/subscriptions"],
  });

  // Fetch all overrides
  const { data: overrides = [], isLoading: overridesLoading } = useQuery<UserPlanOverride[]>({
    queryKey: ["/api/admin/user-plan-overrides"],
  });

  // Create/Update override mutation
  const createOverrideMutation = useMutation({
    mutationFn: async (data: {
      userId: string;
      videoLimitOverride: number | null;
      featuresOverride: string[] | null;
      reportingFeaturesOverride: string[] | null;
      notes: string | null;
    }) => {
      const res = await apiRequest("/api/admin/user-plan-overrides", "POST", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-plan-overrides"] });
      toast({
        title: "Success",
        description: "User plan override updated successfully",
      });
      setShowDialog(false);
      setEditingOverride(null);
      setVideoLimitOverride("");
      setNotes("");
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update user plan override",
      });
    },
  });

  // Bulk create/update mutation
  const bulkOverrideMutation = useMutation({
    mutationFn: async (data: {
      userIds: string[];
      override: {
        videoLimitOverride: number | null;
        featuresOverride: string[] | null;
        reportingFeaturesOverride: string[] | null;
        notes: string | null;
      };
    }) => {
      const res = await apiRequest("/api/admin/user-plan-overrides/bulk", "POST", data);
      return await res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-plan-overrides"] });
      toast({
        title: "Success",
        description: data.message || "Bulk update completed successfully",
      });
      setShowBulkDialog(false);
      setSelectedUsers([]);
      setVideoLimitOverride("");
      setNotes("");
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to perform bulk update",
      });
    },
  });

  // Delete override mutation
  const deleteOverrideMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await apiRequest(`/api/admin/user-plan-overrides/${userId}`, "DELETE");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/user-plan-overrides"] });
      toast({
        title: "Success",
        description: "Override removed. User will use plan defaults.",
      });
      setShowDeleteDialog(false);
      setUserToDelete(null);
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete override",
      });
    },
  });

  const handleSaveOverride = (userId: string) => {
    const parsedLimit = videoLimitOverride === "" ? null : videoLimitOverride === "-1" ? -1 : parseInt(videoLimitOverride);
    console.log("=== handleSaveOverride ===");
    console.log("Raw videoLimitOverride:", videoLimitOverride);
    console.log("Parsed videoLimitOverride:", parsedLimit);
    console.log("Is NaN:", isNaN(parsedLimit as any));
    
    const payload = {
      userId,
      videoLimitOverride: parsedLimit,
      featuresOverride: null, // Can be extended later
      reportingFeaturesOverride: null, // Can be extended later
      notes: notes || null,
    };
    
    console.log("Mutation payload:", JSON.stringify(payload, null, 2));
    createOverrideMutation.mutate(payload);
  };

  const handleBulkSave = () => {
    bulkOverrideMutation.mutate({
      userIds: selectedUsers,
      override: {
        videoLimitOverride: videoLimitOverride === "" ? null : videoLimitOverride === "-1" ? -1 : parseInt(videoLimitOverride),
        featuresOverride: null,
        reportingFeaturesOverride: null,
        notes: notes || null,
      },
    });
  };

  const handleDeleteOverride = (userId: string) => {
    setUserToDelete(userId);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      deleteOverrideMutation.mutate(userToDelete);
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const getOverrideForUser = (userId: string) => {
    return overrides.find(o => o.userId === userId);
  };

  const getSubscriptionForUser = (userId: string) => {
    return subscriptions.find(s => s.userId === userId);
  };

  const getEffectiveVideoLimit = (userId: string) => {
    const override = getOverrideForUser(userId);
    const subscription = getSubscriptionForUser(userId);
    
    if (override?.videoLimitOverride !== null && override?.videoLimitOverride !== undefined) {
      return override.videoLimitOverride;
    }
    
    return subscription?.plan.videoLimit || 0;
  };

  const filteredUsers = users.filter(user =>
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.lastName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isLoading = usersLoading || subscriptionsLoading || overridesLoading;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AdminSidebar />
      
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b bg-card px-6 py-4">
          <Breadcrumb
            items={[
              { label: "Admin", href: "/admin" },
              { label: "System", href: "/admin" },
              { label: "User Plan Overrides" },
            ]}
          />
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-7xl space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">User Plan Overrides</h1>
                <p className="text-muted-foreground mt-1">
                  Customize video limits and features for individual users
                </p>
              </div>
              
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    setEditingOverride(null);
                    setShowDialog(true);
                  }}
                  data-testid="button-create-override"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create Override
                </Button>
                
                <Button
                  onClick={() => setShowBulkDialog(true)}
                  disabled={selectedUsers.length === 0}
                  data-testid="button-bulk-override"
                  variant="outline"
                >
                  <Users className="mr-2 h-4 w-4" />
                  Bulk Assign ({selectedUsers.length})
                </Button>
              </div>
            </div>

            {/* Info Cards */}
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-users">{users.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Overrides</CardTitle>
                  <Settings className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-active-overrides">{overrides.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Selected Users</CardTitle>
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-selected-users">{selectedUsers.length}</div>
                </CardContent>
              </Card>
            </div>

            {/* Search */}
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search users by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  data-testid="input-search-users"
                />
              </div>
            </div>

            {/* Users Table */}
            <Card>
              <CardHeader>
                <CardTitle>User Overrides</CardTitle>
                <CardDescription>
                  Manage custom video limits and features for each user. Overrides take precedence over plan defaults.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedUsers(filteredUsers.map(u => u.id));
                              } else {
                                setSelectedUsers([]);
                              }
                            }}
                            data-testid="checkbox-select-all"
                          />
                        </TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Plan Limit</TableHead>
                        <TableHead>Override Limit</TableHead>
                        <TableHead>Effective Limit</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                            No users found
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredUsers.map((user) => {
                          const override = getOverrideForUser(user.id);
                          const subscription = getSubscriptionForUser(user.id);
                          const effectiveLimit = getEffectiveVideoLimit(user.id);
                          const hasOverride = override !== undefined;

                          return (
                            <TableRow key={user.id} data-testid={`row-user-${user.id}`}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedUsers.includes(user.id)}
                                  onCheckedChange={() => toggleUserSelection(user.id)}
                                  data-testid={`checkbox-user-${user.id}`}
                                />
                              </TableCell>
                              <TableCell>
                                <div>
                                  <div className="font-medium" data-testid={`text-user-name-${user.id}`}>
                                    {user.firstName} {user.lastName}
                                  </div>
                                  <div className="text-sm text-muted-foreground" data-testid={`text-user-email-${user.id}`}>
                                    {user.email}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                {subscription ? (
                                  <Badge variant="outline" data-testid={`badge-plan-${user.id}`}>
                                    {subscription.plan.displayName}
                                  </Badge>
                                ) : (
                                  <span className="text-sm text-muted-foreground">No plan</span>
                                )}
                              </TableCell>
                              <TableCell data-testid={`text-plan-limit-${user.id}`}>
                                {subscription?.plan.videoLimit === -1 ? "Unlimited" : subscription?.plan.videoLimit || "N/A"}
                              </TableCell>
                              <TableCell data-testid={`text-override-limit-${user.id}`}>
                                {override?.videoLimitOverride !== null && override?.videoLimitOverride !== undefined ? (
                                  <Badge variant="secondary">
                                    {override.videoLimitOverride === -1 ? "Unlimited" : override.videoLimitOverride}
                                  </Badge>
                                ) : (
                                  <span className="text-sm text-muted-foreground">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <span className="font-medium" data-testid={`text-effective-limit-${user.id}`}>
                                  {effectiveLimit === -1 ? "Unlimited" : effectiveLimit}
                                </span>
                              </TableCell>
                              <TableCell>
                                {hasOverride ? (
                                  <Badge data-testid={`badge-status-${user.id}`}>
                                    <AlertCircle className="mr-1 h-3 w-3" />
                                    Override Active
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" data-testid={`badge-status-${user.id}`}>
                                    Plan Default
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingOverride(override || { userId: user.id } as any);
                                    setVideoLimitOverride(override?.videoLimitOverride?.toString() || "");
                                    setNotes(override?.notes || "");
                                  }}
                                  data-testid={`button-edit-${user.id}`}
                                >
                                  <Settings className="h-4 w-4" />
                                </Button>
                                {hasOverride && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDeleteOverride(user.id)}
                                    data-testid={`button-delete-${user.id}`}
                                  >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Create Override Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent data-testid="dialog-create-override">
          <DialogHeader>
            <DialogTitle>Create User Plan Override</DialogTitle>
            <DialogDescription>
              Customize limits for an individual user. Overrides take precedence over plan defaults.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="select-user">Select User</Label>
              <select
                id="select-user"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                onChange={(e) => {
                  const userId = e.target.value;
                  if (userId) {
                    const existingOverride = getOverrideForUser(userId);
                    setEditingOverride(existingOverride || { userId } as any);
                    setVideoLimitOverride(existingOverride?.videoLimitOverride?.toString() || "");
                    setNotes(existingOverride?.notes || "");
                  }
                }}
                data-testid="select-user"
              >
                <option value="">Select a user...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.firstName} {user.lastName} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-video-limit">Video Limit (per month)</Label>
              <Input
                id="create-video-limit"
                type="number"
                placeholder="Leave empty for plan default"
                value={videoLimitOverride}
                onChange={(e) => setVideoLimitOverride(e.target.value)}
                data-testid="input-create-video-limit"
              />
              <p className="text-sm text-muted-foreground">
                Use -1 for unlimited. Leave empty to use plan default.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-notes">Admin Notes</Label>
              <Textarea
                id="create-notes"
                placeholder="Reason for override (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                data-testid="input-create-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowDialog(false);
                setEditingOverride(null);
                setVideoLimitOverride("");
                setNotes("");
              }} 
              data-testid="button-cancel-create"
            >
              Cancel
            </Button>
            <Button
              onClick={() => editingOverride && handleSaveOverride(editingOverride.userId)}
              disabled={createOverrideMutation.isPending || !editingOverride}
              data-testid="button-save-override"
            >
              {createOverrideMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Override Dialog */}
      <Dialog open={editingOverride !== null} onOpenChange={(open) => !open && setEditingOverride(null)}>
        <DialogContent data-testid="dialog-edit-override">
          <DialogHeader>
            <DialogTitle>Edit User Plan Override</DialogTitle>
            <DialogDescription>
              Customize limits for this user. Leave empty to use plan defaults.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="video-limit">Video Limit (per month)</Label>
              <Input
                id="video-limit"
                type="number"
                placeholder="Leave empty for plan default"
                value={videoLimitOverride}
                onChange={(e) => setVideoLimitOverride(e.target.value)}
                data-testid="input-video-limit"
              />
              <p className="text-sm text-muted-foreground">
                Use -1 for unlimited. Leave empty to use plan default.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Admin Notes</Label>
              <Textarea
                id="notes"
                placeholder="Reason for override (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                data-testid="input-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingOverride(null)} data-testid="button-cancel-edit">
              Cancel
            </Button>
            <Button
              onClick={() => editingOverride && handleSaveOverride(editingOverride.userId)}
              disabled={createOverrideMutation.isPending}
              data-testid="button-save-override"
            >
              {createOverrideMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Override Dialog */}
      <Dialog open={showBulkDialog} onOpenChange={setShowBulkDialog}>
        <DialogContent data-testid="dialog-bulk-override">
          <DialogHeader>
            <DialogTitle>Bulk Assign Plan Overrides</DialogTitle>
            <DialogDescription>
              Apply custom limits to {selectedUsers.length} selected user(s)
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="bulk-video-limit">Video Limit (per month)</Label>
              <Input
                id="bulk-video-limit"
                type="number"
                placeholder="Leave empty for plan default"
                value={videoLimitOverride}
                onChange={(e) => setVideoLimitOverride(e.target.value)}
                data-testid="input-bulk-video-limit"
              />
              <p className="text-sm text-muted-foreground">
                Use -1 for unlimited. Leave empty to use plan default.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bulk-notes">Admin Notes</Label>
              <Textarea
                id="bulk-notes"
                placeholder="Reason for override (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                data-testid="input-bulk-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBulkDialog(false)} data-testid="button-cancel-bulk">
              Cancel
            </Button>
            <Button
              onClick={handleBulkSave}
              disabled={bulkOverrideMutation.isPending}
              data-testid="button-save-bulk"
            >
              {bulkOverrideMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply to {selectedUsers.length} User(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent data-testid="dialog-delete-override">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Override?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the custom override for this user. They will revert to their subscription plan's default limits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteOverrideMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteOverrideMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Remove Override
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
