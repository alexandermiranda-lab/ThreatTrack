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
  FileVideo,
  Eye,
  EyeOff,
  Share2,
  ArrowLeft,
  Shield,
  Car,
  MapPin,
  FileText,
  Tag,
  UserCheck,
  Video,
  Sparkles
} from "lucide-react";

export default function AnalysisSharePage() {
  const [, params] = useRoute("/analyses/:id/share");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const id = params?.id;

  // Sharing options state
  const [shareOptions, setShareOptions] = useState({
    shareVehicleDetections: true,
    shareThreatAssessment: true,
    shareLicensePlates: true,
    shareRouteContext: true,
    shareAIAnalysis: true,
    shareMetadataTags: true,
    shareAnalystReviews: false,
    shareVideoPreview: false,
  });

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [showPreview, setShowPreview] = useState(false);

  // Fetch analysis data
  const { data: analysis, isLoading } = useQuery<any>({
    queryKey: ["/api/video-analyses", id],
    enabled: !!id,
  });

  // Check if already shared
  const { data: existingShare } = useQuery<any>({
    queryKey: ["/api/community/share", id, "status"],
    queryFn: async () => {
      try {
        return await apiRequest(`/api/community/share/${id}/status`, "GET", {});
      } catch {
        return null;
      }
    },
    enabled: !!id,
  });

  // Share mutation
  const shareMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/community/share/${id}`, "POST", {
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        shareOptions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/analyses"] });
      toast({
        title: "Shared to Community",
        description: "Your analysis is now visible to the community with your selected sharing preferences.",
      });
      setLocation(`/analyses/${id}`);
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
      if (!id) throw new Error("Analysis ID is required");
      
      return await apiRequest(`/api/community/share/${id}`, "PUT", {
        title: title.trim() || undefined,
        description: description.trim() || undefined,
        shareOptions,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/analyses"] });
      toast({
        title: "Community Share Updated",
        description: "Your sharing preferences have been updated successfully.",
      });
      setLocation(`/analyses/${id}`);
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
      key: "shareVehicleDetections" as keyof typeof shareOptions,
      icon: Car,
      label: "Vehicle Detections",
      description: "Share detected vehicles, their locations, and timestamps",
      recommended: true,
    },
    {
      key: "shareThreatAssessment" as keyof typeof shareOptions,
      icon: Shield,
      label: "Threat Assessment",
      description: "Share AI threat level evaluations and confidence scores",
      recommended: true,
    },
    {
      key: "shareLicensePlates" as keyof typeof shareOptions,
      icon: Tag,
      label: "License Plates",
      description: "Share detected license plate numbers and OCR data",
      recommended: true,
    },
    {
      key: "shareRouteContext" as keyof typeof shareOptions,
      icon: MapPin,
      label: "Route Context",
      description: "Share location, route information, and recording details",
      recommended: true,
    },
    {
      key: "shareAIAnalysis" as keyof typeof shareOptions,
      icon: FileText,
      label: "AI Analysis Report",
      description: "Share comprehensive AI-generated analysis and insights",
      recommended: true,
    },
    {
      key: "shareMetadataTags" as keyof typeof shareOptions,
      icon: Tag,
      label: "Metadata Tags",
      description: "Share custom tags and categorization data",
      recommended: true,
    },
    {
      key: "shareAnalystReviews" as keyof typeof shareOptions,
      icon: UserCheck,
      label: "Analyst Reviews",
      description: "Share professional analyst review comments and assessments",
      recommended: false,
    },
    {
      key: "shareVideoPreview" as keyof typeof shareOptions,
      icon: Video,
      label: "Video Preview",
      description: "Allow community members to view video snippets (privacy sensitive)",
      recommended: false,
    },
  ];

  if (isLoading) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-muted-foreground">Loading analysis...</p>
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Analysis Not Found</CardTitle>
            <CardDescription>The requested analysis could not be found.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/analyses")} className="w-full">
              Back to Intelligence Analysis
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!analysis.isFinalized) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Analysis Not Finalized</CardTitle>
            <CardDescription>
              Only finalized analyses can be shared to the community. Please finalize your analysis first.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={() => setLocation(`/analyses/${id}`)} className="w-full">
              Back to Analysis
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
            onClick={() => setLocation(`/analyses/${id}`)}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Share2 className="w-8 h-8 text-primary" />
              Share to Community
            </h1>
            <p className="text-muted-foreground mt-1">
              Choose what to share and maintain full control over your privacy
            </p>
          </div>
        </div>

        {/* Analysis Info Card */}
        <Card>
          <CardHeader>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <FileVideo className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <CardTitle>{analysis.filename}</CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <Badge variant="default">Finalized</Badge>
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
                placeholder="e.g., Suspicious Vehicle Pattern - Downtown Area"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                data-testid="input-share-title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Provide context about this analysis to help the community understand its significance..."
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
              Select which parts of your analysis to share with the community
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
            onClick={() => setLocation(`/analyses/${id}`)}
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
