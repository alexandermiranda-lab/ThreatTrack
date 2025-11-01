import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';

export interface ProgressEvent {
  analysisId: string;
  type: 'status' | 'frame' | 'detection' | 'complete' | 'error';
  data: any;
  timestamp: number;
}

class VideoProgressBroadcaster {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, Set<WebSocket>> = new Map();

  initialize(server: Server) {
    this.wss = new WebSocketServer({ 
      server,
      path: '/ws/video-progress'
    });

    this.wss.on('connection', (ws: WebSocket, req) => {
      console.log('[WebSocket] New connection established');
      
      ws.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          
          if (data.type === 'subscribe' && data.analysisId) {
            this.subscribe(data.analysisId, ws);
            ws.send(JSON.stringify({
              type: 'subscribed',
              analysisId: data.analysisId
            }));
            console.log(`[WebSocket] Client subscribed to analysis: ${data.analysisId}`);
          }
        } catch (error) {
          console.error('[WebSocket] Error processing message:', error);
        }
      });

      ws.on('close', () => {
        this.unsubscribeAll(ws);
        console.log('[WebSocket] Connection closed');
      });

      ws.on('error', (error) => {
        console.error('[WebSocket] Connection error:', error);
        this.unsubscribeAll(ws);
      });
    });

    console.log('[WebSocket] Server initialized on /ws/video-progress');
  }

  private subscribe(analysisId: string, ws: WebSocket) {
    if (!this.clients.has(analysisId)) {
      this.clients.set(analysisId, new Set());
    }
    this.clients.get(analysisId)!.add(ws);
  }

  private unsubscribeAll(ws: WebSocket) {
    for (const [analysisId, clients] of this.clients.entries()) {
      clients.delete(ws);
      if (clients.size === 0) {
        this.clients.delete(analysisId);
      }
    }
  }

  broadcast(event: ProgressEvent) {
    const clients = this.clients.get(event.analysisId);
    if (!clients || clients.size === 0) {
      return;
    }

    const message = JSON.stringify(event);
    const deadClients: WebSocket[] = [];

    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.send(message);
        } catch (error) {
          console.error('[WebSocket] Error sending to client:', error);
          deadClients.push(client);
        }
      } else {
        deadClients.push(client);
      }
    });

    deadClients.forEach(client => clients.delete(client));
  }

  emitStatus(analysisId: string, status: string, progress: number, message?: string) {
    this.broadcast({
      analysisId,
      type: 'status',
      data: { status, progress, message },
      timestamp: Date.now()
    });
  }

  emitFrame(analysisId: string, frameNumber: number, totalFrames: number, timestamp: number, eta?: string) {
    this.broadcast({
      analysisId,
      type: 'frame',
      data: { frameNumber, totalFrames, timestamp, eta },
      timestamp: Date.now()
    });
  }

  emitDetection(analysisId: string, detection: {
    frameNumber: number;
    vehicleType?: string;
    licensePlate?: string;
    confidence: number;
    timestamp: number;
  }) {
    this.broadcast({
      analysisId,
      type: 'detection',
      data: detection,
      timestamp: Date.now()
    });
  }

  emitComplete(analysisId: string, summary: any) {
    this.broadcast({
      analysisId,
      type: 'complete',
      data: summary,
      timestamp: Date.now()
    });
  }

  emitError(analysisId: string, error: string) {
    this.broadcast({
      analysisId,
      type: 'error',
      data: { error },
      timestamp: Date.now()
    });
  }
}

export const progressBroadcaster = new VideoProgressBroadcaster();
