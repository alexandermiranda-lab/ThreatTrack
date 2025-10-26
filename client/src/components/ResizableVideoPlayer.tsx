import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Maximize2, Minimize2, Play, Pause, Volume2, VolumeX, X } from "lucide-react";
import { Slider } from "@/components/ui/slider";

interface ResizableVideoPlayerProps {
  analysisId: string;
  filename: string;
  onClose?: () => void;
}

export function ResizableVideoPlayer({ analysisId, filename, onClose }: ResizableVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState([100]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [size, setSize] = useState({ width: 640, height: 360 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeRef = useRef<HTMLDivElement>(null);

  const videoUrl = `/api/video-stream/${analysisId}`;

  // Handle play/pause
  const togglePlay = async () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        try {
          await videoRef.current.play();
          setIsPlaying(true);
        } catch (error) {
          console.error('Video playback failed:', error);
          if (videoRef.current?.error) {
            console.error('Video error:', videoRef.current.error);
          }
          setIsPlaying(false);
        }
      }
    }
  };

  // Handle mute/unmute
  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  // Handle volume change
  const handleVolumeChange = (value: number[]) => {
    setVolume(value);
    if (videoRef.current) {
      videoRef.current.volume = value[0] / 100;
      if (value[0] === 0) {
        setIsMuted(true);
        videoRef.current.muted = true;
      } else if (isMuted) {
        setIsMuted(false);
        videoRef.current.muted = false;
      }
    }
  };

  // Handle time update
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  // Handle metadata loaded
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  // Handle seek
  const handleSeek = (value: number[]) => {
    if (videoRef.current) {
      videoRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle resize drag
  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        const deltaX = e.clientX - dragStart.x;
        const deltaY = e.clientY - dragStart.y;
        
        setSize(prev => ({
          width: Math.max(320, Math.min(1920, prev.width + deltaX)),
          height: Math.max(180, Math.min(1080, prev.height + deltaY)),
        }));
        
        setDragStart({ x: e.clientX, y: e.clientY });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragStart]);

  return (
    <Card 
      ref={containerRef}
      className={`overflow-hidden ${isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'relative'}`}
      style={!isFullscreen ? { width: size.width, maxWidth: '100%' } : undefined}
      data-testid="video-player-container"
    >
      {/* Header */}
      <div className="bg-card p-2 border-b flex items-center justify-between gap-2">
        <div className="flex-1 truncate text-sm font-medium" data-testid="video-player-filename">
          {filename}
        </div>
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleFullscreen}
            data-testid="button-fullscreen"
            className="h-8 w-8"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
          {onClose && (
            <Button
              size="icon"
              variant="ghost"
              onClick={onClose}
              data-testid="button-close-player"
              className="h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Video */}
      <div className="relative bg-black" style={{ aspectRatio: '16/9' }}>
        {!hasError ? (
          <>
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full h-full"
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => setIsPlaying(false)}
              onError={(e) => {
                console.error('Video element error:', e);
                if (videoRef.current?.error) {
                  const errorCode = videoRef.current.error.code;
                  console.error('Video error code:', errorCode);
                  console.error('Video error message:', videoRef.current.error.message);
                  
                  // Error code 3 = MEDIA_ERR_DECODE - codec not supported
                  if (errorCode === 3) {
                    setHasError(true);
                    setErrorMessage("Your browser cannot play this video format. The video may be encoded with H.265/HEVC codec which is not widely supported in browsers. Please try re-uploading the video in H.264/MP4 format, or download the video to play in VLC or another media player.");
                  } else {
                    setHasError(true);
                    setErrorMessage(`Video playback error (code ${errorCode}). Please try refreshing the page or contact support.`);
                  }
                }
              }}
              onPlay={() => console.log('Video playing')}
              data-testid="video-element"
            />
            
            {/* Play overlay when paused */}
            {!isPlaying && (
              <div 
                className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
                onClick={togglePlay}
                data-testid="video-play-overlay"
              >
                <div className="w-20 h-20 rounded-full bg-black/60 flex items-center justify-center hover-elevate active-elevate-2">
                  <Play className="w-10 h-10 text-white ml-1" />
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
            <div className="max-w-md space-y-4">
              <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
                <X className="w-8 h-8 text-destructive" />
              </div>
              <div>
                <h3 className="font-semibold text-lg text-white mb-2">Video Playback Error</h3>
                <p className="text-sm text-muted-foreground">{errorMessage}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-card p-3 space-y-2 border-t">
        {/* Progress bar */}
        <div className="space-y-1">
          <Slider
            value={[currentTime]}
            min={0}
            max={duration || 100}
            step={0.1}
            onValueChange={handleSeek}
            className="w-full"
            data-testid="video-seek-slider"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span data-testid="video-current-time">{formatTime(currentTime)}</span>
            <span data-testid="video-duration">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Playback controls */}
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="ghost"
            onClick={togglePlay}
            data-testid="button-play-pause"
            className="h-9 w-9"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </Button>
          
          <div className="flex items-center gap-2 flex-1">
            <Button
              size="icon"
              variant="ghost"
              onClick={toggleMute}
              data-testid="button-mute"
              className="h-9 w-9"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </Button>
            <Slider
              value={volume}
              min={0}
              max={100}
              step={1}
              onValueChange={handleVolumeChange}
              className="w-24"
              data-testid="video-volume-slider"
            />
          </div>
        </div>
      </div>

      {/* Resize handle */}
      {!isFullscreen && (
        <div
          ref={resizeRef}
          className="absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize bg-primary/20 hover:bg-primary/40"
          onMouseDown={handleResizeStart}
          data-testid="resize-handle"
        />
      )}
    </Card>
  );
}
