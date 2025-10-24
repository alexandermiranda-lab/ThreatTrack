import { randomBytes, createCipheriv, createDecipheriv, scryptSync } from "crypto";
import { promisify } from "util";
import bcrypt from "bcryptjs";

const randomBytesAsync = promisify(randomBytes);

export class SecureFileShareService {
  private readonly ALGORITHM = "aes-256-gcm";
  private readonly IV_LENGTH = 16;
  private readonly AUTH_TAG_LENGTH = 16;
  private readonly SALT_LENGTH = 32;

  /**
   * Get or create a master encryption key from environment
   * In production, this should be stored in a secure key management system
   */
  private getMasterKey(): Buffer {
    const masterKey = process.env.ENCRYPTION_MASTER_KEY || "default-insecure-key-change-in-production";
    return scryptSync(masterKey, "salt", 32);
  }

  /**
   * Generate a random one-time password
   */
  async generateOTP(length: number = 12): Promise<string> {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Removed confusing characters (0, O, I, 1)
    const bytes = await randomBytesAsync(length);
    
    let otp = "";
    for (let i = 0; i < length; i++) {
      otp += chars[bytes[i] % chars.length];
    }
    
    // Format: XXXX-XXXX-XXXX for readability
    return otp.match(/.{1,4}/g)?.join("-") || otp;
  }

  /**
   * Hash the OTP for storage (similar to password hashing)
   */
  async hashOTP(otp: string): Promise<string> {
    // Remove formatting characters before hashing
    const cleanOTP = otp.replace(/[^A-Z0-9]/g, "");
    return bcrypt.hash(cleanOTP, 10);
  }

  /**
   * Verify an OTP against its hash
   */
  async verifyOTP(otp: string, hash: string): Promise<boolean> {
    const cleanOTP = otp.replace(/[^A-Z0-9]/g, "");
    return bcrypt.compare(cleanOTP, hash);
  }

  /**
   * Encrypt a file encryption key with the master key
   * Returns encrypted key that can be stored in the database
   */
  async encryptFileKey(fileKey: Buffer): Promise<string> {
    const masterKey = this.getMasterKey();
    const iv = await randomBytesAsync(this.IV_LENGTH);
    
    const cipher = createCipheriv(this.ALGORITHM, masterKey, iv);
    
    const encrypted = Buffer.concat([
      cipher.update(fileKey),
      cipher.final(),
    ]);
    
    const authTag = cipher.getAuthTag();
    
    // Format: iv:authTag:encryptedKey (all base64 encoded)
    return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
  }

  /**
   * Decrypt a file encryption key
   */
  async decryptFileKey(encryptedKey: string): Promise<Buffer> {
    const masterKey = this.getMasterKey();
    const [ivB64, authTagB64, encryptedB64] = encryptedKey.split(":");
    
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(authTagB64, "base64");
    const encrypted = Buffer.from(encryptedB64, "base64");
    
    const decipher = createDecipheriv(this.ALGORITHM, masterKey, iv);
    decipher.setAuthTag(authTag);
    
    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
  }

  /**
   * Generate a random file encryption key
   */
  async generateFileKey(): Promise<Buffer> {
    return randomBytesAsync(32); // 256-bit key
  }

  /**
   * Encrypt file data
   */
  async encryptFile(data: Buffer, fileKey: Buffer): Promise<{
    encryptedData: Buffer;
    iv: Buffer;
    authTag: Buffer;
  }> {
    const iv = await randomBytesAsync(this.IV_LENGTH);
    const cipher = createCipheriv(this.ALGORITHM, fileKey, iv);
    
    const encryptedData = Buffer.concat([
      cipher.update(data),
      cipher.final(),
    ]);
    
    const authTag = cipher.getAuthTag();
    
    return { encryptedData, iv, authTag };
  }

  /**
   * Decrypt file data
   */
  async decryptFile(
    encryptedData: Buffer,
    fileKey: Buffer,
    iv: Buffer,
    authTag: Buffer
  ): Promise<Buffer> {
    const decipher = createDecipheriv(this.ALGORITHM, fileKey, iv);
    decipher.setAuthTag(authTag);
    
    return Buffer.concat([
      decipher.update(encryptedData),
      decipher.final(),
    ]);
  }

  /**
   * Calculate expiration date for a share (default 24 hours)
   */
  calculateExpirationDate(days: number = 1): Date {
    const expiration = new Date();
    expiration.setDate(expiration.getDate() + days);
    return expiration;
  }
}

export const secureFileShareService = new SecureFileShareService();
