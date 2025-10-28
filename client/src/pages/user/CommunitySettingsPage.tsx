import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, CheckCircle2, Shield, Users, Eye, Lock } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { useCommunityAccess } from "@/hooks/useCommunityAccess";

type CommunityMembership = {
  id: string;
  userId: string;
  role: string;
  enrolledAt: Date;
  isActive: boolean;
};

type CommunityPreferences = {
  id: string;
  userId: string;
  shareAnalyses: boolean;
  shareValidations: boolean;
  shareInvestigations: boolean;
  allowPublicProfile: boolean;
  allowDataForTraining: boolean;
  notifyOnReferences: boolean;
  notifyOnValidations: boolean;
  updatedAt: Date;
};

type ConsentAudit = {
  id: string;
  userId: string;
  action: string;
  consentType: string;
  granted: boolean;
  revokedAt: Date | null;
  createdAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
};

export default function CommunitySettingsPage() {
  const { toast } = useToast();
  const [showEnrollDialog, setShowEnrollDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);

  // Check community membership access
  const { isLoading: accessLoading, canAccess } = useCommunityAccess();

  // Fetch membership
  const { data: membership, isLoading: membershipLoading } = useQuery<CommunityMembership>({
    queryKey: ["/api/community/membership"],
    enabled: canAccess,
  });

  // Fetch preferences
  const { data: preferences, isLoading: preferencesLoading } = useQuery<CommunityPreferences>({
    queryKey: ["/api/community/preferences"],
    enabled: canAccess && !!membership?.isActive,
  });

  // Fetch consent history
  const { data: consentHistory = [], isLoading: historyLoading } = useQuery<ConsentAudit[]>({
    queryKey: ["/api/community/consent-history"],
    enabled: canAccess && !!membership?.isActive,
  });

  // Enroll mutation
  const enrollMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/community/join", "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/membership"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/preferences"] });
      toast({
        title: "Community Enrollment Successful",
        description: "Welcome to the Community Intelligence Program!",
      });
      setShowEnrollDialog(false);
    },
    onError: () => {
      toast({
        title: "Enrollment Failed",
        description: "Unable to enroll in community. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Leave mutation
  const leaveMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/community/leave", "POST", {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/membership"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/preferences"] });
      toast({
        title: "Left Community",
        description: "You have successfully left the Community Intelligence Program.",
      });
      setShowLeaveDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Unable to leave community. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: async (updates: Partial<CommunityPreferences>) => {
      return await apiRequest("/api/community/preferences", "PATCH", updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/community/preferences"] });
      toast({
        title: "Preferences Updated",
        description: "Your community preferences have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Unable to update preferences. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleTogglePreference = (key: keyof CommunityPreferences, value: boolean) => {
    updatePreferencesMutation.mutate({ [key]: value });
  };

  const isLoading = accessLoading || membershipLoading || preferencesLoading || historyLoading;
  const isMember = membership?.isActive;

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "validator":
        return "default";
      case "contributor":
        return "secondary";
      case "observer":
        return "outline";
      default:
        return "outline";
    }
  };

  // Show loading state while checking access
  if (accessLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
          <p className="text-sm text-muted-foreground">Checking community access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container max-width-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Community Intelligence Settings</h1>
        <p className="text-muted-foreground">
          Manage your participation in the Community Intelligence Program
        </p>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-12 text-center text-muted-foreground" data-testid="text-loading">
            Loading...
          </CardContent>
        </Card>
      ) : !isMember ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Join the Community Intelligence Program
            </CardTitle>
            <CardDescription>
              Contribute to collective threat intelligence and benefit from community insights
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertTitle>What is the Community Intelligence Program?</AlertTitle>
              <AlertDescription>
                By joining, you can share your finalized threat analyses, validate threats detected by others,
                and access a growing database of community-verified intelligence. Your contributions help
                improve AI accuracy and protect everyone.
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <h4 className="font-medium" data-testid="text-benefits-heading">Benefits:</h4>
              <ul className="space-y-2 text-sm text-muted-foreground ml-4">
                <li className="flex items-start gap-2" data-testid="text-benefit-access">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                  <span>Access community-shared threat analyses and investigations</span>
                </li>
                <li className="flex items-start gap-2" data-testid="text-benefit-validate">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                  <span>Validate threat detections to improve AI accuracy</span>
                </li>
                <li className="flex items-start gap-2" data-testid="text-benefit-reference">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                  <span>Reference community analyses in your investigations</span>
                </li>
                <li className="flex items-start gap-2" data-testid="text-benefit-roles">
                  <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                  <span>Earn contributor and validator roles as you participate</span>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="font-medium" data-testid="text-privacy-heading">Privacy Controls:</h4>
              <ul className="space-y-2 text-sm text-muted-foreground ml-4">
                <li className="flex items-start gap-2" data-testid="text-privacy-control">
                  <Lock className="h-4 w-4 text-primary mt-0.5" />
                  <span>You control what data you share (analyses, validations, investigations)</span>
                </li>
                <li className="flex items-start gap-2" data-testid="text-privacy-optin">
                  <Lock className="h-4 w-4 text-primary mt-0.5" />
                  <span>Opt-in only - nothing is shared without your explicit consent</span>
                </li>
                <li className="flex items-start gap-2" data-testid="text-privacy-leave">
                  <Lock className="h-4 w-4 text-primary mt-0.5" />
                  <span>Leave the program anytime and revoke all consents</span>
                </li>
              </ul>
            </div>

            <Separator />

            <div className="flex justify-end">
              <Button
                onClick={() => setShowEnrollDialog(true)}
                data-testid="button-enroll-community"
              >
                <Users className="h-4 w-4 mr-2" />
                Join Community Program
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="preferences" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="preferences" data-testid="tab-preferences">
              Privacy & Sharing
            </TabsTrigger>
            <TabsTrigger value="membership" data-testid="tab-membership">
              Membership
            </TabsTrigger>
            <TabsTrigger value="consent" data-testid="tab-consent">
              Consent History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Sharing Preferences
                </CardTitle>
                <CardDescription>
                  Control what data you share with the community
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="share-analyses">Share Finalized Analyses</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow others to view and reference your finalized threat analyses
                    </p>
                  </div>
                  <Switch
                    id="share-analyses"
                    checked={preferences?.shareAnalyses ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("shareAnalyses", checked)}
                    data-testid="switch-share-analyses"
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="share-validations">Share Threat Validations</Label>
                    <p className="text-sm text-muted-foreground">
                      Contribute your threat confidence ratings to improve AI accuracy
                    </p>
                  </div>
                  <Switch
                    id="share-validations"
                    checked={preferences?.shareValidations ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("shareValidations", checked)}
                    data-testid="switch-share-validations"
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="share-investigations">Share Investigations</Label>
                    <p className="text-sm text-muted-foreground">
                      Share investigation findings and methodologies with the community
                    </p>
                  </div>
                  <Switch
                    id="share-investigations"
                    checked={preferences?.shareInvestigations ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("shareInvestigations", checked)}
                    data-testid="switch-share-investigations"
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="public-profile">Public Profile</Label>
                    <p className="text-sm text-muted-foreground">
                      Display your name and role on shared content
                    </p>
                  </div>
                  <Switch
                    id="public-profile"
                    checked={preferences?.allowPublicProfile ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("allowPublicProfile", checked)}
                    data-testid="switch-public-profile"
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="data-training">Allow Data for AI Training</Label>
                    <p className="text-sm text-muted-foreground">
                      Use your validations to improve threat detection AI models
                    </p>
                  </div>
                  <Switch
                    id="data-training"
                    checked={preferences?.allowDataForTraining ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("allowDataForTraining", checked)}
                    data-testid="switch-data-training"
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Choose when to receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notify-references">Analysis References</Label>
                    <p className="text-sm text-muted-foreground">
                      Notify when others reference your analyses
                    </p>
                  </div>
                  <Switch
                    id="notify-references"
                    checked={preferences?.notifyOnReferences ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("notifyOnReferences", checked)}
                    data-testid="switch-notify-references"
                  />
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notify-validations">Validation Activity</Label>
                    <p className="text-sm text-muted-foreground">
                      Notify when others validate your shared threats
                    </p>
                  </div>
                  <Switch
                    id="notify-validations"
                    checked={preferences?.notifyOnValidations ?? false}
                    onCheckedChange={(checked) => handleTogglePreference("notifyOnValidations", checked)}
                    data-testid="switch-notify-validations"
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="membership" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Community Membership
                </CardTitle>
                <CardDescription>
                  Your current status in the Community Intelligence Program
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label data-testid="label-current-role">Current Role</Label>
                    <div className="flex items-center gap-2">
                      <Badge variant={getRoleBadgeVariant(membership?.role || "")} data-testid="badge-role">
                        {membership?.role.charAt(0).toUpperCase() + membership?.role.slice(1)}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-1">
                  <Label data-testid="label-member-since">Member Since</Label>
                  <p className="text-sm text-muted-foreground" data-testid="text-member-since">
                    {membership?.enrolledAt ? new Date(membership.enrolledAt).toLocaleDateString() : "Unknown"}
                  </p>
                </div>

                <Separator />

                <div className="space-y-1">
                  <Label data-testid="label-status">Status</Label>
                  <div className="flex items-center gap-2">
                    <Badge variant={membership?.isActive ? "default" : "outline"} data-testid="badge-status">
                      {membership?.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>

                <Separator />

                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Leave Community Program</AlertTitle>
                  <AlertDescription>
                    Leaving will revoke all data sharing consents and remove your access to community features.
                    This action cannot be undone.
                  </AlertDescription>
                </Alert>

                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    onClick={() => setShowLeaveDialog(true)}
                    data-testid="button-leave-community"
                  >
                    Leave Community Program
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="consent" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Consent History</CardTitle>
                <CardDescription>
                  Complete audit trail of your data sharing consents
                </CardDescription>
              </CardHeader>
              <CardContent>
                {consentHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8" data-testid="text-no-consent-history">
                    No consent history available
                  </p>
                ) : (
                  <div className="space-y-4">
                    {consentHistory.map((audit) => (
                      <div key={audit.id} className="flex items-start justify-between p-4 border rounded-lg" data-testid={`consent-audit-${audit.id}`}>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant={audit.granted ? "default" : "destructive"} data-testid={`badge-consent-action-${audit.id}`}>
                              {audit.action}
                            </Badge>
                            <span className="text-sm font-medium" data-testid={`text-consent-type-${audit.id}`}>{audit.consentType}</span>
                          </div>
                          <p className="text-sm text-muted-foreground" data-testid={`text-consent-created-${audit.id}`}>
                            {new Date(audit.createdAt).toLocaleString()}
                          </p>
                          {audit.revokedAt && (
                            <p className="text-sm text-destructive" data-testid={`text-consent-revoked-${audit.id}`}>
                              Revoked: {new Date(audit.revokedAt).toLocaleString()}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs" data-testid={`badge-consent-status-${audit.id}`}>
                          {audit.granted ? "Granted" : "Revoked"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Enrollment Dialog */}
      <AlertDialog open={showEnrollDialog} onOpenChange={setShowEnrollDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Join Community Intelligence Program</AlertDialogTitle>
            <AlertDialogDescription>
              By enrolling, you consent to participate in the Community Intelligence Program.
              You can manage your data sharing preferences and leave at any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-enroll">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => enrollMutation.mutate()}
              disabled={enrollMutation.isPending}
              data-testid="button-confirm-enroll"
            >
              {enrollMutation.isPending ? "Enrolling..." : "I Agree, Join Program"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Leave Dialog */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave Community Program?</AlertDialogTitle>
            <AlertDialogDescription>
              This will revoke all data sharing consents and remove your access to community features.
              Your previously shared data will remain in the community, but no new data will be shared.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-leave">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => leaveMutation.mutate()}
              disabled={leaveMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-leave"
            >
              {leaveMutation.isPending ? "Leaving..." : "Yes, Leave Program"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
