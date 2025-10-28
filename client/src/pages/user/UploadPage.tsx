import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UploadZone } from "@/components/UploadZone";
import { RouteContextForm, RouteContextData } from "@/components/RouteContextForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Upload,
  FileVideo,
  TrendingUp,
  Clock,
  CheckCircle2,
  Info,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function UploadPage() {
  const [, setLocation] = useLocation();
  const [routeContext, setRouteContext] = useState<RouteContextData | null>(null);
  const [activeTab, setActiveTab] = useState<"context" | "upload">("context");

  // Fetch user usage
  const { data: usageData } = useQuery<{
    usage: { videoCount: number };
    limit: number;
    remaining: number;
  }>({
    queryKey: ["/api/user/usage"],
  });

  // Fetch recent analyses for stats
  const { data: analyses } = useQuery<any[]>({
    queryKey: ["/api/video-analyses"],
  });

  const handleContextSubmit = (data: RouteContextData) => {
    setRouteContext(data);
    setActiveTab("upload");
  };

  const handleContextSkip = () => {
    setRouteContext(null);
    setActiveTab("upload");
  };

  const handleUploadComplete = (analysisId: number) => {
    // Navigate to the new analysis detail page
    setLocation(`/analyses/${analysisId}`);
  };

  const completedCount = analyses?.filter(a => a.status === "completed").length || 0;
  const processingCount = analyses?.filter(a => a.status === "processing").length || 0;

  const usage = usageData?.usage?.videoCount || 0;
  const limit = usageData?.limit || 0;
  const remaining = usageData?.remaining || 0;

  return (
    <div className="w-full py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
              <Upload className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">
            Upload Surveillance Video
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Upload your surveillance footage to detect vehicles, analyze license plates, and identify potential threats using AI-powered analysis
          </p>
        </div>

        {/* Usage Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Videos This Month</p>
                  <p className="text-2xl font-bold">
                    {limit === -1 ? usage : `${usage} / ${limit}`}
                  </p>
                </div>
                <FileVideo className="w-8 h-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed Analyses</p>
                  <p className="text-2xl font-bold">{completedCount}</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Processing</p>
                  <p className="text-2xl font-bold">{processingCount}</p>
                </div>
                <Clock className="w-8 h-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabbed Upload Flow */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "context" | "upload")}>
          <TabsList className="grid w-full grid-cols-2" data-testid="tabs-upload-flow">
            <TabsTrigger value="context" data-testid="tab-context">
              <Info className="w-4 h-4 mr-2" />
              Route Context (Optional)
            </TabsTrigger>
            <TabsTrigger value="upload" data-testid="tab-upload">
              <Upload className="w-4 h-4 mr-2" />
              Upload Video
            </TabsTrigger>
          </TabsList>

          <TabsContent value="context" className="space-y-4 mt-6">
            <Alert data-testid="alert-context-info">
              <Info className="h-4 w-4" />
              <AlertDescription>
                Providing route context helps correlate AI analysis with your knowledge of the situation. All fields are optional. You can skip this step and go directly to upload.
              </AlertDescription>
            </Alert>
            <RouteContextForm onSubmit={handleContextSubmit} onSkip={handleContextSkip} />
          </TabsContent>

          <TabsContent value="upload" className="space-y-4 mt-6">
            {routeContext && Object.values(routeContext).some(v => v) && (
              <Alert data-testid="alert-context-provided">
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  Route context information has been saved and will be included with your analysis.
                </AlertDescription>
              </Alert>
            )}

            <Alert data-testid="alert-processing-time-info">
              <Clock className="h-4 w-4" />
              <AlertDescription>
                <strong>Processing Time:</strong> Video analysis typically takes 1-2x the video duration. 
                A 5-minute video will take approximately 5-10 minutes to process.{" "}
                <Link href="/documentation#video-analysis" className="underline hover:text-primary" data-testid="link-processing-times">
                  Learn more about processing times →
                </Link>
              </AlertDescription>
            </Alert>

            <Card>
              <CardHeader>
                <CardTitle>Select Video File</CardTitle>
                <CardDescription>
                  Supports MP4, AVI, MOV, MKV, WebM formats (max 750MB)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UploadZone 
                  onUploadComplete={handleUploadComplete}
                  routeContext={routeContext}
                  data-testid="upload-zone"
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                What We Analyze
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">1</Badge>
                <p className="text-muted-foreground">Vehicle detection and classification</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">2</Badge>
                <p className="text-muted-foreground">License plate recognition (OCR)</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">3</Badge>
                <p className="text-muted-foreground">Appearance frequency analysis</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">4</Badge>
                <p className="text-muted-foreground">Threat level classification</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-primary" />
                After Upload
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">1</Badge>
                <p className="text-muted-foreground">AI analysis begins automatically</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">2</Badge>
                <p className="text-muted-foreground">Real-time progress updates</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">3</Badge>
                <p className="text-muted-foreground">View detailed results and threats</p>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="shrink-0">4</Badge>
                <p className="text-muted-foreground">Generate PDF reports</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Link to Analyses */}
        {completedCount > 0 && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-6 text-center">
              <p className="text-sm text-muted-foreground mb-3">
                You have {completedCount} completed {completedCount === 1 ? 'analysis' : 'analyses'}
              </p>
              <Link href="/analyses">
                <Badge variant="default" className="cursor-pointer hover:bg-primary/90">
                  View Intelligence Analysis →
                </Badge>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
