/**
 * Custom error classes for video processing
 * Provides user-friendly error messages and categorization
 */

// Base error class
export class VideoProcessingError extends Error {
  public readonly userMessage: string;
  public readonly category: string;
  
  constructor(message: string, userMessage: string, category: string) {
    super(message);
    this.name = this.constructor.name;
    this.userMessage = userMessage;
    this.category = category;
    Error.captureStackTrace(this, this.constructor);
  }
}

// OpenAI API Errors
export class OpenAIRateLimitError extends VideoProcessingError {
  constructor(message: string = 'Rate limit exceeded') {
    super(
      message,
      'AI analysis rate limit exceeded. Please try again in a few minutes.',
      'OPENAI_RATE_LIMIT'
    );
  }
}

export class OpenAITimeoutError extends VideoProcessingError {
  constructor(message: string = 'AI analysis timeout') {
    super(
      message,
      'AI analysis took too long to respond. This may happen with complex video frames. Please try again.',
      'OPENAI_TIMEOUT'
    );
  }
}

export class OpenAIAuthError extends VideoProcessingError {
  constructor(message: string = 'OpenAI authentication failed') {
    super(
      message,
      'AI service authentication failed. Please contact support.',
      'OPENAI_AUTH'
    );
  }
}

export class OpenAIAPIError extends VideoProcessingError {
  constructor(message: string = 'OpenAI API error') {
    super(
      message,
      'AI analysis service error. Please try again later.',
      'OPENAI_API_ERROR'
    );
  }
}

// Object Storage Errors
export class StorageUploadError extends VideoProcessingError {
  constructor(fileName: string, message: string = 'Upload failed') {
    super(
      `Failed to upload ${fileName}: ${message}`,
      `Failed to upload file to storage. Please check your connection and try again.`,
      'STORAGE_UPLOAD'
    );
  }
}

export class StorageDownloadError extends VideoProcessingError {
  constructor(fileName: string, message: string = 'Download failed') {
    super(
      `Failed to download ${fileName}: ${message}`,
      `Failed to download video file from storage. The file may be corrupted or inaccessible.`,
      'STORAGE_DOWNLOAD'
    );
  }
}

export class StoragePathError extends VideoProcessingError {
  constructor(path: string) {
    super(
      `Invalid storage path: ${path}`,
      `Video file not found in storage. The file may have been deleted or moved.`,
      'STORAGE_PATH'
    );
  }
}

// FFmpeg/Video Processing Errors
export class VideoCodecError extends VideoProcessingError {
  constructor(codec: string) {
    super(
      `Unsupported video codec: ${codec}`,
      `Video codec "${codec}" is not supported. Please upload a video in H.264 or H.265 format.`,
      'VIDEO_CODEC'
    );
  }
}

export class VideoCorruptionError extends VideoProcessingError {
  constructor(message: string = 'Video file is corrupted') {
    super(
      message,
      'Video file appears to be corrupted or incomplete. Please re-upload the video.',
      'VIDEO_CORRUPTION'
    );
  }
}

export class FrameExtractionError extends VideoProcessingError {
  constructor(message: string) {
    super(
      `Frame extraction failed: ${message}`,
      'Failed to extract frames from video. The video may be corrupted or in an unsupported format.',
      'FRAME_EXTRACTION'
    );
  }
}

// Memory/Resource Errors
export class OutOfMemoryError extends VideoProcessingError {
  constructor(videoSize: number) {
    const sizeMB = Math.round(videoSize / (1024 * 1024));
    super(
      `Out of memory processing video (${sizeMB}MB)`,
      `Video file is too large (${sizeMB}MB) and exhausted available memory. Please upload a smaller video or compress it first.`,
      'OUT_OF_MEMORY'
    );
  }
}

export class VideoTooLargeError extends VideoProcessingError {
  constructor(videoSize: number, maxSize: number) {
    const sizeMB = Math.round(videoSize / (1024 * 1024));
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    super(
      `Video too large: ${sizeMB}MB (max: ${maxSizeMB}MB)`,
      `Video file (${sizeMB}MB) exceeds maximum size of ${maxSizeMB}MB. Please compress or trim the video.`,
      'VIDEO_TOO_LARGE'
    );
  }
}

// Network Errors
export class NetworkTimeoutError extends VideoProcessingError {
  constructor(service: string) {
    super(
      `Network timeout connecting to ${service}`,
      `Network timeout while processing video. Please check your connection and try again.`,
      'NETWORK_TIMEOUT'
    );
  }
}

// Helper function to categorize unknown errors
export function categorizeError(error: unknown): VideoProcessingError {
  if (error instanceof VideoProcessingError) {
    return error;
  }
  
  const errorMessage = error instanceof Error ? error.message : String(error);
  const lowerMessage = errorMessage.toLowerCase();
  
  // Check for OpenAI errors
  if (lowerMessage.includes('rate limit') || lowerMessage.includes('429')) {
    return new OpenAIRateLimitError(errorMessage);
  }
  if (lowerMessage.includes('timeout') || lowerMessage.includes('timed out')) {
    return new OpenAITimeoutError(errorMessage);
  }
  if (lowerMessage.includes('unauthorized') || lowerMessage.includes('401') || lowerMessage.includes('api key')) {
    return new OpenAIAuthError(errorMessage);
  }
  if (lowerMessage.includes('openai') || lowerMessage.includes('gpt')) {
    return new OpenAIAPIError(errorMessage);
  }
  
  // Check for storage errors
  if (lowerMessage.includes('upload')) {
    return new StorageUploadError('file', errorMessage);
  }
  if (lowerMessage.includes('download') || lowerMessage.includes('not found') || lowerMessage.includes('object')) {
    return new StorageDownloadError('file', errorMessage);
  }
  
  // Check for memory errors
  if (lowerMessage.includes('memory') || lowerMessage.includes('heap')) {
    return new OutOfMemoryError(0);
  }
  
  // Check for codec/video errors
  if (lowerMessage.includes('codec') || lowerMessage.includes('format not supported')) {
    return new VideoCodecError('unknown');
  }
  if (lowerMessage.includes('corrupt') || lowerMessage.includes('invalid')) {
    return new VideoCorruptionError(errorMessage);
  }
  if (lowerMessage.includes('ffmpeg') || lowerMessage.includes('frame')) {
    return new FrameExtractionError(errorMessage);
  }
  
  // Default generic error
  return new VideoProcessingError(
    errorMessage,
    'An unexpected error occurred during video processing. Please try again or contact support if the issue persists.',
    'UNKNOWN'
  );
}
