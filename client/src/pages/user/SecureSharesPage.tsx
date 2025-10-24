import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { useToast } from "@/hooks/use-toast";
import { Share2, Copy, Eye, Lock, Clock, CheckCircle2, XCircle, Download } from "lucide-react";
import type { AnalysisWithVehicles } from "@shared/schema";
import { format } from "date-fns";

interface SecureShare {
  id: string;
  fileName: string;
  fileType: string;
  recipientEmail: string | null;
  accessCount: number;
  maxAccess: number;
  expiresAt: string;
  lastAccessedAt: string | null;
  isActive: boolean;
  createdAt: string;
}

interface CreateShareResponse {
  shareId: string;
  otp: string;
  expiresAt: string;
  shareUrl: string;
}

export default function SecureSharesPage() {
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [expirationDays, setExpirationDays] = useState("1"); // 24 hours default
  const [shareResult, setShareResult] = useState<CreateShareResponse | null>(null);

  // Fetch user's analyses
  const { data: analyses } = useQuery<AnalysisWithVehicles[]>({
    queryKey: ["/api/video-analyses"],
  });

  // Fetch existing shares
  const { data: shares } = useQuery<SecureShare[]>({
    queryKey: ["/api/user/file-shares"],
  });

  // Create share mutation
  const createShareMutation = useMutation({
    mutationFn: async (data: {
      analysisId: string;
      fileUrl: string;
      fileName: string;
      recipientEmail?: string;
      expirationDays: number;
    }) => {
      return apiRequest("/api/user/file-shares", "POST", {
        analysisId: data.analysisId,
        fileUrl: `/api/video-analyses/${data.analysisId}/report`,
        fileName: data.fileName,
        fileType: "report",
        recipientEmail: data.recipientEmail,
        expirationDays: data.expirationDays,
      });
    },
    onSuccess: (data: CreateShareResponse) => {
      setShareResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/user/file-shares"] });
      toast({
        title: "Share created successfully",
        description: "Copy the OTP and share it with the recipient.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create share",
        variant: "destructive",
      });
    },
  });

  // Deactivate share mutation
  const deactivateShareMutation = useMutation({
    mutationFn: async (shareId: string) => {
      return apiRequest(`/api/user/file-shares/${shareId}/deactivate`, "POST");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/file-shares"] });
      toast({
        title: "Share deactivated",
        description: "This share link is no longer accessible.",
      });
    },
  });

  const completedAnalyses = analyses?.filter(a => a.status === "completed") || [];

  const handleCreateShare = () => {
    if (!selectedAnalysisId) {
      toast({
        title: "Error",
        description: "Please select an analysis to share",
        variant: "destructive",
      });
      return;
    }

    const analysis = completedAnalyses.find(a => a.id === selectedAnalysisId);
    if (!analysis) return;

    createShareMutation.mutate({
      analysisId: selectedAnalysisId,
      fileUrl: `/api/video-analyses/${selectedAnalysisId}/report`,
      fileName: `${analysis.filename}-report.pdf`,
      recipientEmail: recipientEmail || undefined,
      expirationDays: parseInt(expirationDays),
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: `${label} copied to clipboard`,
    });
  };

  const closeCreateDialog = () => {
    setCreateDialogOpen(false);
    setShareResult(null);
    setSelectedAnalysisId("");
    setRecipientEmail("");
    setExpirationDays("1"); // Reset to 24 hours default
  };

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1920px] mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold" data-testid="text-page-title">
              Secure Report Sharing
            </h1>
            <p className="text-muted-foreground mt-2">
              Share analysis reports securely with one-time passwords. Links expire after 24 hours by default.
            </p>
          </div>
          <Button
            onClick={() => setCreateDialogOpen(true)}
            className="gap-2"
            data-testid="button-create-share"
          >
            <Share2 className="w-4 h-4" />
            Create New Share
          </Button>
        </div>

        {/* Existing Shares */}
        <Card>
          <CardHeader>
            <CardTitle>Your Shared Reports</CardTitle>
            <CardDescription>
              Manage and track reports you've shared with others
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!shares || shares.length === 0 ? (
              <div className="text-center py-12">
                <Share2 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  No shared reports yet. Click "Create New Share" to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {shares.map((share) => (
                  <Card key={share.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-foreground">
                            {share.fileName}
                          </h3>
                          {share.isActive ? (
                            <Badge variant="default" className="gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="gap-1">
                              <XCircle className="w-3 h-3" />
                              Inactive
                            </Badge>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                          {share.recipientEmail && (
                            <div>
                              <p className="text-muted-foreground">Recipient</p>
                              <p className="font-medium">{share.recipientEmail}</p>
                            </div>
                          )}
                          <div>
                            <p className="text-muted-foreground">Accessed</p>
                            <p className="font-medium">
                              {share.accessCount} / {share.maxAccess} times
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Expires</p>
                            <p className="font-medium">
                              {format(new Date(share.expiresAt), "MMM d, yyyy")}
                            </p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Created</p>
                            <p className="font-medium">
                              {format(new Date(share.createdAt), "MMM d, yyyy")}
                            </p>
                          </div>
                        </div>

                        {share.lastAccessedAt && (
                          <p className="text-xs text-muted-foreground">
                            Last accessed: {format(new Date(share.lastAccessedAt), "MMM d, yyyy 'at' h:mm a")}
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {share.isActive && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => deactivateShareMutation.mutate(share.id)}
                            disabled={deactivateShareMutation.isPending}
                            data-testid={`button-deactivate-${share.id}`}
                          >
                            <Lock className="w-4 h-4 mr-2" />
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Share Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          {!shareResult ? (
            <>
              <DialogHeader>
                <DialogTitle>Create Secure Share</DialogTitle>
                <DialogDescription>
                  Share an analysis report with secure one-time password protection
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="analysis">Select Analysis Report</Label>
                  <Select value={selectedAnalysisId} onValueChange={setSelectedAnalysisId}>
                    <SelectTrigger id="analysis" data-testid="select-analysis">
                      <SelectValue placeholder="Choose an analysis..." />
                    </SelectTrigger>
                    <SelectContent>
                      {completedAnalyses.length === 0 ? (
                        <div className="p-4 text-sm text-muted-foreground text-center">
                          No completed analyses available
                        </div>
                      ) : (
                        completedAnalyses.map((analysis) => (
                          <SelectItem key={analysis.id} value={analysis.id}>
                            {analysis.filename} - {format(new Date(analysis.uploadedAt), "MMM d, yyyy")}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="recipient">Recipient Email (Optional)</Label>
                  <Input
                    id="recipient"
                    type="email"
                    placeholder="recipient@example.com"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    data-testid="input-recipient-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    For your records only - does not send an email
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiration">Link Expiration</Label>
                  <Select value={expirationDays} onValueChange={setExpirationDays}>
                    <SelectTrigger id="expiration" data-testid="select-expiration">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">24 hours (default)</SelectItem>
                      <SelectItem value="3">3 days</SelectItem>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="14">14 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={closeCreateDialog}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateShare}
                  disabled={createShareMutation.isPending || !selectedAnalysisId}
                  data-testid="button-generate-share"
                >
                  {createShareMutation.isPending ? "Creating..." : "Generate Share Link"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="w-5 h-5" />
                  Share Created Successfully
                </DialogTitle>
                <DialogDescription>
                  Copy these details and share them securely with the recipient
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <p className="text-sm font-medium text-amber-900 dark:text-amber-100 mb-2">
                    ⚠️ Important Security Notice
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-200">
                    The one-time password will only be shown once. Make sure to copy it before closing this dialog.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Share Link</Label>
                  <div className="flex gap-2">
                    <Input
                      value={shareResult.shareUrl}
                      readOnly
                      className="font-mono text-sm"
                      data-testid="input-share-url"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(shareResult.shareUrl, "Share link")}
                      data-testid="button-copy-url"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>One-Time Password</Label>
                  <div className="flex gap-2">
                    <Input
                      value={shareResult.otp}
                      readOnly
                      className="font-mono text-2xl tracking-wider text-center"
                      data-testid="input-otp"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(shareResult.otp, "OTP")}
                      data-testid="button-copy-otp"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Expires</Label>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    {format(new Date(shareResult.expiresAt), "MMMM d, yyyy 'at' h:mm a")}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  onClick={closeCreateDialog}
                  data-testid="button-close"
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
