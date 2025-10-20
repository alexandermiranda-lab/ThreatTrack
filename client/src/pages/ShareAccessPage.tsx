import { useState } from "react";
import { useParams } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, Lock, Download, AlertCircle, CheckCircle2, Eye } from "lucide-react";
import { format } from "date-fns";

interface ShareAccessResponse {
  fileName: string;
  fileType: string;
  fileUrl: string;
  expiresAt: string;
  accessCount: number;
  maxAccess: number;
}

export default function ShareAccessPage() {
  const { shareId } = useParams<{ shareId: string }>();
  const { toast } = useToast();
  const [otp, setOtp] = useState("");
  const [shareData, setShareData] = useState<ShareAccessResponse | null>(null);

  const accessShareMutation = useMutation({
    mutationFn: async (password: string) => {
      return apiRequest(`/api/share/${shareId}/access`, "POST", { otp: password });
    },
    onSuccess: (data: ShareAccessResponse) => {
      setShareData(data);
      toast({
        title: "Access granted",
        description: "You can now download the shared report.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Access denied",
        description: error.message || "Invalid or expired one-time password",
        variant: "destructive",
      });
    },
  });

  const handleAccess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast({
        title: "Error",
        description: "Please enter the one-time password",
        variant: "destructive",
      });
      return;
    }
    accessShareMutation.mutate(otp);
  };

  const handleDownload = () => {
    if (!shareData) return;
    
    // Open the file URL in a new window to trigger download
    window.open(shareData.fileUrl, '_blank');
    
    toast({
      title: "Downloading",
      description: "Your report download has started.",
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Branding Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center mx-auto ring-2 ring-primary/20">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Secure Report Access</h1>
          <p className="text-sm text-muted-foreground">
            Vehicle Threat Analysis Platform
          </p>
        </div>

        {!shareData ? (
          /* OTP Entry Form */
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Enter Access Code
              </CardTitle>
              <CardDescription>
                Enter the one-time password provided by the report owner
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAccess} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">One-Time Password</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="XXXX-XXXX-XXXX"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.toUpperCase())}
                    className="text-center text-2xl tracking-widest font-mono"
                    maxLength={14}
                    autoComplete="off"
                    autoFocus
                    data-testid="input-otp"
                  />
                  <p className="text-xs text-muted-foreground">
                    The password is case-insensitive and may include dashes
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={accessShareMutation.isPending || !otp.trim()}
                  data-testid="button-access"
                >
                  {accessShareMutation.isPending ? "Verifying..." : "Access Report"}
                </Button>

                <div className="p-4 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <p className="font-medium">Security Notice</p>
                      <ul className="list-disc list-inside space-y-1 text-xs">
                        <li>This password can typically only be used once</li>
                        <li>The link may expire after a certain period</li>
                        <li>Do not share this password with others</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          /* Access Granted - Download Available */
          <Card className="border-green-200 dark:border-green-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <CheckCircle2 className="w-5 h-5" />
                Access Granted
              </CardTitle>
              <CardDescription>
                You can now download the shared report
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Eye className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{shareData.fileName}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {shareData.fileType} • PDF Document
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-lg bg-muted/30">
                    <p className="text-muted-foreground text-xs">Access Count</p>
                    <p className="font-semibold">
                      {shareData.accessCount} / {shareData.maxAccess}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/30">
                    <p className="text-muted-foreground text-xs">Expires</p>
                    <p className="font-semibold">
                      {format(new Date(shareData.expiresAt), "MMM d")}
                    </p>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleDownload}
                className="w-full gap-2"
                size="lg"
                data-testid="button-download"
              >
                <Download className="w-4 h-4" />
                Download Report
              </Button>

              {shareData.accessCount >= shareData.maxAccess && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800">
                  <p className="text-xs text-amber-900 dark:text-amber-100">
                    ⚠️ This was the final allowed access. The link will no longer work.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground">
          <p>Powered by Vehicle Threat Analysis Platform</p>
          <p className="mt-1">All reports are encrypted and secured</p>
        </div>
      </div>
    </div>
  );
}
