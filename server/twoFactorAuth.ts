import speakeasy from "speakeasy";
import QRCode from "qrcode";
import { randomBytes } from "crypto";

export class TwoFactorAuthService {
  /**
   * Generate a new 2FA secret and QR code for the user
   */
  async generateSecret(userEmail: string): Promise<{
    secret: string;
    qrCodeDataURL: string;
    backupCodes: string[];
  }> {
    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Threat Analysis (${userEmail})`,
      issuer: "Vehicle Threat Analysis",
      length: 32,
    });

    // Generate QR code
    const qrCodeDataURL = await QRCode.toDataURL(secret.otpauth_url!);

    // Generate 10 backup codes (8 characters each)
    const backupCodes = Array.from({ length: 10 }, () =>
      randomBytes(4).toString("hex").toUpperCase()
    );

    return {
      secret: secret.base32,
      qrCodeDataURL,
      backupCodes,
    };
  }

  /**
   * Verify a TOTP token against a secret
   */
  verifyToken(secret: string, token: string): boolean {
    return speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token,
      window: 2, // Allow 2 time-step windows (60 seconds before/after)
    });
  }

  /**
   * Verify a backup code
   */
  verifyBackupCode(backupCodes: string[], code: string): {
    valid: boolean;
    remainingCodes?: string[];
  } {
    const upperCode = code.toUpperCase().replace(/\s/g, "");
    const index = backupCodes.findIndex((bc) => bc === upperCode);

    if (index === -1) {
      return { valid: false };
    }

    // Remove used backup code
    const remainingCodes = [...backupCodes];
    remainingCodes.splice(index, 1);

    return { valid: true, remainingCodes };
  }

  /**
   * Generate new backup codes
   */
  generateBackupCodes(): string[] {
    return Array.from({ length: 10 }, () =>
      randomBytes(4).toString("hex").toUpperCase()
    );
  }
}

export const twoFactorAuthService = new TwoFactorAuthService();
