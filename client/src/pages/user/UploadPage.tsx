import { useQuery } from "@tanstack/react-query";
import { UploadZone } from "@/components/UploadZone";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Upload,
  FileVideo,
  TrendingUp,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { Link, useLocation } from "wouter";

export default function UploadPage() {
  const [, setLocation] = useLocation();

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

        {/* Upload Zone */}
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
              data-testid="upload-zone"
            />
          </CardContent>
        </Card>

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
