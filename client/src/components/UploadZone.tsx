import { useState, useRef } from "react";
import { Upload, Video, Loader2, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { queryClient } from "@/lib/queryClient";

interface UploadZoneProps {
  onUploadComplete?: (analysisId: number) => void;
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    // Validate file type
    const validTypes = ["video/mp4", "video/avi", "video/quicktime", "video/x-matroska", "video/webm"];
    if (!validTypes.includes(file.type)) {
      setError("Invalid file type. Please upload MP4, AVI, MOV, MKV, or WebM.");
      return;
    }

    // Validate file size (750MB)
    if (file.size > 750 * 1024 * 1024) {
      setError("File too large. Maximum size is 750MB.");
      return;
    }

    try {
      setError(null);
      setUploading(true);
      setProgress(0);

      const formData = new FormData();
      formData.append('video', file);

      const xhr = new XMLHttpRequest();

      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = Math.round((e.loaded / e.total) * 100);
          setProgress(percentComplete);
        }
      });

      const response = await new Promise<any>((resolve, reject) => {
        xhr.open('POST', '/api/video-upload');
        
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(JSON.parse(xhr.responseText));
          } else {
            reject(new Error(`Upload failed: ${xhr.statusText}`));
          }
        };
        
        xhr.onerror = () => reject(new Error('Network error'));
        xhr.send(formData);
      });

      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      
      if (onUploadComplete && response.id) {
        onUploadComplete(response.id);
      }
      
      // Reset form
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setProgress(0);
    } catch (err) {
      console.error("Upload error:", err);
      setError("Failed to upload video. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <Card 
      className={`p-12 border-2 border-dashed transition-colors ${
        dragActive ? 'border-primary bg-primary/5' : 'border-border'
      } ${!uploading ? 'hover-elevate cursor-pointer' : ''}`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={() => !uploading && fileInputRef.current?.click()}
      data-testid="card-upload-zone"
    >
      <div className="flex flex-col items-center justify-center text-center space-y-6">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${
          dragActive ? 'bg-primary/20' : 'bg-primary/10'
        }`}>
          {uploading ? (
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
          ) : (
            <Video className="w-10 h-10 text-primary" />
          )}
        </div>
        
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-foreground" data-testid="text-upload-title">
            {uploading ? 'Uploading Video...' : 'Upload Vehicle Surveillance Footage'}
          </h3>
          <p className="text-muted-foreground max-w-md text-sm" data-testid="text-upload-description">
            {uploading 
              ? `Processing your video file... ${progress}%`
              : 'Drag and drop video files here, or click to browse. AI-powered threat analysis will begin automatically.'}
          </p>
        </div>

        {uploading && (
          <div className="w-full max-w-md space-y-2">
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {progress}% complete
            </p>
          </div>
        )}

        {error && (
          <Alert variant="destructive" className="max-w-md" data-testid="alert-error">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {!uploading && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/avi,video/quicktime,video/x-matroska,video/webm"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-file"
            />

            <Button
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              size="lg"
              className="gap-2"
              data-testid="button-select-video"
            >
              <Upload className="w-4 h-4" />
              Select Video File
            </Button>

            <p className="text-xs text-muted-foreground" data-testid="text-file-restrictions">
              Supported formats: MP4, AVI, MOV, MKV, WebM • Maximum size: 750MB
            </p>
          </>
        )}
      </div>
    </Card>
  );
}
