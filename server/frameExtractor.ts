import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';
import { 
  FrameExtractionError, 
  VideoCodecError, 
  VideoCorruptionError 
} from './errors';

const execAsync = promisify(exec);

export interface ExtractedFrame {
  frameNumber: number;
  timestamp: number;
  imagePath: string;
  imageBuffer: Buffer;
}

/**
 * Extract frames from a video file at specified intervals
 */
export async function extractFrames(
  videoPath: string,
  options: {
    interval?: number; // Extract every N seconds (default: 2)
    maxFrames?: number; // Maximum frames to extract (default: 30)
  } = {}
): Promise<ExtractedFrame[]> {
  const { interval = 2, maxFrames = 30 } = options;

  // Create temporary directory for frames
  const tmpDir = '/tmp/video-frames';
  if (!existsSync(tmpDir)) {
    await mkdir(tmpDir, { recursive: true });
  }

  const timestamp = Date.now();
  const framePattern = path.join(tmpDir, `frame-${timestamp}-%04d.jpg`);

  try {
    // Use ffmpeg to extract frames at intervals
    // -i: input file
    // -vf: video filter - fps extracts frames at specified rate
    // -frames:v: limit number of frames
    // -q:v 2: quality (2 is high quality)
    const fps = 1 / interval;
    const command = `ffmpeg -i "${videoPath}" -vf "fps=${fps}" -frames:v ${maxFrames} -q:v 2 "${framePattern}"`;
    
    await execAsync(command);

    // Read extracted frames
    const frames: ExtractedFrame[] = [];
    for (let i = 1; i <= maxFrames; i++) {
      const framePath = path.join(tmpDir, `frame-${timestamp}-${String(i).padStart(4, '0')}.jpg`);
      
      if (!existsSync(framePath)) {
        break; // No more frames
      }

      const imageBuffer = await import('fs').then(fs => fs.promises.readFile(framePath));
      frames.push({
        frameNumber: i,
        timestamp: (i - 1) * interval,
        imagePath: framePath,
        imageBuffer,
      });
    }

    return frames;
  } catch (error) {
    console.error('Error extracting frames:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const lowerMessage = errorMessage.toLowerCase();
    
    // Categorize FFmpeg errors
    if (lowerMessage.includes('invalid data') || lowerMessage.includes('corrupt')) {
      throw new VideoCorruptionError(errorMessage);
    }
    if (lowerMessage.includes('codec') || lowerMessage.includes('not supported')) {
      // Try to extract codec name from error
      const codecMatch = errorMessage.match(/codec[:\s]+([^\s,]+)/i);
      const codec = codecMatch ? codecMatch[1] : 'unknown';
      throw new VideoCodecError(codec);
    }
    if (lowerMessage.includes('no such file') || lowerMessage.includes('not found')) {
      throw new FrameExtractionError(`Video file not found: ${videoPath}`);
    }
    
    throw new FrameExtractionError(errorMessage);
  }
}

/**
 * Clean up temporary frame files
 */
export async function cleanupFrames(frames: ExtractedFrame[]): Promise<void> {
  for (const frame of frames) {
    try {
      await unlink(frame.imagePath);
    } catch (error) {
      console.warn(`Failed to delete frame ${frame.imagePath}:`, error);
    }
  }
}

/**
 * Get video metadata using ffprobe
 */
export async function getVideoMetadata(videoPath: string): Promise<{
  duration: number;
  width: number;
  height: number;
  frameRate: number;
}> {
  try {
    const command = `ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,duration -of json "${videoPath}"`;
    const { stdout } = await execAsync(command);
    const data = JSON.parse(stdout);
    
    const stream = data.streams[0];
    const [num, den] = stream.r_frame_rate.split('/').map(Number);
    const frameRate = num / den;
    
    return {
      duration: parseFloat(stream.duration) || 0,
      width: stream.width || 0,
      height: stream.height || 0,
      frameRate,
    };
  } catch (error) {
    console.error('Error getting video metadata:', error);
    throw new Error(`Failed to get video metadata: ${error instanceof Error ? error.message : String(error)}`);
  }
}
