/**
 * Retry utility with exponential backoff for handling transient failures
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  retryableErrors?: Array<new (...args: any[]) => Error>;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: [],
};

/**
 * Check if an error is retryable
 */
function isRetryableError(error: unknown, retryableErrors: Array<new (...args: any[]) => Error>): boolean {
  if (retryableErrors.length === 0) {
    // If no specific retryable errors specified, retry on all errors except non-retryable ones
    const errorMessage = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    
    // Don't retry these permanent failures
    if (errorMessage.includes('invalid api key') || 
        errorMessage.includes('unauthorized') || 
        errorMessage.includes('authentication failed') ||
        errorMessage.includes('not found') ||
        errorMessage.includes('corrupt')) {
      return false;
    }
    
    return true;
  }
  
  // Check if error is one of the specified retryable types
  return retryableErrors.some(ErrorType => error instanceof ErrorType);
}

/**
 * Execute a function with retry logic and exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
  context?: string
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: unknown;
  
  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry if this is the last attempt
      if (attempt === opts.maxRetries) {
        break;
      }
      
      // Check if error is retryable
      if (!isRetryableError(error, opts.retryableErrors)) {
        console.error(`[Retry] ${context || 'Operation'} failed with non-retryable error:`, error);
        throw error;
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(
        opts.initialDelayMs * Math.pow(opts.backoffMultiplier, attempt),
        opts.maxDelayMs
      );
      
      console.warn(
        `[Retry] ${context || 'Operation'} attempt ${attempt + 1}/${opts.maxRetries + 1} failed. ` +
        `Retrying in ${delay}ms...`,
        error instanceof Error ? error.message : error
      );
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  // All retries exhausted
  console.error(`[Retry] ${context || 'Operation'} failed after ${opts.maxRetries + 1} attempts`);
  throw lastError;
}

/**
 * Sleep utility for delays
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
