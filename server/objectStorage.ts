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

  async getObjectEntityUploadURL(): Promise<string> {
    const bucketId = this.getBucketId();
    const privateDir = this.getPrivateObjectDir();
    const objectPath = `${privateDir}/${randomUUID()}`;

    const bucket = objectStorageClient.bucket(bucketId);
    const file = bucket.file(objectPath);

    const [signedUrl] = await file.getSignedUrl({
      version: "v4",
      action: "write",
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
      contentType: "video/*",
    });

    return signedUrl;
  }

  normalizeObjectEntityPath(uploadURL: string): string {
    const url = new URL(uploadURL);
    const bucketId = this.getBucketId();
    const pathMatch = url.pathname.match(new RegExp(`/${bucketId}/(.+)`));
    
    if (!pathMatch) {
      throw new Error("Invalid upload URL format");
    }

    return `/objects/${pathMatch[1].split('?')[0]}`;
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
}
