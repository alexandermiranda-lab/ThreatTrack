// Reference: javascript_object_storage integration
import { Storage, File } from "@google-cloud/storage";
import { Response } from "express";
import { randomUUID } from "crypto";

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
    return process.env.PRIVATE_OBJECT_DIR || "";
  }

  getBucketId(): string {
    const bucketId = process.env.DEFAULT_OBJECT_STORAGE_BUCKET_ID;
    if (!bucketId) {
      throw new Error("DEFAULT_OBJECT_STORAGE_BUCKET_ID is not set");
    }
    return bucketId;
  }

  async uploadFile(buffer: Buffer, filename: string, contentType: string): Promise<string> {
    const bucketId = this.getBucketId();
    const privateDir = this.getPrivateObjectDir();
    const uniqueId = randomUUID();
    const extension = filename.split('.').pop() || 'mp4';
    const objectPath = `${privateDir}/${uniqueId}.${extension}`;

    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectPath);

    await file.save(buffer, {
      contentType,
      metadata: {
        originalName: filename,
      },
    });

    return `/objects/${objectPath}`;
  }

  async getObjectEntityFile(objectPath: string): Promise<File> {
    const bucketId = this.getBucketId();
    const bucket = objectStorageClient.bucket(bucketId);
    
    // Remove leading /objects/ from path
    const filePath = objectPath.replace(/^\/objects\//, '');
    const file = bucket.file(filePath);

    const [exists] = await file.exists();
    if (!exists) {
      throw new ObjectNotFoundError();
    }

    return file;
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
    const bucketId = this.getBucketId();
    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectPath);

    await file.save(buffer, {
      contentType,
    });

    return `/objects/${objectPath}`;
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
