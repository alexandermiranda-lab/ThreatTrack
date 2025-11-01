import { useEffect, useState, useRef, useCallback } from 'react';

export interface ProgressEvent {
  analysisId: string;
  type: 'status' | 'frame' | 'detection' | 'complete' | 'error';
  data: any;
  timestamp: number;
}

export interface FrameProgress {
  frameNumber: number;
  totalFrames: number;
  timestamp: number;
  etaMs?: number;
}

export interface Detection {
  frameNumber: number;
  vehicleType?: string;
  licensePlate?: string;
  confidence: number;
  timestamp: number;
}

export interface StatusUpdate {
  status: string;
  progress: number;
  message?: string;
}

export interface CompleteSummary {
  totalDetections: number;
  totalFrames: number;
  duration: number;
  avgTimePerFrame: number;
}

export interface VideoProgressState {
  connected: boolean;
  status?: StatusUpdate;
  currentFrame?: FrameProgress;
  detections: Detection[];
  error?: string;
  complete?: CompleteSummary;
}

export function useVideoProgress(analysisId: string | undefined) {
  const [state, setState] = useState<VideoProgressState>({
    connected: false,
    detections: [],
  });
  
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!analysisId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/video-progress`;
    
    try {
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('[VideoProgress] WebSocket connected');
        setState(prev => ({ ...prev, connected: true }));
        
        // Subscribe to analysis updates
        ws.current?.send(JSON.stringify({
          type: 'subscribe',
          analysisId
        }));
      };

      ws.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === 'subscribed') {
            console.log('[VideoProgress] Subscribed to analysis:', message.analysisId);
            return;
          }

          const progressEvent: ProgressEvent = message;
          
          switch (progressEvent.type) {
            case 'status':
              setState(prev => ({
                ...prev,
                status: progressEvent.data as StatusUpdate
              }));
              break;
              
            case 'frame':
              setState(prev => ({
                ...prev,
                currentFrame: progressEvent.data as FrameProgress
              }));
              break;
              
            case 'detection':
              setState(prev => ({
                ...prev,
                // Limit detections to last 100 to prevent memory bloat
                detections: [...prev.detections, progressEvent.data as Detection].slice(-100)
              }));
              break;
              
            case 'complete':
              setState(prev => ({
                ...prev,
                complete: progressEvent.data as CompleteSummary
              }));
              break;
              
            case 'error':
              setState(prev => ({
                ...prev,
                error: progressEvent.data.error
              }));
              break;
          }
        } catch (error) {
          console.error('[VideoProgress] Error parsing message:', error);
        }
      };

      ws.current.onerror = (error) => {
        console.error('[VideoProgress] WebSocket error:', error);
      };

      ws.current.onclose = () => {
        console.log('[VideoProgress] WebSocket disconnected');
        setState(prev => ({ ...prev, connected: false }));
        
        // Auto-reconnect after 3 seconds
        reconnectTimeout.current = setTimeout(() => {
          console.log('[VideoProgress] Attempting to reconnect...');
          connect();
        }, 3000);
      };
    } catch (error) {
      console.error('[VideoProgress] Error creating WebSocket:', error);
    }
  }, [analysisId]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connect]);

  return state;
}
