import { useState, useRef } from "react";
import { Upload, Video, Loader2, AlertCircle, AlertTriangle, Info, Clock, Monitor } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { queryClient } from "@/lib/queryClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RouteContextData } from "./RouteContextForm";

interface UploadZoneProps {
  onUploadComplete?: (analysisId: number) => void;
  routeContext?: RouteContextData | null;
}

interface CodecInfo {
  codec: string;
  codecLongName: string;
  resolution: string;
  duration: number;
  frameRate: number;
  browserCompatible: boolean;
  estimatedProcessingTime: string;
  playbackWarning: string | null;
  filename: string;
  size: number;
}

export function UploadZone({ onUploadComplete, routeContext }: UploadZoneProps) {
  const [uploading, setUploading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [codecInfo, setCodecInfo] = useState<CodecInfo | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateVideo = async (file: File): Promise<CodecInfo> => {
    const formData = new FormData();
    formData.append('video', file);

    const response = await fetch('/api/video-validate', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      let errorMessage = 'Failed to validate video';
      try {
        const errorData = await response.json();
        errorMessage = errorData.error || errorMessage;
        
        // Log additional error details for debugging
        console.error('Video validation error:', {
          status: response.status,
          error: errorData.error,
          requiresUpgrade: errorData.requiresUpgrade,
          accountType: errorData.accountType
        });
        
        throw new Error(errorMessage);
      } catch (parseError) {
        // If error response isn't JSON, use status info
        console.error('Video validation failed with non-JSON response:', {
          status: response.status,
          statusText: response.statusText,
          parseError: parseError instanceof Error ? parseError.message : String(parseError)
        });
        throw new Error(`${errorMessage}: ${response.statusText || `Error ${response.status}`}`);
      }
    }

    try {
      return await response.json();
    } catch (parseError) {
      throw new Error('Server returned invalid response format');
    }
  };

  const uploadVideo = async (file: File) => {
    // Try direct-to-storage upload for files > 20MB
    // Fall back to traditional upload if it fails
    const DIRECT_UPLOAD_THRESHOLD = 20 * 1024 * 1024; // 20MB
    
    if (file.size > DIRECT_UPLOAD_THRESHOLD) {
      try {
        return await uploadViaDirectStorage(file);
      } catch (directError: any) {
        console.warn('Direct upload failed, falling back to traditional upload:', directError);
        // Fall through to traditional upload
      }
    }
    
    // Traditional upload method (works for files <= server limit)
    return await uploadViaHttp(file);
  };

  const uploadViaDirectStorage = async (file: File) => {
    // Capture upload start time on the client
    const uploadStartedAt = new Date().toISOString();
    
    // Step 1: Initialize upload and get signed URL
    const initResponse = await fetch('/api/video-upload/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        fileSize: file.size,
      }),
    });

    if (!initResponse.ok) {
      let errorMessage = 'Failed to initialize upload';
      try {
        const errorData = await initResponse.json();
        errorMessage = errorData.error || errorMessage;
        
        // Build comprehensive error message
        if (errorData.details) {
          errorMessage += `\n\nDetails: ${errorData.details}`;
        }
        if (errorData.errorType) {
          errorMessage += `\n\nError Type: ${errorData.errorType}`;
        }
        if (errorData.suggestion) {
          errorMessage += `\n\n💡 ${errorData.suggestion}`;
        }
        
        throw new Error(errorMessage);
      } catch (parseError) {
        throw new Error(`${errorMessage}: ${initResponse.statusText || `Error ${initResponse.status}`}`);
      }
    }

    const { signedUrl, objectPath } = await initResponse.json();

    // Step 2: Upload directly to Google Cloud Storage using signed URL
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const percentComplete = Math.round((e.loaded / e.total) * 100);
        setProgress(percentComplete);
      }
    });

    await new Promise<void>((resolve, reject) => {
      xhr.open('PUT', signedUrl);
      xhr.setRequestHeader('Content-Type', file.type);
      
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload to storage failed: ${xhr.statusText || 'Unknown error'}`));
        }
      };
      
      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.send(file);
    });

    // Step 3: Finalize upload and create analysis
    const finalizePayload: any = {
      objectPath,
      filename: file.name,
      fileSize: file.size,
      uploadStartedAt,
    };

    // Include route context if provided
    if (routeContext) {
      if (routeContext.routeStartTime) {
        finalizePayload.routeStartTime = new Date(routeContext.routeStartTime).toISOString();
      }
      if (routeContext.routeStartLocation) finalizePayload.routeStartLocation = routeContext.routeStartLocation;
      if (routeContext.routeEndLocation) finalizePayload.routeEndLocation = routeContext.routeEndLocation;
      if (routeContext.routeDuration) finalizePayload.routeDuration = routeContext.routeDuration;
      if (routeContext.vehicleOccupants) finalizePayload.vehicleOccupants = routeContext.vehicleOccupants;
      if (routeContext.finalDestination) finalizePayload.finalDestination = routeContext.finalDestination;
      if (routeContext.userThreatConfidence) finalizePayload.userThreatConfidence = routeContext.userThreatConfidence;
    }

    const finalizeResponse = await fetch('/api/video-upload/finalize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(finalizePayload),
    });

    if (!finalizeResponse.ok) {
      let errorMessage = 'Failed to finalize upload';
      try {
        const errorData = await finalizeResponse.json();
        errorMessage = errorData.error || errorMessage;
        
        // Build comprehensive error message
        if (errorData.details) {
          errorMessage += `\n\nDetails: ${errorData.details}`;
        }
        if (errorData.errorType) {
          errorMessage += `\n\nError Type: ${errorData.errorType}`;
        }
        if (errorData.suggestion) {
          errorMessage += `\n\n💡 ${errorData.suggestion}`;
        }
        
        throw new Error(errorMessage);
      } catch (parseError) {
        throw new Error(`${errorMessage}: ${finalizeResponse.statusText || `Error ${finalizeResponse.status}`}`);
      }
    }

    return await finalizeResponse.json();
  };

  const uploadViaHttp = async (file: File) => {
    // Capture upload start time on the client
    const uploadStartedAt = new Date().toISOString();
    
    // Traditional HTTP upload (original method)
    const formData = new FormData();
    formData.append('video', file);
    formData.append('uploadStartedAt', uploadStartedAt);
    
    // Include route context if provided
    if (routeContext) {
      if (routeContext.routeStartTime) {
        formData.append('routeStartTime', new Date(routeContext.routeStartTime).toISOString());
      }
      if (routeContext.routeStartLocation) formData.append('routeStartLocation', routeContext.routeStartLocation);
      if (routeContext.routeEndLocation) formData.append('routeEndLocation', routeContext.routeEndLocation);
      if (routeContext.routeDuration) formData.append('routeDuration', routeContext.routeDuration);
      if (routeContext.vehicleOccupants) formData.append('vehicleOccupants', routeContext.vehicleOccupants);
      if (routeContext.finalDestination) formData.append('finalDestination', routeContext.finalDestination);
      if (routeContext.userThreatConfidence) formData.append('userThreatConfidence', routeContext.userThreatConfidence);
    }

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
        try {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data = JSON.parse(xhr.responseText);
              resolve(data);
            } catch (parseError) {
              reject(new Error('Server returned invalid response format'));
            }
          } else {
            try {
              const errorData = JSON.parse(xhr.responseText);
              // Build comprehensive error message
              let errorMsg = errorData.error || `Upload failed: ${xhr.statusText}`;
              if (errorData.details) {
                errorMsg += `\n\nDetails: ${errorData.details}`;
              }
              if (errorData.errorType) {
                errorMsg += `\n\nError Type: ${errorData.errorType}`;
              }
              if (errorData.suggestion) {
                errorMsg += `\n\n💡 Suggestion: ${errorData.suggestion}`;
              }
              reject(new Error(errorMsg));
            } catch (parseError) {
              reject(new Error(`Upload failed (HTTP ${xhr.status}): ${xhr.statusText || xhr.responseText || 'Unknown error'}`));
            }
          }
        } catch (err) {
          reject(new Error('Upload processing error'));
        }
      };
      
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(formData);
    });

    return response;
  };

  const handleFile = async (file: File) => {
    // Validate file type
    const validTypes = ["video/mp4", "video/avi", "video/quicktime", "video/x-matroska", "video/webm"];
    if (!validTypes.includes(file.type)) {
      setError("Invalid file type. Please upload MP4, AVI, MOV, MKV, or WebM.");
      return;
    }

    // Validate file size (now supports unlimited via direct-to-storage uploads)
    // We'll keep a reasonable limit of 10GB for practical purposes
    if (file.size > 10 * 1024 * 1024 * 1024) {
      setError("File too large. Maximum size is 10GB. Please split very large files into smaller segments.");
      return;
    }

    try {
      setError(null);
      setValidating(true);

      // Skip validation for files > 20MB due to HTTP upload limits
      // Large files will be validated during processing after direct-to-storage upload
      const VALIDATION_SIZE_LIMIT = 20 * 1024 * 1024; // 20MB
      
      if (file.size <= VALIDATION_SIZE_LIMIT) {
        // Step 1: Validate and detect codec for small files
        const info = await validateVideo(file);
        
        // Store file and codec info for later
        setPendingFile(file);
        setCodecInfo(info);
      } else {
        // For large files, create a basic info object without validation
        setPendingFile(file);
        setCodecInfo({
          codec: "unknown",
          codecLongName: "Will be detected during processing",
          resolution: "Unknown",
          duration: 0,
          frameRate: 0,
          browserCompatible: true,
          estimatedProcessingTime: "Will be calculated during processing",
          playbackWarning: null,
          filename: file.name,
          size: file.size,
        });
      }
      
      // Show confirmation dialog
      setShowConfirmDialog(true);
    } catch (err: any) {
      console.error("Validation error:", err);
      setError(err.message || "Failed to validate video. Please try again.");
    } finally {
      setValidating(false);
    }
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;

    try {
      setShowConfirmDialog(false);
      setError(null);
      setUploading(true);
      setProgress(0);

      // Step 2: Upload and process
      const response = await uploadVideo(pendingFile);

      queryClient.invalidateQueries({ queryKey: ["/api/video-analyses"] });
      
      if (onUploadComplete && response.id) {
        onUploadComplete(response.id);
      }
      
      // Reset form
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setPendingFile(null);
      setCodecInfo(null);
      setProgress(0);
    } catch (err: any) {
      console.error("Upload error:", err);
      setError(err.message || "Failed to upload video. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleCancelUpload = () => {
    setShowConfirmDialog(false);
    setPendingFile(null);
    setCodecInfo(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isProcessing = uploading || validating;

  return (
    <>
      <Card 
        className={`p-12 border-2 border-dashed transition-colors ${
          dragActive ? 'border-primary bg-primary/5' : 'border-border'
        } ${!isProcessing ? 'hover-elevate cursor-pointer' : ''}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        data-testid="card-upload-zone"
      >
        <div className="flex flex-col items-center justify-center text-center space-y-6">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${
            dragActive ? 'bg-primary/20' : 'bg-primary/10'
          }`}>
            {isProcessing ? (
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
            ) : (
              <Video className="w-10 h-10 text-primary" />
            )}
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-foreground" data-testid="text-upload-title">
              {validating ? 'Validating Video...' : uploading ? 'Uploading Video...' : 'Upload Vehicle Surveillance Footage'}
            </h3>
            <p className="text-muted-foreground max-w-md text-sm" data-testid="text-upload-description">
              {validating 
                ? 'Detecting video codec and estimating processing time...'
                : uploading 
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
              <AlertDescription className="whitespace-pre-line">{error}</AlertDescription>
            </Alert>
          )}

          {!isProcessing && (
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
                Supported formats: MP4, AVI, MOV, MKV, WebM • Maximum size: 10GB
              </p>
            </>
          )}
        </div>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[600px]" data-testid="dialog-upload-confirm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Info className="w-5 h-5 text-primary" />
              Video Analysis Information
            </DialogTitle>
            <DialogDescription>
              Review the details below before starting the analysis
            </DialogDescription>
          </DialogHeader>

          {codecInfo && (
            <div className="space-y-4">
              {/* Video Details */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="space-y-1">
                  <p className="text-muted-foreground">Filename</p>
                  <p className="font-medium truncate" title={codecInfo.filename}>
                    {codecInfo.filename}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">File Size</p>
                  <p className="font-medium">{formatFileSize(codecInfo.size)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Duration</p>
                  <p className="font-medium">{formatDuration(codecInfo.duration)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Resolution</p>
                  <p className="font-medium">{codecInfo.resolution}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Codec</p>
                  <p className="font-medium">{codecInfo.codecLongName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-muted-foreground">Frame Rate</p>
                  <p className="font-medium">{Math.round(codecInfo.frameRate)} fps</p>
                </div>
              </div>

              {/* Processing Time Alert */}
              <Alert data-testid="alert-processing-time">
                <Clock className="h-4 w-4" />
                <AlertDescription>
                  <span className="font-semibold">Estimated Processing Time:</span> {codecInfo.estimatedProcessingTime}
                  <p className="text-xs text-muted-foreground mt-1">
                    AI analysis processes each frame to detect vehicles, license plates, and assess threats. You can navigate away during processing.
                  </p>
                </AlertDescription>
              </Alert>

              {/* Browser Compatibility Warning */}
              {codecInfo.playbackWarning && (
                <Alert variant="destructive" data-testid="alert-playback-warning">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <span className="font-semibold">Playback Limitation:</span>
                    <p className="mt-1">{codecInfo.playbackWarning}</p>
                  </AlertDescription>
                </Alert>
              )}

              {codecInfo.browserCompatible && (
                <Alert data-testid="alert-browser-compatible">
                  <Monitor className="h-4 w-4" />
                  <AlertDescription>
                    <span className="font-semibold">Browser Compatible:</span> This video will play normally in your browser after analysis.
                  </AlertDescription>
                </Alert>
              )}

              {/* What Happens Next */}
              <div className="border rounded-md p-4 space-y-2 bg-muted/30">
                <p className="font-semibold text-sm">What happens next:</p>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Video will be uploaded securely to cloud storage</li>
                  <li>AI analysis begins automatically in the background</li>
                  <li>Real-time progress updates on the analysis page</li>
                  <li>Detailed threat assessment report when complete</li>
                  <li>Full access to detected vehicles and license plates</li>
                </ul>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCancelUpload}
              data-testid="button-cancel-upload"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmUpload}
              data-testid="button-confirm-upload"
            >
              Start Analysis
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
