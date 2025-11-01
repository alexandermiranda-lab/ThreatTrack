import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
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
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  User,
  Mail,
  Shield,
  Bell,
  Lock,
  Eye,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  Settings,
  LayoutGrid,
  List,
  Tag,
  Plus,
  Edit,
  Trash2,
  Globe,
} from "lucide-react";
import { format } from "date-fns";
import type { UserPreferences, StatusTag } from "@shared/schema";

// Password change schema
const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(1, "Please confirm your password"),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// 2FA enable schema
const twoFactorEnableSchema = z.object({
  token: z.string().min(6, "Token must be 6 digits").max(6, "Token must be 6 digits"),
});

// 2FA disable schema
const twoFactorDisableSchema = z.object({
  password: z.string().optional(),
  token: z.string().optional(),
}).refine((data) => data.password || data.token, {
  message: "Either password or token is required",
  path: ["password"],
});

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [twoFactorSetupOpen, setTwoFactorSetupOpen] = useState(false);
  const [twoFactorDisableOpen, setTwoFactorDisableOpen] = useState(false);
  const [setupData, setSetupData] = useState<{
    qrCode: string;
    secret: string;
    backupCodes: string[];
  } | null>(null);
  const [setupStep, setSetupStep] = useState<"qr" | "verify" | "backup">("qr");
  
  // Status Tags state
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<StatusTag | null>(null);
  const [tagName, setTagName] = useState("");
  const [tagColor, setTagColor] = useState("#3b82f6");
  const [tagDescription, setTagDescription] = useState("");
  const [deleteTagId, setDeleteTagId] = useState<string | null>(null);

  // Fetch 2FA status
  const { data: twoFactorStatus } = useQuery<{ enabled: boolean }>({
    queryKey: ["/api/user/2fa/status"],
    enabled: !!user,
  });

  // Fetch user preferences
  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
    enabled: !!user,
  });

  // Fetch status tags
  const { data: statusTags } = useQuery<StatusTag[]>({
    queryKey: ["/api/status-tags"],
    enabled: !!user,
  });

  // Password change form
  const passwordForm = useForm<z.infer<typeof passwordChangeSchema>>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // 2FA enable form
  const twoFactorForm = useForm<z.infer<typeof twoFactorEnableSchema>>({
    resolver: zodResolver(twoFactorEnableSchema),
    defaultValues: {
      token: "",
    },
  });

  // 2FA disable form
  const disableForm = useForm<z.infer<typeof twoFactorDisableSchema>>({
    resolver: zodResolver(twoFactorDisableSchema),
    defaultValues: {
      password: "",
      token: "",
    },
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data: z.infer<typeof passwordChangeSchema>) => {
      return apiRequest("/api/user/change-password", "POST", {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
    },
    onSuccess: () => {
      toast({
        title: "Password changed",
        description: "Your password has been updated successfully.",
      });
      setPasswordDialogOpen(false);
      passwordForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      });
    },
  });

  // Setup 2FA mutation
  const setup2FAMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("/api/user/2fa/setup", "POST");
      return res.json();
    },
    onSuccess: (data: any) => {
      setSetupData(data);
      setSetupStep("qr");
      setTwoFactorSetupOpen(true);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to setup 2FA",
        variant: "destructive",
      });
    },
  });

  // Enable 2FA mutation
  const enable2FAMutation = useMutation({
    mutationFn: async (data: z.infer<typeof twoFactorEnableSchema>) => {
      return apiRequest("/api/user/2fa/enable", "POST", { token: data.token });
    },
    onSuccess: () => {
      toast({
        title: "2FA enabled",
        description: "Two-factor authentication has been enabled successfully.",
      });
      setSetupStep("backup");
      queryClient.invalidateQueries({ queryKey: ["/api/user/2fa/status"] });
      twoFactorForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to enable 2FA. Please check your token.",
        variant: "destructive",
      });
    },
  });

  // Disable 2FA mutation
  const disable2FAMutation = useMutation({
    mutationFn: async (data: z.infer<typeof twoFactorDisableSchema>) => {
      return apiRequest("/api/user/2fa/disable", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "2FA disabled",
        description: "Two-factor authentication has been disabled.",
      });
      setTwoFactorDisableOpen(false);
      queryClient.invalidateQueries({ queryKey: ["/api/user/2fa/status"] });
      disableForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to disable 2FA",
        variant: "destructive",
      });
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (data: Partial<UserPreferences>) => {
      return apiRequest("/api/user/preferences", "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/preferences"] });
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      toast({
        title: "Preferences updated",
        description: "Your display preferences have been saved.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update preferences",
        variant: "destructive",
      });
    },
  });

  // Save status tag mutation (create or update)
  const saveTagMutation = useMutation({
    mutationFn: async () => {
      if (!tagName.trim()) throw new Error("Tag name is required");
      
      if (editingTag) {
        // Update existing tag
        const response = await apiRequest(`/api/status-tags/${editingTag.id}`, "PATCH", {
          name: tagName.trim(),
          color: tagColor,
          description: tagDescription.trim() || undefined,
        });
        return response.json();
      } else {
        // Create new tag
        const response = await apiRequest("/api/status-tags", "POST", {
          name: tagName.trim(),
          color: tagColor,
          description: tagDescription.trim() || undefined,
          sortOrder: 0,
        });
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/status-tags"] });
      toast({
        title: editingTag ? "Tag updated" : "Tag created",
        description: editingTag 
          ? "Status tag has been updated successfully."
          : "Status tag has been created successfully.",
      });
      setTagDialogOpen(false);
      setEditingTag(null);
      setTagName("");
      setTagColor("#3b82f6");
      setTagDescription("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save status tag",
        variant: "destructive",
      });
    },
  });

  // Delete status tag mutation
  const deleteTagMutation = useMutation({
    mutationFn: async (tagId: string) => {
      return apiRequest(`/api/status-tags/${tagId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/status-tags"] });
      toast({
        title: "Tag deleted",
        description: "Status tag has been deleted successfully.",
      });
      setDeleteTagId(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete status tag",
        variant: "destructive",
      });
    },
  });

  const handlePasswordChange = passwordForm.handleSubmit((data) => {
    changePasswordMutation.mutate(data);
  });

  const handle2FAEnable = twoFactorForm.handleSubmit((data) => {
    enable2FAMutation.mutate(data);
  });

  const handle2FADisable = disableForm.handleSubmit((data) => {
    disable2FAMutation.mutate(data);
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Copied to clipboard",
    });
  };

  const downloadBackupCodes = () => {
    if (!setupData) return;
    
    const content = `Threat Analysis - 2FA Backup Codes\nGenerated: ${new Date().toLocaleString()}\n\n${setupData.backupCodes.join("\n")}\n\nKeep these codes safe. Each code can only be used once.`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `threat-analysis-backup-codes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateTag = () => {
    setEditingTag(null);
    setTagName("");
    setTagColor("#3b82f6");
    setTagDescription("");
    setTagDialogOpen(true);
  };

  const handleEditTag = (tag: StatusTag) => {
    setEditingTag(tag);
    setTagName(tag.name);
    setTagColor(tag.color);
    setTagDescription(tag.description || "");
    setTagDialogOpen(true);
  };

  const handleDeleteTag = (tagId: string) => {
    setDeleteTagId(tagId);
  };

  if (!user) {
    return null;
  }

  const roleColors = {
    "super_admin": "destructive",
    "administrator": "default",
    "threat_analyst": "secondary",
    "user": "outline",
  } as const;

  const roleNames = {
    "super_admin": "Super Admin",
    "administrator": "Administrator",
    "threat_analyst": "Threat Analyst",
    "user": "User",
  } as const;

  const hasPassword = !!user?.hasPassword;
  const is2FAEnabled = twoFactorStatus?.enabled || false;

  // Debug logging
  console.log('[Settings Debug]', {
    hasPassword,
    userHasPasswordField: user?.hasPassword,
    userId: user?.id,
    email: user?.email
  });

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="max-w-[1920px] mx-auto">
        <h1 className="text-3xl font-bold" data-testid="text-page-title">
          Account Settings
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage your profile and account preferences
        </p>
      </div>

      <div className="max-w-[1920px] mx-auto space-y-6">
      {/* Profile Information */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>
            Your personal details and account information
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center ring-2 ring-primary/20">
              <User className="w-10 h-10 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                {user.firstName || user.email?.split("@")[0] || "User"}
              </h3>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              {user.role && (
                <Badge
                  variant={roleColors[user.role as keyof typeof roleColors] || "outline"}
                  className="mt-2"
                  data-testid="badge-role"
                >
                  {roleNames[user.role as keyof typeof roleNames] || user.role}
                </Badge>
              )}
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={user.firstName || ""}
                disabled
                data-testid="input-first-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={user.lastName || ""}
                disabled
                data-testid="input-last-name"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  value={user.email || ""}
                  disabled
                  className="pl-10"
                  data-testid="input-email"
                />
              </div>
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Member since:</span>
              <span className="font-medium">
                {format(new Date(user.createdAt), "MMMM d, yyyy")}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Security */}
      <Card>
        <CardHeader>
          <CardTitle>Security & Privacy</CardTitle>
          <CardDescription>
            Manage your security settings and authentication methods
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Lock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">Password</p>
                <p className="text-sm text-muted-foreground">
                  {hasPassword ? "Change your account password" : "OAuth authentication - no password set"}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasPassword}
              onClick={() => setPasswordDialogOpen(true)}
              data-testid="button-change-password"
            >
              Change Password
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                is2FAEnabled ? "bg-green-600/10" : "bg-primary/10"
              }`}>
                <Shield className={`w-5 h-5 ${is2FAEnabled ? "text-green-600" : "text-primary"}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium">Two-Factor Authentication</p>
                  {is2FAEnabled && (
                    <Badge variant="default" className="bg-green-600">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Enabled
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  {is2FAEnabled 
                    ? "Your account is protected with 2FA" 
                    : "Add an extra layer of security to your account"}
                </p>
              </div>
            </div>
            {is2FAEnabled ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setTwoFactorDisableOpen(true)}
                data-testid="button-disable-2fa"
              >
                Disable
              </Button>
            ) : (
              <Button
                variant="default"
                size="sm"
                onClick={() => setup2FAMutation.mutate()}
                disabled={setup2FAMutation.isPending}
                data-testid="button-enable-2fa"
              >
                {setup2FAMutation.isPending ? "Setting up..." : "Enable"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Analysis Display Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Analysis Display Preferences</CardTitle>
          <CardDescription>
            Customize how your analyses are organized and displayed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Group By */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Settings className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">Group Analyses By</p>
                <p className="text-sm text-muted-foreground">
                  Organize your analyses by date, month, year, status, or none
                </p>
              </div>
            </div>
            <div className="w-48">
              <Select
                value={preferences?.analysisGroupBy || 'none'}
                onValueChange={(value) => updatePreferencesMutation.mutate({ analysisGroupBy: value })}
                data-testid="select-group-by"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="date">By Date</SelectItem>
                  <SelectItem value="month">By Month</SelectItem>
                  <SelectItem value="year">By Year</SelectItem>
                  <SelectItem value="status">By Status</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Sort By */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">Sort Order</p>
                <p className="text-sm text-muted-foreground">
                  Choose how to sort your analyses
                </p>
              </div>
            </div>
            <div className="w-48">
              <Select
                value={preferences?.analysisSortBy || 'date_desc'}
                onValueChange={(value) => updatePreferencesMutation.mutate({ analysisSortBy: value })}
                data-testid="select-sort-by"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date_desc">Newest First</SelectItem>
                  <SelectItem value="date_asc">Oldest First</SelectItem>
                  <SelectItem value="name_asc">Name (A-Z)</SelectItem>
                  <SelectItem value="name_desc">Name (Z-A)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* View Mode */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <LayoutGrid className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">View Mode</p>
                <p className="text-sm text-muted-foreground">
                  Display analyses in grid or list view
                </p>
              </div>
            </div>
            <div className="w-48">
              <Select
                value={preferences?.analysisViewMode || 'grid'}
                onValueChange={(value) => updatePreferencesMutation.mutate({ analysisViewMode: value })}
                data-testid="select-view-mode"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="grid">
                    <div className="flex items-center gap-2">
                      <LayoutGrid className="w-4 h-4" />
                      Grid
                    </div>
                  </SelectItem>
                  <SelectItem value="list">
                    <div className="flex items-center gap-2">
                      <List className="w-4 h-4" />
                      List
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Timezone */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Globe className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium">Timezone</p>
                <p className="text-sm text-muted-foreground">
                  Display upload and analysis times in your local timezone
                </p>
              </div>
            </div>
            <div className="w-48">
              <Select
                value={preferences?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone}
                onValueChange={(value) => updatePreferencesMutation.mutate({ timezone: value })}
                data-testid="select-timezone"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="America/New_York">Eastern (ET)</SelectItem>
                  <SelectItem value="America/Chicago">Central (CT)</SelectItem>
                  <SelectItem value="America/Denver">Mountain (MT)</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific (PT)</SelectItem>
                  <SelectItem value="America/Anchorage">Alaska (AKT)</SelectItem>
                  <SelectItem value="Pacific/Honolulu">Hawaii (HST)</SelectItem>
                  <SelectItem value="Europe/London">London (GMT)</SelectItem>
                  <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                  <SelectItem value="Europe/Berlin">Berlin (CET)</SelectItem>
                  <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                  <SelectItem value="Asia/Shanghai">Shanghai (CST)</SelectItem>
                  <SelectItem value="Asia/Dubai">Dubai (GST)</SelectItem>
                  <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                  <SelectItem value="UTC">UTC</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Tags Management */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Workflow Status Tags</CardTitle>
              <CardDescription>
                Create and manage custom tags for vehicle workflow tracking
              </CardDescription>
            </div>
            <Button
              onClick={handleCreateTag}
              size="sm"
              data-testid="button-create-tag"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Tag
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!statusTags || statusTags.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Tag className="w-8 h-8 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">No status tags yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Create custom tags like "Investigating", "Cleared", or "Authorized"
                </p>
              </div>
              <Button onClick={handleCreateTag} size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Tag
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {statusTags.map(tag => (
                <div
                  key={tag.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                  data-testid={`tag-item-${tag.id}`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div
                      className="w-8 h-8 rounded-full shrink-0"
                      style={{ backgroundColor: tag.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{tag.name}</p>
                      {tag.description && (
                        <p className="text-sm text-muted-foreground truncate">{tag.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleEditTag(tag)}
                      data-testid={`button-edit-tag-${tag.id}`}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTag(tag.id)}
                      data-testid={`button-delete-tag-${tag.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Alert>
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>
              AI threat levels (Critical/High/Medium/Low) are automatically assigned based on detection patterns. 
              Use status tags to track your investigation workflow.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Admin Badge */}
      {user.isAdmin && (
        <Card className="border-primary/50 bg-primary/5">
          <CardContent className="py-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">Administrator Account</h3>
                <p className="text-sm text-muted-foreground">
                  You have elevated privileges. Access the admin panel for system management.
                </p>
              </div>
              <Button variant="default" asChild data-testid="button-admin">
                <a href="/admin">Admin Panel</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Password Change Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent data-testid="dialog-change-password">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>
              Enter your current password and choose a new one.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input
                id="currentPassword"
                type="password"
                {...passwordForm.register("currentPassword")}
                data-testid="input-current-password"
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="text-sm text-destructive">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input
                id="newPassword"
                type="password"
                {...passwordForm.register("newPassword")}
                data-testid="input-new-password"
              />
              {passwordForm.formState.errors.newPassword && (
                <p className="text-sm text-destructive">
                  {passwordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                {...passwordForm.register("confirmPassword")}
                data-testid="input-confirm-password"
              />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="text-sm text-destructive">
                  {passwordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPasswordDialogOpen(false)}
                data-testid="button-cancel-password"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={changePasswordMutation.isPending}
                data-testid="button-submit-password"
              >
                {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 2FA Setup Dialog */}
      <Dialog open={twoFactorSetupOpen} onOpenChange={setTwoFactorSetupOpen}>
        <DialogContent className="max-w-md" data-testid="dialog-2fa-setup">
          <DialogHeader>
            <DialogTitle>
              {setupStep === "qr" && "Scan QR Code"}
              {setupStep === "verify" && "Verify Setup"}
              {setupStep === "backup" && "Save Backup Codes"}
            </DialogTitle>
            <DialogDescription>
              {setupStep === "qr" && "Scan this QR code with your authenticator app"}
              {setupStep === "verify" && "Enter the 6-digit code from your authenticator app"}
              {setupStep === "backup" && "Save these codes - they can be used if you lose access to your authenticator"}
            </DialogDescription>
          </DialogHeader>

          {setupStep === "qr" && setupData && (
            <div className="space-y-4">
              <div className="flex justify-center p-4 bg-white rounded-lg">
                <img src={setupData.qrCode} alt="QR Code" className="w-48 h-48" />
              </div>
              <div className="space-y-2">
                <Label>Manual Entry Key</Label>
                <div className="flex gap-2">
                  <Input value={setupData.secret} readOnly className="font-mono" />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(setupData.secret)}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => setSetupStep("verify")} data-testid="button-next-verify">
                  Next: Verify
                </Button>
              </DialogFooter>
            </div>
          )}

          {setupStep === "verify" && (
            <form onSubmit={handle2FAEnable} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="token">6-Digit Code</Label>
                <Input
                  id="token"
                  {...twoFactorForm.register("token")}
                  placeholder="000000"
                  maxLength={6}
                  className="text-center text-2xl tracking-widest font-mono"
                  data-testid="input-2fa-token"
                />
                {twoFactorForm.formState.errors.token && (
                  <p className="text-sm text-destructive">
                    {twoFactorForm.formState.errors.token.message}
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSetupStep("qr")}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={enable2FAMutation.isPending}
                  data-testid="button-verify-2fa"
                >
                  {enable2FAMutation.isPending ? "Verifying..." : "Verify & Enable"}
                </Button>
              </DialogFooter>
            </form>
          )}

          {setupStep === "backup" && setupData && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="w-4 h-4" />
                <AlertTitle>Important</AlertTitle>
                <AlertDescription>
                  Save these backup codes in a safe place. Each code can only be used once.
                </AlertDescription>
              </Alert>
              <div className="grid grid-cols-2 gap-2 p-4 bg-muted/50 rounded-lg font-mono text-sm">
                {setupData.backupCodes.map((code, i) => (
                  <div key={i} className="p-2 bg-background rounded border">
                    {code}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={downloadBackupCodes}
                  data-testid="button-download-codes"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => copyToClipboard(setupData.backupCodes.join("\n"))}
                  data-testid="button-copy-codes"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copy All
                </Button>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => {
                    setTwoFactorSetupOpen(false);
                    setSetupStep("qr");
                    setSetupData(null);
                  }}
                  data-testid="button-finish-2fa"
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 2FA Disable Dialog */}
      <Dialog open={twoFactorDisableOpen} onOpenChange={setTwoFactorDisableOpen}>
        <DialogContent data-testid="dialog-disable-2fa">
          <DialogHeader>
            <DialogTitle>Disable Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              To disable 2FA, verify your identity with {hasPassword ? "your password or " : ""}a 2FA code.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handle2FADisable} className="space-y-4">
            {hasPassword && (
              <div className="space-y-2">
                <Label htmlFor="disablePassword">Password (Optional)</Label>
                <Input
                  id="disablePassword"
                  type="password"
                  {...disableForm.register("password")}
                  data-testid="input-disable-password"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="disableToken">2FA Code {hasPassword && "(Optional)"}</Label>
              <Input
                id="disableToken"
                {...disableForm.register("token")}
                placeholder="000000"
                maxLength={6}
                className="text-center text-2xl tracking-widest font-mono"
                data-testid="input-disable-token"
              />
            </div>
            {disableForm.formState.errors.password && (
              <p className="text-sm text-destructive">
                {disableForm.formState.errors.password.message}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setTwoFactorDisableOpen(false)}
                data-testid="button-cancel-disable"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={disable2FAMutation.isPending}
                data-testid="button-confirm-disable"
              >
                {disable2FAMutation.isPending ? "Disabling..." : "Disable 2FA"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tag Create/Edit Dialog */}
      <Dialog open={tagDialogOpen} onOpenChange={setTagDialogOpen}>
        <DialogContent data-testid="dialog-tag">
          <DialogHeader>
            <DialogTitle>{editingTag ? "Edit Status Tag" : "Create Status Tag"}</DialogTitle>
            <DialogDescription>
              {editingTag 
                ? "Update the tag name, color, and description" 
                : "Create a custom tag for tracking vehicle workflow status"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="tag-name">Tag Name</Label>
              <Input
                id="tag-name"
                placeholder="e.g., Investigating"
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                data-testid="input-tag-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tag-color">Color</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="tag-color"
                  type="color"
                  value={tagColor}
                  onChange={(e) => setTagColor(e.target.value)}
                  className="w-20 h-10"
                  data-testid="input-tag-color"
                />
                <Input
                  value={tagColor}
                  onChange={(e) => setTagColor(e.target.value)}
                  placeholder="#3b82f6"
                  className="flex-1 font-mono"
                  data-testid="input-tag-color-hex"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tag-description">Description (Optional)</Label>
              <Input
                id="tag-description"
                placeholder="Brief description..."
                value={tagDescription}
                onChange={(e) => setTagDescription(e.target.value)}
                data-testid="input-tag-description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTagDialogOpen(false)}
              data-testid="button-cancel-tag"
            >
              Cancel
            </Button>
            <Button
              onClick={() => saveTagMutation.mutate()}
              disabled={!tagName.trim() || saveTagMutation.isPending}
              data-testid="button-save-tag"
            >
              {saveTagMutation.isPending ? "Saving..." : editingTag ? "Update Tag" : "Create Tag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Tag Confirmation Dialog */}
      <Dialog open={!!deleteTagId} onOpenChange={() => setDeleteTagId(null)}>
        <DialogContent data-testid="dialog-delete-tag">
          <DialogHeader>
            <DialogTitle>Delete Status Tag</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this tag? Vehicles with this tag will not lose their labels, 
              but the tag will no longer be available for new assignments.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTagId(null)}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTagId && deleteTagMutation.mutate(deleteTagId)}
              disabled={deleteTagMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteTagMutation.isPending ? "Deleting..." : "Delete Tag"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
