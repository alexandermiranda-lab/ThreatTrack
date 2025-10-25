import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface VideoCodecInfo {
  codec: string;
  codecLongName: string;
  resolution: string;
  duration: number;
  frameRate: number;
  browserCompatible: boolean;
  estimatedProcessingTime: string;
  playbackWarning: string | null;
}

/**
 * Detect video codec and metadata using ffprobe
 */
export async function detectVideoCodec(videoPath: string): Promise<VideoCodecInfo> {
  try {
    const { stdout } = await execAsync(
      `ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,codec_long_name,width,height,r_frame_rate,duration -of json "${videoPath}"`
    );

    const probeData = JSON.parse(stdout);
    const stream = probeData.streams?.[0];

    if (!stream) {
      throw new Error('No video stream found');
    }

    const codec = stream.codec_name || 'unknown';
    const codecLongName = stream.codec_long_name || 'Unknown';
    const width = stream.width || 0;
    const height = stream.height || 0;
    const duration = parseFloat(stream.duration) || 0;
    
    // Parse frame rate (e.g., "30/1" -> 30)
    const frameRateParts = (stream.r_frame_rate || '30/1').split('/');
    const frameRate = parseInt(frameRateParts[0]) / parseInt(frameRateParts[1]);

    // Determine browser compatibility
    const browserCompatible = ['h264', 'avc', 'vp8', 'vp9', 'av1'].includes(codec.toLowerCase());
    
    // Estimate processing time (roughly 3-5 seconds per frame analyzed)
    const estimatedFrames = Math.ceil(duration / 2); // Sample every 2 seconds
    const estimatedSeconds = estimatedFrames * 4; // Average 4 seconds per frame
    const estimatedMinutes = Math.ceil(estimatedSeconds / 60);
    
    let estimatedProcessingTime;
    if (estimatedMinutes < 2) {
      estimatedProcessingTime = '1-2 minutes';
    } else if (estimatedMinutes < 5) {
      estimatedProcessingTime = '2-5 minutes';
    } else if (estimatedMinutes < 10) {
      estimatedProcessingTime = '5-10 minutes';
    } else {
      estimatedProcessingTime = `${estimatedMinutes}+ minutes`;
    }

    // Generate playback warning for incompatible codecs
    let playbackWarning = null;
    if (codec.toLowerCase().includes('hevc') || codec.toLowerCase().includes('h265')) {
      playbackWarning = 'H.265/HEVC codec detected. This video will NOT play in your browser due to licensing restrictions, but AI analysis will work perfectly. You can download the video to play in VLC Media Player, or convert to H.264 format for browser playback.';
    } else if (!browserCompatible) {
      playbackWarning = `${codecLongName} codec detected. This codec may not play in all browsers. AI analysis will work, but video playback might fail.`;
    }

    return {
      codec,
      codecLongName,
      resolution: `${width}x${height}`,
      duration,
      frameRate,
      browserCompatible,
      estimatedProcessingTime,
      playbackWarning,
    };
  } catch (error) {
    console.error('Error detecting video codec:', error);
    
    // Return default/fallback info
    return {
      codec: 'unknown',
      codecLongName: 'Unknown',
      resolution: 'Unknown',
      duration: 0,
      frameRate: 30,
      browserCompatible: false,
      estimatedProcessingTime: '5-10 minutes',
      playbackWarning: 'Could not detect video codec. Analysis will proceed, but playback may not work in browser.',
    };
  }
}
