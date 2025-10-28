import crypto from 'crypto';
import { createReadStream } from 'fs';

/**
 * Calculate SHA-256 hash of a file
 * @param filePath Path to the file
 * @returns Promise resolving to hex-encoded SHA-256 hash
 */
export async function calculateFileHash(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = createReadStream(filePath);

    stream.on('data', (data) => {
      hash.update(data);
    });

    stream.on('end', () => {
      resolve(hash.digest('hex'));
    });

    stream.on('error', (error) => {
      reject(error);
    });
  });
}

/**
 * Calculate SHA-256 hash of a buffer
 * @param buffer Buffer containing file data
 * @returns Hex-encoded SHA-256 hash
 */
export function calculateBufferHash(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}
