import { Upload, Video } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ObjectUploader } from "./ObjectUploader";
import type { UploadResult } from "@uppy/core";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface UploadZoneProps {
  onUploadComplete: (analysisId: string) => void;
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const { toast } = useToast();

  const handleGetUploadParameters = async () => {
    const response = await apiRequest<{ uploadURL: string }>("POST", "/api/objects/upload");
    return {
      method: "PUT" as const,
      url: response.uploadURL,
    };
  };

  const handleComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful.length === 0) {
      toast({
        title: "Upload failed",
        description: "No files were uploaded successfully",
        variant: "destructive",
      });
      return;
    }

    const uploadedFile = result.successful[0];
    const videoURL = uploadedFile.uploadURL;
    const filename = uploadedFile.name;

    try {
      const analysis = await apiRequest<{ id: string }>("POST", "/api/video-analyses", {
        videoUrl: videoURL,
        filename: filename,
      });

      toast({
        title: "Upload successful",
        description: "Video analysis started",
      });

      onUploadComplete(analysis.id);
    } catch (error) {
      toast({
        title: "Analysis creation failed",
        description: "Failed to start video analysis",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="p-12 border-2 border-dashed border-border hover-elevate" data-testid="card-upload-zone">
      <div className="flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
          <Video className="w-10 h-10 text-primary" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-foreground" data-testid="text-upload-title">
            Upload Vehicle Surveillance Footage
          </h3>
          <p className="text-muted-foreground max-w-md" data-testid="text-upload-description">
            Upload video files from vehicle-mounted cameras for AI-powered threat analysis. 
            Supported formats: MP4, AVI, MOV, MKV, WebM (max 500MB)
          </p>
        </div>

        <ObjectUploader
          maxNumberOfFiles={1}
          maxFileSize={524288000}
          onGetUploadParameters={handleGetUploadParameters}
          onComplete={handleComplete}
          buttonClassName="gap-2"
        >
          <Upload className="w-4 h-4" />
          Select Video File
        </ObjectUploader>
      </div>
    </Card>
  );
}
