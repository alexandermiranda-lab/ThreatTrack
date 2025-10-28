import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Search,
  Eye,
  EyeOff,
  Share2,
  ArrowLeft,
  FileVideo,
  GitBranch,
  Shield,
  Calendar,
  FileText,
  StickyNote,
  Sparkles
} from "lucide-react";

export default function InvestigationSharePage() {
  const [, params] = useRoute("/user/investigations/:id/share");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const id = params?.id;

  // Sharing options state
  const [shareOptions, setShareOptions] = useState({
    shareInvestigationDetails: true,
    shareAssociatedAnalyses: true,
    shareCorrelations: true,
    shareCustomThreats: true,
    shareTimeline: true,
    shareEvidence: false,
    shareFindings: false,
    shareNotes: false,
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  // Fetch investigation data
  const { data: investigation, isLoading } = useQuery<any>({
    queryKey: ["/api/investigations", id],
    enabled: !!id,
  });

  // Check if already shared
  const { data: existingShare } = useQuery<any>({
    queryKey: ["/api/community/investigation-share", id, "status"],
    queryFn: async () => {
      try {
        return await apiRequest(`/api/community/investigation-share/${id}/status`, "GET", {});
      } catch {
        return null;
      }
    },
    enabled: !!id,
  });

  // Share mutation
  const shareMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Investigation ID is required");
      
      return await apiRequest(`/api/community/investigation-share/${id}`, "POST", {
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        shareOptions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", id] });
      toast({
        title: "Shared to Community",
        description: "Your investigation is now visible to the community with your selected sharing preferences.",
      });
      setLocation(`/user/investigations/${id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to share to community",
        variant: "destructive",
      });
    },
  });

  // Update share mutation
  const updateShareMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Investigation ID is required");
      
      return await apiRequest(`/api/community/investigation-share/${id}`, "PUT", {
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        shareOptions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/investigations", id] });
      toast({
        title: "Community Share Updated",
        description: "Your sharing preferences have been updated successfully.",
      });
      setLocation(`/user/investigations/${id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update community share",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (existingShare) {
      updateShareMutation.mutate();
    } else {
      shareMutation.mutate();
    }
  };

  const sharingItems = [
    {
      key: "shareInvestigationDetails" as keyof typeof shareOptions,
      icon: Search,
      label: "Investigation Details",
      description: "Share investigation name, target information, and priority level",
      recommended: true,
    },
    {
      key: "shareAssociatedAnalyses" as keyof typeof shareOptions,
      icon: FileVideo,
      label: "Associated Analyses",
      description: "Share all video analyses linked to this investigation",
      recommended: true,
    },
    {
      key: "shareCorrelations" as keyof typeof shareOptions,
      icon: GitBranch,
      label: "Correlations",
      description: "Share cross-analysis correlation data and vehicle matches",
      recommended: true,
    },
    {
      key: "shareCustomThreats" as keyof typeof shareOptions,
      icon: Shield,
      label: "Custom Threats",
      description: "Share custom threat definitions created for this investigation",
      recommended: true,
    },
    {
      key: "shareTimeline" as keyof typeof shareOptions,
      icon: Calendar,
      label: "Timeline",
      description: "Share investigation timeline and chronological events",
      recommended: true,
    },
    {
      key: "shareEvidence" as keyof typeof shareOptions,
      icon: FileText,
      label: "Evidence",
      description: "Share investigation evidence including documents and images",
      recommended: false,
    },
    {
      key: "shareFindings" as keyof typeof shareOptions,
      icon: FileText,
      label: "Findings",
      description: "Share investigation findings and conclusions",
      recommended: false,
    },
    {
      key: "shareNotes" as keyof typeof shareOptions,
      icon: StickyNote,
      label: "Notes",
      description: "Share investigation notes and observations",
      recommended: false,
    },
  ];

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading investigation...</p>
        </div>
      </div>
    );
  }

  if (!investigation) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Investigation Not Found</CardTitle>
            <CardDescription>The requested investigation could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/user/investigations")} className="w-full">
              Back to Investigations
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setLocation(`/user/investigations/${id}`)}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Share2 className="w-8 h-8 text-primary" />
              Share Investigation to Community
            </h1>
            <p className="text-muted-foreground mt-1">
              Choose what to share and maintain full control over your privacy
            </p>
          </div>
        </div>

        {/* Investigation Info Card */}
        <Card>
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Search className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle>{investigation.name}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <Badge variant={investigation.status === "active" ? "default" : "secondary"}>
                    {investigation.status}
                  </Badge>
                  {existingShare && (
                    <Badge variant="outline" className="gap-1">
                      <Sparkles className="w-3 h-3" />
                      Already Shared
                    </Badge>
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Share Details */}
        <Card>
          <CardHeader>
            <CardTitle>Share Details</CardTitle>
            <CardDescription>Add a title and description for your community share</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title (Optional)</Label>
              <Input
                id="title"
                placeholder="e.g., Multi-Location Vehicle Tracking Investigation"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="input-share-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Provide context about this investigation to help the community understand its significance..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                data-testid="input-share-description"
              />
            </div>
          </CardContent>
        </Card>

        {/* Sharing Options */}
        <Card>
          <CardHeader>
            <CardTitle>What to Share</CardTitle>
            <CardDescription>
              Select which parts of your investigation to share with the community
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {sharingItems.map((item, index) => (
              <div key={item.key}>
                {index > 0 && <Separator className="my-4" />}
                <div className="flex items-start gap-4">
                  <Checkbox
                    id={item.key}
                    checked={shareOptions[item.key]}
                    onCheckedChange={(checked) =>
                      setShareOptions((prev) => ({ ...prev, [item.key]: !!checked }))
                    }
                    data-testid={`checkbox-${item.key}`}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={item.key} className="flex items-center gap-2 cursor-pointer font-medium">
                        <item.icon className="w-4 h-4 text-primary" />
                        {item.label}
                      </Label>
                      {item.recommended && (
                        <Badge variant="secondary" className="text-xs">
                          Recommended
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Privacy Preview */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Privacy Preview</CardTitle>
                <CardDescription>
                  See exactly what will be visible to the community
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
                className="gap-2"
                data-testid="button-toggle-preview"
              >
                {showPreview ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Hide Preview
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Show Preview
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          {showPreview && (
            <CardContent className="space-y-3">
              <div className="bg-muted p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Visible Data:</span>
                  <span className="text-sm text-muted-foreground">
                    {Object.values(shareOptions).filter(Boolean).length} of {sharingItems.length} categories
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sharingItems
                    .filter((item) => shareOptions[item.key])
                    .map((item) => (
                      <Badge key={item.key} variant="secondary" className="gap-1">
                        <item.icon className="w-3 h-3" />
                        {item.label}
                      </Badge>
                    ))}
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Hidden Data:</span>
                  <span className="text-sm text-muted-foreground">
                    {Object.values(shareOptions).filter((v) => !v).length} of {sharingItems.length} categories
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sharingItems
                    .filter((item) => !shareOptions[item.key])
                    .map((item) => (
                      <Badge key={item.key} variant="outline" className="gap-1 opacity-50">
                        <item.icon className="w-3 h-3" />
                        {item.label}
                      </Badge>
                    ))}
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            onClick={() => setLocation(`/user/investigations/${id}`)}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={shareMutation.isPending || updateShareMutation.isPending}
            className="gap-2"
            data-testid="button-share"
          >
            <Share2 className="w-4 h-4" />
            {shareMutation.isPending || updateShareMutation.isPending
              ? existingShare
                ? "Updating..."
                : "Sharing..."
              : existingShare
                ? "Update Share"
                : "Share to Community"}
          </Button>
        </div>
      </div>
    </div>
  );
}
