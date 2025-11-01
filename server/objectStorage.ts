// Reference: javascript_object_storage integration
import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";
import { 
  StorageUploadError, 
  StorageDownloadError, 
  StoragePathError 
} from './errors';
import { withRetry } from './retryUtils';

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

export const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
    Object.setPrototypeOf(this, ObjectNotFoundError.prototype);
  }
}

export class ObjectStorageService {
  constructor() {}

  getPrivateObjectDir(): string {
    const privateDir = process.env.PRIVATE_OBJECT_DIR || "";
    // Remove bucket ID from the path if present
    // PRIVATE_OBJECT_DIR might be "/bucket-id/.private" but we only want ".private"
    const bucketId = this.getBucketId();
    const cleanPath = privateDir.replace(`/${bucketId}`, '').replace(/^\//, '');
    return cleanPath;
  }

  getBucketId(): string {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) {
      throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID is not set");
    }
    return bucketId;
  }

  async uploadFile(buffer: Buffer, filename: string, contentType: string): Promise<string> {
    try {
      const bucketId = this.getBucketId();
      const privateDir = this.getPrivateObjectDir();
      const uniqueId = randomUUID();
      const extension = filename.split('.').pop() || 'mp4';
      const objectPath = `${privateDir}/${uniqueId}.${extension}`;

      const bucket = objectStorageClient.bucket(bucketId);
      const file = bucket.file(objectPath);

      // Wrap upload with retry logic for transient network failures
      await withRetry(
        async () => {
          await file.save(buffer, {
            contentType,
            metadata: {
              originalName: filename,
            },
          });
        },
        {
          maxRetries: 3,
          initialDelayMs: 1000,
          maxDelayMs: 5000,
        },
        `Upload file ${filename} to object storage`
      );

      return `/objects/${objectPath}`;
    } catch (error) {
      console.error('[ObjectStorage] Upload error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new StorageUploadError(filename, errorMessage);
    }
  }

  async getObjectEntityFile(objectPath: string): Promise<File> {
    try {
      const bucketId = this.getBucketId();
      const bucket = objectStorageClient.bucket(bucketId);
      
      console.log('[ObjectStorage] Original path:', objectPath);
      
      // Remove leading /objects/ from path (including double slashes)
      let filePath = objectPath.replace(/^\/objects\/+/, '');
      console.log('[ObjectStorage] After removing /objects/:', filePath);
      
      // Try to find the file - check if it exists as-is first (for old uploads)
      let file = bucket.file(filePath);
      let [exists] = await file.exists();
      
      if (exists) {
        console.log('[ObjectStorage] File found at original path:', filePath);
        return file;
      }
      
      // If not found, try stripping the bucket ID (for new format or corrected paths)
      let cleanPath = filePath.replace(`${bucketId}/`, '').replace(`/${bucketId}/`, '').replace(/^\/+/, '');
      console.log('[ObjectStorage] Trying cleaned path:', cleanPath);
      
      file = bucket.file(cleanPath);
      [exists] = await file.exists();
      
      if (exists) {
        console.log('[ObjectStorage] File found at cleaned path:', cleanPath);
        return file;
      }
      
      console.error('[ObjectStorage] File not found. Tried paths:', filePath, 'and', cleanPath);
      throw new StoragePathError(objectPath);
    } catch (error) {
      if (error instanceof StoragePathError) {
        throw error;
      }
      console.error('[ObjectStorage] Download error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new StorageDownloadError(objectPath, errorMessage);
    }
  }

  downloadObject(file: File, res: Response): void {
    const readStream = file.createReadStream();
    
    readStream.on("error", (error) => {
      console.error("Error downloading object:", error);
      res.status(500).json({ error: "Failed to download object" });
    });

    readStream.pipe(res);
  }

  /**
   * Upload a buffer directly to object storage
   * Returns the public URL path
   */
  async uploadBuffer(
    objectPath: string,
    buffer: Buffer,
    contentType: string
  ): Promise<string> {
    try {
      const bucketId = this.getBucketId();
      const bucket = objectStorageClient.bucket(bucketId);
      const file = bucket.file(objectPath);

      // Wrap upload with retry logic for transient network failures
      await withRetry(
        async () => {
          await file.save(buffer, {
            contentType,
          });
        },
        {
          maxRetries: 3,
          initialDelayMs: 1000,
          maxDelayMs: 5000,
        },
        `Upload buffer to ${objectPath}`
      );

      return `/objects/${objectPath}`;
    } catch (error) {
      console.error('[ObjectStorage] Upload buffer error:', error);
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new StorageUploadError(objectPath, errorMessage);
    }
  }

  /**
   * Generate a signed URL for direct client-to-storage upload
   * This bypasses HTTP upload limits by allowing clients to upload directly to GCS
   * Uses Replit's sidecar service for signing (works in dev and production)
   */
  async generateUploadSignedUrl(
    filename: string,
    contentType: string
  ): Promise<{ signedUrl: string; objectPath: string; publicUrl: string }> {
    const bucketId = this.getBucketId();
    const privateDir = this.getPrivateObjectDir();
    const uniqueId = randomUUID();
    const extension = filename.split('.').pop() || 'mp4';
    const objectPath = `${privateDir}/${uniqueId}.${extension}`;

    // Use Replit's sidecar endpoint for signing URLs
    // This works in both development and production environments
    const signedUrl = await this.signObjectURL({
      bucketName: bucketId,
      objectName: objectPath,
      method: 'PUT',
      ttlSec: 3600, // 1 hour
    });

    return {
      signedUrl,
      objectPath,
      publicUrl: `/objects/${objectPath}`
    };
  }

  /**
   * Sign an object URL using Replit's sidecar service
   * This bypasses the need for service account credentials
   */
  private async signObjectURL({
    bucketName,
    objectName,
    method,
    ttlSec,
  }: {
    bucketName: string;
    objectName: string;
    method: 'GET' | 'PUT' | 'DELETE' | 'HEAD';
    ttlSec: number;
  }): Promise<string> {
    const request = {
      bucket_name: bucketName,
      object_name: objectName,
      method,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
    };
    
    const response = await fetch(
      `${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to sign object URL (HTTP ${response.status}): ${errorText}. Make sure you're running on Replit.`
      );
    }

    const { signed_url: signedURL } = await response.json();
    return signedURL;
  }

  /**
   * Check if a file exists in object storage
   */
  async fileExists(objectPath: string): Promise<boolean> {
    const bucketId = this.getBucketId();
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectPath);
    const [exists] = await file.exists();
    return exists;
  }

  /**
   * Get file metadata from object storage
   */
  async getFileMetadata(objectPath: string): Promise<any> {
    const bucketId = this.getBucketId();
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectPath);
    const [metadata] = await file.getMetadata();
    return metadata;
  }
}

/**
 * Helper function to upload an object
 */
export async function uploadObject(
  objectPath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const service = new ObjectStorageService();
  return service.uploadBuffer(objectPath, buffer, contentType);
}
