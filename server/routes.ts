// Reference: javascript_object_storage integration - public file uploading
// Reference: javascript_log_in_with_replit integration - Replit Auth
import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { storage } from "./storage";
import { insertVideoAnalysisSchema, insertSubscriptionPlanSchema, insertUserSubscriptionSchema, insertUserPlanOverrideSchema, insertAnalystReviewRequestSchema, updateAnalystReviewRequestSchema, insertInvestigationSchema, updateInvestigationSchema, insertInvestigationAnalysisSchema, insertCommunityCategorySchema, insertCommunityPostSchema, insertCommunityCommentSchema, insertCommunityFlagSchema, type VehicleWithPlates } from "@shared/schema";
import { processVideo } from "./videoProcessor";
import { processVideoWithAI } from "./realVideoProcessor";
import { randomUUID } from "crypto";
import { writeFile, unlink } from "fs/promises";
import path from "path";
import { PDFReportGenerator } from "./pdfReportGenerator";
import { CorrelationPDFReportGenerator } from "./correlationReportGenerator";
import { setupAuth, isAuthenticated, isAdmin } from "./replitAuth";
import { setupLocalAuth, isAuthenticatedLocal, hasRole, isSuperAdmin, isAdministrator, isThreatAnalyst } from "./localAuth";
import { canPerformAction, canDeleteUserObject, canDeleteUser, canDeletePlan, canDeleteThreatType, canDeleteIntelligenceFeature, canAssignRole } from "./permissions";
import { twoFactorAuthService } from "./twoFactorAuth";
import { secureFileShareService } from "./secureFileShare";
import { analyzeCorrelations, generateCorrelationReport } from "./correlationEngine";
import bcrypt from "bcryptjs";
import { logActivity, ActivityActions, EntityTypes, createChangeSnapshot } from "./activityLogger";
import { db } from "./db";
import { sql, eq, desc, and, lte } from "drizzle-orm";
import { users, userSubscriptions, videoAnalyses, detectedVehicles, threatRegistry, auditLogs } from "@shared/schema";
import { z } from "zod";

// Helper function to get the base URL for file sharing
function getBaseUrl(): string {
  // Check for custom domain environment variable first
  if (process.env.APP_DOMAIN) {
    return process.env.APP_DOMAIN;
  }
  
  // In production, use whoisfollowingme.com
  if (process.env.NODE_ENV === 'production') {
    return 'https://whoisfollowingme.com';
  }
  
  // In development, use Replit domain or localhost
  if (process.env.REPLIT_DOMAINS) {
    const domains = process.env.REPLIT_DOMAINS.split(',');
    return `https://${domains[0]}`;
  }
  
  // Fallback to localhost
  return 'http://localhost:5000';
}

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024, // 2GB (files >2GB handled via chunking)
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication (both Replit Auth and Local Auth)
  await setupAuth(app);
  setupLocalAuth(app);
  
  const objectStorageService = new ObjectStorageService();

  // ============================================================================
  // AUTH ROUTES
  // ============================================================================

  // Get current user (supports both Replit Auth and Local Auth)
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      // Check if authenticated via Replit Auth first (OIDC)
      if (req.user?.claims?.sub) {
        const userId = req.user.claims.sub;
        console.log(`Fetching OIDC user with ID: ${userId}`);
        const user = await storage.getUserWithSubscription(userId);
        if (!user) {
          console.error(`OIDC user not found in database: ${userId}`);
          return res.status(404).json({ message: "User not found" });
        }
        return res.json(user);
      }
      
      // Check if authenticated via passport (local auth)
      if (req.isAuthenticated && req.isAuthenticated() && req.user?.id) {
        const user = await storage.getUserWithSubscription(req.user.id);
        if (!user) {
          console.error(`Local auth user not found in database: ${req.user.id}`);
          return res.status(404).json({ message: "User not found" });
        }
        return res.json(user);
      }

      res.status(401).json({ message: "Unauthorized" });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Unified logout endpoint (supports both Replit Auth and Local Auth)
  app.post('/api/logout', (req: any, res) => {
    req.logout((err: any) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }
      // Destroy the session
      req.session.destroy((destroyErr: any) => {
        if (destroyErr) {
          console.error("Session destroy error:", destroyErr);
        }
        res.json({ message: "Logout successful" });
      });
    });
  });

  // Combined authentication middleware (works with both auth methods)
  const isAuthenticatedCombined = (req: any, res: any, next: any) => {
    // Check passport authentication (local)
    if (req.isAuthenticated && req.isAuthenticated()) {
      return next();
    }
    // Check Replit Auth
    if (req.user?.claims?.sub) {
      return next();
    }
    res.status(401).json({ error: "Unauthorized" });
  };

  // Combined admin check
  const isAdminCombined = async (req: any, res: any, next: any) => {
    const user = req.user;
    
    // Check local auth user (has role directly on req.user)
    if (user?.role && (user.role === 'super_admin' || user.role === 'administrator' || user.isAdmin)) {
      return next();
    }
    
    // Check Replit Auth user (has claims.sub, need to fetch from database)
    if (user?.claims?.sub) {
      try {
        const dbUser = await storage.getUser(user.claims.sub);
        if (dbUser && (dbUser.role === 'super_admin' || dbUser.role === 'administrator')) {
          return next();
        }
      } catch (error) {
        console.error('[isAdminCombined] Error checking user role:', error);
      }
    }
    
    res.status(403).json({ error: "Forbidden - Admin access required" });
  };

  // Combined threat analyst or admin check
  const isThreatAnalystOrAdminCombined = async (req: any, res: any, next: any) => {
    const user = req.user;
    
    // Check local auth user
    if (user?.role && (user.role === 'super_admin' || user.role === 'administrator' || user.role === 'threat_analyst' || user.isAdmin)) {
      return next();
    }
    
    // Check Replit Auth user - need to check database for role
    if (req.user?.claims?.sub) {
      try {
        const dbUser = await storage.getUser(req.user.claims.sub);
        if (dbUser && (dbUser.role === 'super_admin' || dbUser.role === 'administrator' || dbUser.role === 'threat_analyst' || dbUser.isAdmin)) {
          return next();
        }
      } catch (error) {
        console.error("Error checking user role:", error);
      }
    }
    
    res.status(403).json({ error: "Forbidden - Threat Analyst or Admin access required" });
  };

  // Community membership check middleware
  const requireApprovedMembership = async (req: any, res: any, next: any) => {
    try {
      // Get user ID
      let userId: string | undefined;
      if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.user?.id) {
        userId = req.user.id;
      }

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Check community membership
      const membership = await storage.getCommunityMembership(userId);
      
      if (!membership || membership.status !== 'approved') {
        return res.status(403).json({ 
          error: "Forbidden - Approved community membership required",
          requiresMembership: true 
        });
      }

      next();
    } catch (error) {
      console.error("Error checking community membership:", error);
      res.status(500).json({ error: "Failed to verify community membership" });
    }
  };

  // Full account check middleware - restricts community accounts from video analysis features
  const requireFullAccount = async (req: any, res: any, next: any) => {
    try {
      // Get user ID
      let userId: string | undefined;
      if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.user?.id) {
        userId = req.user.id;
      }

      if (!userId) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Get user from database
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if account type is 'full'
      if (user.accountType === 'community') {
        return res.status(403).json({ 
          error: "This feature requires a full account. Please upgrade your plan to access video analysis features.",
          requiresUpgrade: true,
          accountType: 'community'
        });
      }

      next();
    } catch (error) {
      console.error("Error checking account type:", error);
      res.status(500).json({ error: "Failed to verify account type" });
    }
  };

  // ============================================================================
  // SUBSCRIPTION PLAN ROUTES (Public)
  // ============================================================================

  // Get all active subscription plans
  app.get("/api/subscription-plans", async (req, res) => {
    try {
      const plans = await storage.getActiveSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching subscription plans:", error);
      res.status(500).json({ error: "Failed to fetch subscription plans" });
    }
  });

  // Get specific subscription plan
  app.get("/api/subscription-plans/:id", async (req, res) => {
    try {
      const plan = await storage.getSubscriptionPlan(req.params.id);
      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }
      res.json(plan);
    } catch (error) {
      console.error("Error fetching subscription plan:", error);
      res.status(500).json({ error: "Failed to fetch subscription plan" });
    }
  });

  // Upgrade community account to full account with subscription
  app.post("/api/account/upgrade", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { planId } = req.body;

      if (!planId) {
        return res.status(400).json({ error: "Plan ID is required" });
      }

      // Get user
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if already a full account
      if (user.accountType === 'full') {
        return res.status(400).json({ error: "Account is already a full account" });
      }

      // Get plan
      const { subscriptionPlans, userSubscriptions, videoUsage } = await import("@shared/schema");
      const [plan] = await db
        .select()
        .from(subscriptionPlans)
        .where(eq(subscriptionPlans.id, planId))
        .limit(1);

      if (!plan) {
        return res.status(404).json({ error: "Plan not found" });
      }

      // Update user account type to 'full'
      await db
        .update(users)
        .set({ accountType: 'full' })
        .where(eq(users.id, userId));

      // Create subscription
      const now = new Date();
      const periodEnd = new Date(now);
      let trialEndsAt = null;
      let isTrialActive = false;
      let trialFeaturesApplied = null;

      if (plan.trialDays && plan.trialDays > 0) {
        trialEndsAt = new Date(now);
        trialEndsAt.setDate(trialEndsAt.getDate() + plan.trialDays);
        isTrialActive = true;
        trialFeaturesApplied = plan.trialFeatures || null;
        periodEnd.setDate(periodEnd.getDate() + plan.trialDays);
      } else {
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      }

      await db.insert(userSubscriptions).values({
        userId: userId,
        planId: plan.id,
        status: "active",
        billingCycle: "monthly",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
        trialEndsAt,
        isTrialActive,
        trialFeaturesApplied,
      });

      // Initialize video usage tracking
      await db.insert(videoUsage).values({
        userId: userId,
        periodStart: now,
        periodEnd: periodEnd,
        videoCount: 0,
      });

      res.json({ 
        message: "Account upgraded successfully",
        accountType: "full",
        plan: {
          id: plan.id,
          name: plan.name,
          displayName: plan.displayName,
        }
      });
    } catch (error) {
      console.error("Error upgrading account:", error);
      res.status(500).json({ error: "Failed to upgrade account" });
    }
  });

  // ============================================================================
  // USER SUBSCRIPTION ROUTES (Authenticated)
  // ============================================================================

  // Get user's current subscription (includes plan overrides for effective limits)
  app.get("/api/user/subscription", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const subscription = await storage.getUserSubscription(userId);
      const planOverride = await storage.getUserPlanOverride(userId);
      
      // Calculate effective limits considering overrides
      const effectiveLimits = subscription ? {
        videoLimit: planOverride?.videoLimitOverride !== null && planOverride?.videoLimitOverride !== undefined
          ? planOverride.videoLimitOverride
          : subscription.plan.videoLimit,
        features: planOverride?.featuresOverride || subscription.plan.features,
        reportingFeatures: planOverride?.reportingFeaturesOverride || null,
      } : null;

      res.json({
        ...subscription,
        planOverride: planOverride || null,
        effectiveLimits,
      });
    } catch (error) {
      console.error("Error fetching user subscription:", error);
      res.status(500).json({ error: "Failed to fetch subscription" });
    }
  });

  // Create/Update user subscription (placeholder for Square integration)
  app.post("/api/user/subscription", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { planId, billingCycle } = req.body;

      if (!planId || !billingCycle) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // TODO: Integrate with Square for payment processing
      // For now, create a subscription directly
      const now = new Date();
      const periodEnd = new Date(now);
      if (billingCycle === 'yearly') {
        periodEnd.setFullYear(periodEnd.getFullYear() + 1);
      } else {
        periodEnd.setMonth(periodEnd.getMonth() + 1);
      }

      const subscription = await storage.createUserSubscription({
        userId,
        planId,
        status: 'active',
        billingCycle,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      });

      res.status(201).json(subscription);
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ error: "Failed to create subscription" });
    }
  });

  // Cancel user subscription
  app.post("/api/user/subscription/cancel", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const subscription = await storage.getUserSubscription(userId);
      
      if (!subscription) {
        return res.status(404).json({ error: "No active subscription found" });
      }

      await storage.cancelUserSubscription(subscription.id);
      res.json({ message: "Subscription will be canceled at the end of the billing period" });
    } catch (error) {
      console.error("Error canceling subscription:", error);
      res.status(500).json({ error: "Failed to cancel subscription" });
    }
  });

  // Get user's video usage
  app.get("/api/user/usage", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const usage = await storage.getCurrentVideoUsage(userId);
      const subscription = await storage.getUserSubscription(userId);
      
      res.json({
        usage: usage || { videoCount: 0 },
        limit: subscription?.plan.videoLimit || 0,
        remaining: subscription 
          ? (subscription.plan.videoLimit === -1 
              ? -1 
              : Math.max(0, subscription.plan.videoLimit - (usage?.videoCount || 0)))
          : 0
      });
    } catch (error) {
      console.error("Error fetching usage:", error);
      res.status(500).json({ error: "Failed to fetch usage" });
    }
  });

  // ============================================================================
  // SECURITY ROUTES (Password & 2FA)
  // ============================================================================

  // Change password (local auth users only)
  app.post("/api/user/change-password", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Current and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters long" });
      }

      const user = await storage.getUser(userId);
      if (!user || !user.passwordHash) {
        return res.status(400).json({ error: "Password change not available for OAuth users" });
      }

      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isValid) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, 10);
      await storage.updateUserPassword(userId, newPasswordHash);

      // Log password change
      await logActivity({
        userId,
        action: ActivityActions.CHANGE_PASSWORD,
        entityType: EntityTypes.USER,
        entityId: userId,
        changes: {
          passwordChanged: true,
          timestamp: new Date().toISOString(),
        },
        req,
      });

      res.json({ message: "Password changed successfully" });
    } catch (error) {
      console.error("Error changing password:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  // Get 2FA status
  app.get("/api/user/2fa/status", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const status = await storage.get2FAStatus(userId);
      
      // Don't send secret to frontend
      res.json({
        enabled: status.enabled,
        hasBackupCodes: status.backupCodes && status.backupCodes.length > 0,
      });
    } catch (error) {
      console.error("Error fetching 2FA status:", error);
      res.status(500).json({ error: "Failed to fetch 2FA status" });
    }
  });

  // Setup 2FA (generate secret and QR code)
  app.post("/api/user/2fa/setup", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const user = await storage.getUser(userId);
      
      if (!user || !user.email) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if 2FA is already enabled
      const status = await storage.get2FAStatus(userId);
      if (status.enabled) {
        return res.status(400).json({ error: "2FA is already enabled" });
      }

      // Generate new secret
      const { secret, qrCodeDataURL, backupCodes } = await twoFactorAuthService.generateSecret(user.email);

      // Save secret (but not enable yet - user must verify first)
      await storage.update2FASecret(userId, secret, false, backupCodes);

      res.json({
        qrCode: qrCodeDataURL,
        secret,
        backupCodes,
      });
    } catch (error) {
      console.error("Error setting up 2FA:", error);
      res.status(500).json({ error: "Failed to setup 2FA" });
    }
  });

  // Enable 2FA (verify token and enable)
  app.post("/api/user/2fa/enable", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: "Verification token is required" });
      }

      // Get current 2FA status
      const status = await storage.get2FAStatus(userId);
      if (status.enabled) {
        return res.status(400).json({ error: "2FA is already enabled" });
      }

      if (!status.secret) {
        return res.status(400).json({ error: "2FA setup not started. Call /api/user/2fa/setup first" });
      }

      // Verify token
      const isValid = twoFactorAuthService.verifyToken(status.secret, token);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid verification token" });
      }

      // Enable 2FA
      await storage.update2FASecret(userId, status.secret, true, status.backupCodes || []);

      // Log 2FA enablement
      await logActivity({
        userId,
        action: ActivityActions.ENABLE_2FA,
        entityType: EntityTypes.USER,
        entityId: userId,
        changes: {
          twoFactorEnabled: true,
          verificationMethod: 'totp',
        },
        req,
      });

      res.json({ message: "2FA enabled successfully" });
    } catch (error) {
      console.error("Error enabling 2FA:", error);
      res.status(500).json({ error: "Failed to enable 2FA" });
    }
  });

  // Disable 2FA (verify current password or token)
  app.post("/api/user/2fa/disable", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { password, token } = req.body;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const status = await storage.get2FAStatus(userId);
      if (!status.enabled) {
        return res.status(400).json({ error: "2FA is not enabled" });
      }

      // Verify either password (for local auth) or token
      if (user.passwordHash && password) {
        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          return res.status(401).json({ error: "Invalid password" });
        }
      } else if (token) {
        const isValid = twoFactorAuthService.verifyToken(status.secret!, token);
        if (!isValid) {
          return res.status(401).json({ error: "Invalid token" });
        }
      } else {
        return res.status(400).json({ error: "Password or token required to disable 2FA" });
      }

      // Disable 2FA
      await storage.update2FASecret(userId, null, false);

      // Log 2FA disablement
      await logActivity({
        userId,
        action: ActivityActions.DISABLE_2FA,
        entityType: EntityTypes.USER,
        entityId: userId,
        changes: {
          twoFactorEnabled: false,
          verificationMethod: user.passwordHash ? 'password' : 'token',
        },
        req,
      });

      res.json({ message: "2FA disabled successfully" });
    } catch (error) {
      console.error("Error disabling 2FA:", error);
      res.status(500).json({ error: "Failed to disable 2FA" });
    }
  });

  // Verify 2FA token (for login)
  app.post("/api/user/2fa/verify", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: "Token is required" });
      }

      const status = await storage.get2FAStatus(userId);
      if (!status.enabled || !status.secret) {
        return res.status(400).json({ error: "2FA is not enabled" });
      }

      // Try verifying as TOTP token first
      let isValid = twoFactorAuthService.verifyToken(status.secret, token);

      // If TOTP fails, try as backup code
      if (!isValid && status.backupCodes && status.backupCodes.length > 0) {
        const result = twoFactorAuthService.verifyBackupCode(status.backupCodes, token);
        if (result.valid && result.remainingCodes) {
          // Update backup codes (remove used one)
          await storage.use2FABackupCode(userId, result.remainingCodes);
          isValid = true;
        }
      }

      if (!isValid) {
        return res.status(401).json({ error: "Invalid token" });
      }

      res.json({ valid: true });
    } catch (error) {
      console.error("Error verifying 2FA token:", error);
      res.status(500).json({ error: "Failed to verify token" });
    }
  });

  // Regenerate backup codes
  app.post("/api/user/2fa/backup-codes/regenerate", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;

      const status = await storage.get2FAStatus(userId);
      if (!status.enabled) {
        return res.status(400).json({ error: "2FA is not enabled" });
      }

      // Generate new backup codes
      const backupCodes = twoFactorAuthService.generateBackupCodes();
      await storage.update2FASecret(userId, status.secret, true, backupCodes);

      res.json({ backupCodes });
    } catch (error) {
      console.error("Error regenerating backup codes:", error);
      res.status(500).json({ error: "Failed to regenerate backup codes" });
    }
  });

  // ============================================================================
  // PASSWORD RESET ROUTES
  // ============================================================================

  // Admin: Reset user password (generate temporary password)
  app.post("/api/admin/users/:userId/reset-password", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const adminId = req.user.id || req.user.claims?.sub;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Generate a temporary password (8-16 random characters)
      const crypto = await import('crypto');
      const tempPassword = crypto.randomBytes(12).toString('base64').slice(0, 16);

      // Hash the temporary password
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      // Update user's password
      await storage.updateUser(userId, { passwordHash: hashedPassword });

      // Log the activity
      await logActivity({
        userId: adminId,
        action: "user.password_reset_by_admin",
        entityType: "user",
        entityId: userId,
        changes: {
          before: { hasPassword: !!user.passwordHash },
          after: { hasPassword: true, temporaryPassword: true }
        },
        req,
      });

      res.json({ 
        message: "Password reset successfully",
        temporaryPassword: tempPassword,
        email: user.email
      });
    } catch (error) {
      console.error("Error resetting user password:", error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });

  // User: Request password reset (public endpoint)
  app.post("/api/auth/request-password-reset", async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      // Find user by email
      const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

      // Always return success to prevent email enumeration
      if (!user) {
        return res.json({ message: "If an account exists with this email, a password reset link has been sent" });
      }

      // Generate secure token
      const crypto = await import('crypto');
      const token = crypto.randomBytes(32).toString('hex');

      // Create reset token (expires in 1 hour)
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      await storage.createPasswordResetToken({
        userId: user.id,
        token,
        expiresAt,
        used: false,
      });

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "user.password_reset_requested",
        entityType: "user",
        entityId: user.id,
        changes: null,
        req,
      });

      // In a real application, you would send an email here
      // For now, we'll return the token in the response (development only)
      // TODO: Integrate email service to send reset link
      
      res.json({ 
        message: "If an account exists with this email, a password reset link has been sent",
        // DEVELOPMENT ONLY - Remove in production
        resetToken: token,
        resetUrl: `/reset-password?token=${token}`
      });
    } catch (error) {
      console.error("Error requesting password reset:", error);
      res.status(500).json({ error: "Failed to process password reset request" });
    }
  });

  // User: Validate reset token
  app.get("/api/auth/validate-reset-token/:token", async (req, res) => {
    try {
      const { token } = req.params;

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(404).json({ error: "Invalid or expired reset token" });
      }

      if (resetToken.used) {
        return res.status(400).json({ error: "This reset token has already been used" });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ error: "This reset token has expired" });
      }

      const user = await storage.getUser(resetToken.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({ 
        valid: true,
        email: user.email
      });
    } catch (error) {
      console.error("Error validating reset token:", error);
      res.status(500).json({ error: "Failed to validate reset token" });
    }
  });

  // User: Reset password with token
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({ error: "Token and new password are required" });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      const resetToken = await storage.getPasswordResetToken(token);

      if (!resetToken) {
        return res.status(404).json({ error: "Invalid or expired reset token" });
      }

      if (resetToken.used) {
        return res.status(400).json({ error: "This reset token has already been used" });
      }

      if (new Date() > resetToken.expiresAt) {
        return res.status(400).json({ error: "This reset token has expired" });
      }

      const user = await storage.getUser(resetToken.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Hash new password
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password
      await storage.updateUser(user.id, { passwordHash: hashedPassword });

      // Mark token as used
      await storage.markPasswordResetTokenAsUsed(token);

      // Log the activity
      await logActivity({
        userId: user.id,
        action: "user.password_reset_completed",
        entityType: "user",
        entityId: user.id,
        changes: {
          before: { hasPassword: !!user.passwordHash },
          after: { hasPassword: true }
        },
        req,
      });

      res.json({ message: "Password reset successfully" });
    } catch (error) {
      console.error("Error resetting password:", error);
      res.status(500).json({ error: "Failed to reset password" });
    }
  });

  // ============================================================================
  // SECURE FILE SHARING ROUTES
  // ============================================================================

  // Create a secure file share with OTP
  app.post("/api/user/file-shares", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { analysisId, fileUrl, fileName, fileType, recipientEmail, expirationDays } = req.body;

      if (!fileUrl || !fileName || !fileType) {
        return res.status(400).json({ error: "File URL, name, and type are required" });
      }

      // Generate OTP and encryption key
      const otp = await secureFileShareService.generateOTP();
      const hashedOTP = await secureFileShareService.hashOTP(otp);
      
      // Generate file encryption key and encrypt it
      const fileKey = await secureFileShareService.generateFileKey();
      const encryptedFileKey = await secureFileShareService.encryptFileKey(fileKey);

      // Calculate expiration (default 24 hours)
      const expiresAt = secureFileShareService.calculateExpirationDate(expirationDays || 1);

      // Create file share record
      const share = await storage.createSecureFileShare({
        userId,
        analysisId: analysisId || null,
        fileUrl,
        fileName,
        fileType,
        encryptionKey: encryptedFileKey,
        oneTimePassword: hashedOTP,
        recipientEmail: recipientEmail || null,
        maxAccess: 1, // One-time access by default
        expiresAt,
        isActive: true,
      });

      // Return share info with OTP (only time it's ever shown)
      const baseUrl = getBaseUrl();
      res.json({
        shareId: share.id,
        otp,
        expiresAt: share.expiresAt,
        shareUrl: `${baseUrl}/share/${share.id}`,
      });
    } catch (error) {
      console.error("Error creating file share:", error);
      res.status(500).json({ error: "Failed to create file share" });
    }
  });

  // Get user's file shares
  app.get("/api/user/file-shares", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const shares = await storage.getUserFileShares(userId);
      
      // Don't send sensitive data
      const sanitizedShares = shares.map(share => ({
        id: share.id,
        fileName: share.fileName,
        fileType: share.fileType,
        recipientEmail: share.recipientEmail,
        accessCount: share.accessCount,
        maxAccess: share.maxAccess,
        expiresAt: share.expiresAt,
        lastAccessedAt: share.lastAccessedAt,
        isActive: share.isActive,
        createdAt: share.createdAt,
      }));

      res.json(sanitizedShares);
    } catch (error) {
      console.error("Error fetching file shares:", error);
      res.status(500).json({ error: "Failed to fetch file shares" });
    }
  });

  // Deactivate a file share
  app.post("/api/user/file-shares/:shareId/deactivate", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { shareId } = req.params;

      const share = await storage.getSecureFileShare(shareId);
      if (!share) {
        return res.status(404).json({ error: "File share not found" });
      }

      if (share.userId !== userId) {
        return res.status(403).json({ error: "Unauthorized" });
      }

      await storage.deactivateFileShare(shareId);
      res.json({ message: "File share deactivated successfully" });
    } catch (error) {
      console.error("Error deactivating file share:", error);
      res.status(500).json({ error: "Failed to deactivate file share" });
    }
  });

  // Access a secure file share (public route - requires OTP)
  app.post("/api/share/:shareId/access", async (req, res) => {
    try {
      const { shareId } = req.params;
      const { otp } = req.body;

      if (!otp) {
        return res.status(400).json({ error: "One-time password is required" });
      }

      const share = await storage.getSecureFileShare(shareId);
      if (!share) {
        return res.status(404).json({ error: "File share not found or expired" });
      }

      // Check if share is still valid
      if (!share.isActive) {
        return res.status(403).json({ error: "This file share has been deactivated" });
      }

      if (new Date() > new Date(share.expiresAt)) {
        return res.status(403).json({ error: "This file share has expired" });
      }

      if (share.accessCount >= share.maxAccess) {
        return res.status(403).json({ error: "This file share has reached its access limit" });
      }

      // Verify OTP
      const isValid = await secureFileShareService.verifyOTP(otp, share.oneTimePassword);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid one-time password" });
      }

      // Increment access count
      const ipAddress = req.ip || req.headers['x-forwarded-for'] || 'unknown';
      await storage.incrementFileShareAccess(shareId, ipAddress as string);

      // Return file information (frontend will handle download)
      res.json({
        fileName: share.fileName,
        fileType: share.fileType,
        fileUrl: share.fileUrl,
        accessCount: share.accessCount + 1,
        maxAccess: share.maxAccess,
      });
    } catch (error) {
      console.error("Error accessing file share:", error);
      res.status(500).json({ error: "Failed to access file share" });
    }
  });

  // ============================================================================
  // ADMIN ROUTES (Admin Only)
  // ============================================================================

  // Get all users (admin only)
  app.get("/api/admin/users", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Update user admin status (admin only)
  app.patch("/api/admin/users/:userId/admin", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const { isAdmin: makeAdmin } = req.body;
      await storage.updateUserAdmin(req.params.userId, makeAdmin);
      res.json({ message: "User admin status updated" });
    } catch (error) {
      console.error("Error updating user admin status:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Update user role (admin only)
  app.patch("/api/admin/users/:userId/role", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Get target user
      const targetUser = await storage.getUser(req.params.userId);
      if (!targetUser) {
        return res.status(404).json({ error: "Target user not found" });
      }

      // Check if current user can modify this user's role
      if (!canDeleteUserObject(currentUser, targetUser)) {
        return res.status(403).json({ 
          error: "Forbidden - Admin cannot modify Super Admin users" 
        });
      }

      const { role } = req.body;
      
      // Validate role is a valid enum value
      const validRoles = ["super_admin", "admin", "threat_analyst", "user"];
      if (!validRoles.includes(role)) {
        console.warn(`[AUDIT] Invalid role assignment attempt by user ${currentUserId}: role="${role}"`);
        return res.status(400).json({ 
          error: "Invalid role. Must be one of: super_admin, admin, threat_analyst, user" 
        });
      }
      
      // Check if current user can assign the requested role
      if (!canAssignRole(currentUser.role, role as any)) {
        console.warn(`[AUDIT] Privilege escalation attempt blocked: user ${currentUserId} (${currentUser.role}) attempted to assign role "${role}" to user ${req.params.userId}`);
        return res.status(403).json({ 
          error: "Forbidden - Admin cannot assign super_admin role" 
        });
      }

      await storage.updateUserRole(req.params.userId, role);
      console.info(`[AUDIT] Role assignment successful: user ${currentUserId} assigned role "${role}" to user ${req.params.userId}`);
      res.json({ message: "User role updated" });
    } catch (error) {
      console.error("Error updating user role:", error);
      res.status(500).json({ error: "Failed to update user role" });
    }
  });

  // Create new user (admin only)
  app.post("/api/admin/users", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const { email, firstName, lastName, role, password } = req.body;

      // Validate required fields
      if (!email || !firstName || !lastName) {
        return res.status(400).json({ error: "Email, first name, and last name are required" });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      // Check if user already exists
      const existingUsers = await storage.getAllUsers();
      if (existingUsers.some(u => u.email === email)) {
        return res.status(400).json({ error: "User with this email already exists" });
      }

      // Get current user to check permissions
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if current user can assign the requested role
      if (role && !canAssignRole(currentUser.role, role as any)) {
        return res.status(403).json({ 
          error: "Forbidden - Admin cannot assign super_admin role" 
        });
      }

      // Hash password if provided, otherwise set to null (user must set password later)
      let passwordHash = null;
      if (password) {
        if (password.length < 8) {
          return res.status(400).json({ error: "Password must be at least 8 characters" });
        }
        const bcrypt = await import("bcryptjs");
        passwordHash = await bcrypt.hash(password, 10);
      }

      const user = await storage.createUser({
        email,
        firstName,
        lastName,
        role: role || 'user',
        passwordHash,
      });

      // Auto-assign Starter subscription to new users
      const starterPlan = (await storage.getAllSubscriptionPlans()).find(p => p.name === 'starter');
      
      if (starterPlan) {
        const now = new Date();
        const periodEnd = new Date(now);
        periodEnd.setDate(periodEnd.getDate() + 30);

        await storage.createUserSubscription({
          userId: user.id,
          planId: starterPlan.id,
          status: 'active',
          billingCycle: 'monthly',
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        });

        await storage.createVideoUsage({
          userId: user.id,
          periodStart: now,
          periodEnd: periodEnd,
          videoCount: 0,
        });
      }

      console.info(`[AUDIT] User created: ${user.id} by admin ${currentUserId}`);
      res.status(201).json(user);
    } catch (error) {
      console.error("Error creating user:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  // Update user details (admin only)
  app.patch("/api/admin/users/:userId", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const { email, firstName, lastName } = req.body;
      const targetUserId = req.params.userId;

      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Get target user
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ error: "Target user not found" });
      }

      // Check if current user can modify this user
      if (!canDeleteUserObject(currentUser, targetUser)) {
        return res.status(403).json({ 
          error: "Forbidden - Admin cannot modify Super Admin users" 
        });
      }

      const updates: Partial<User> = {};
      if (email) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          return res.status(400).json({ error: "Invalid email format" });
        }
        updates.email = email;
      }
      if (firstName) updates.firstName = firstName;
      if (lastName) updates.lastName = lastName;

      await storage.updateUser(targetUserId, updates);
      console.info(`[AUDIT] User updated: ${targetUserId} by admin ${currentUserId}`);
      res.json({ message: "User updated successfully" });
    } catch (error) {
      console.error("Error updating user:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Delete user (admin only)
  app.delete("/api/admin/users/:userId", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const targetUserId = req.params.userId;

      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Get target user
      const targetUser = await storage.getUser(targetUserId);
      if (!targetUser) {
        return res.status(404).json({ error: "Target user not found" });
      }

      // Prevent users from deleting themselves
      if (currentUserId === targetUserId) {
        return res.status(400).json({ error: "Cannot delete your own account" });
      }

      // Check if current user can delete this user
      if (!canDeleteUser(currentUser.role, targetUser.role)) {
        return res.status(403).json({ 
          error: "Forbidden - Admin cannot delete Super Admin users" 
        });
      }

      await storage.deleteUser(targetUserId);
      console.info(`[AUDIT] User deleted: ${targetUserId} by admin ${currentUserId}`);
      res.json({ message: "User deleted successfully" });
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Get all subscriptions (admin only)
  app.get("/api/admin/subscriptions", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const subscriptions = await storage.getAllUserSubscriptions();
      res.json(subscriptions);
    } catch (error) {
      console.error("Error fetching subscriptions:", error);
      res.status(500).json({ error: "Failed to fetch subscriptions" });
    }
  });

  // Get all subscription plans (admin only - includes inactive)
  app.get("/api/admin/plans", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const plans = await storage.getAllSubscriptionPlans();
      res.json(plans);
    } catch (error) {
      console.error("Error fetching plans:", error);
      res.status(500).json({ error: "Failed to fetch plans" });
    }
  });

  // Create subscription plan (admin only)
  app.post("/api/admin/plans", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const validation = insertSubscriptionPlanSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }

      const plan = await storage.createSubscriptionPlan(validation.data);
      res.status(201).json(plan);
    } catch (error) {
      console.error("Error creating plan:", error);
      res.status(500).json({ error: "Failed to create plan" });
    }
  });

  // Update subscription plan (admin only)
  app.patch("/api/admin/plans/:id", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.updateSubscriptionPlan(req.params.id, req.body);
      res.json({ message: "Plan updated successfully" });
    } catch (error) {
      console.error("Error updating plan:", error);
      res.status(500).json({ error: "Failed to update plan" });
    }
  });

  // Delete subscription plan (admin only)
  app.delete("/api/admin/plans/:id", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if user has permission to delete subscription plans
      if (!canDeletePlan(currentUser)) {
        return res.status(403).json({ 
          error: "Forbidden - Only Super Admin can delete subscription plans" 
        });
      }

      await storage.deleteSubscriptionPlan(req.params.id);
      res.json({ message: "Plan deleted successfully" });
    } catch (error) {
      console.error("Error deleting plan:", error);
      res.status(500).json({ error: "Failed to delete plan" });
    }
  });

  // Process expired trials (admin only or system cron)
  app.post("/api/admin/process-trial-expirations", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const now = new Date();
      
      // Find all subscriptions with active trials that have expired
      const expiredTrials = await db
        .select()
        .from(userSubscriptions)
        .where(
          and(
            eq(userSubscriptions.isTrialActive, true),
            lte(userSubscriptions.trialEndsAt, now)
          )
        );

      let processedCount = 0;
      const errors: string[] = [];

      // Process each expired trial
      for (const subscription of expiredTrials) {
        try {
          // Update subscription to deactivate trial
          await db
            .update(userSubscriptions)
            .set({
              isTrialActive: false,
              trialFeaturesApplied: null,
              // Set next billing period to 1 month from now
              currentPeriodStart: now,
              currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days
              updatedAt: now,
            })
            .where(eq(userSubscriptions.id, subscription.id));

          processedCount++;
        } catch (error) {
          console.error(`Error processing trial expiration for subscription ${subscription.id}:`, error);
          errors.push(`Subscription ${subscription.id}: ${error}`);
        }
      }

      res.json({
        message: "Trial expirations processed",
        totalExpired: expiredTrials.length,
        processed: processedCount,
        errors: errors.length > 0 ? errors : undefined,
      });
    } catch (error) {
      console.error("Error processing trial expirations:", error);
      res.status(500).json({ error: "Failed to process trial expirations" });
    }
  });

  // ============================================================================
  // USER PLAN OVERRIDES ROUTES (Admin Only)
  // ============================================================================

  // Get all user plan overrides
  app.get("/api/admin/user-plan-overrides", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const overrides = await storage.getAllUserPlanOverrides();
      res.json(overrides);
    } catch (error) {
      console.error("Error fetching user plan overrides:", error);
      res.status(500).json({ error: "Failed to fetch user plan overrides" });
    }
  });

  // Get user plan override for specific user
  app.get("/api/admin/user-plan-overrides/:userId", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const override = await storage.getUserPlanOverride(req.params.userId);
      res.json(override || null);
    } catch (error) {
      console.error("Error fetching user plan override:", error);
      res.status(500).json({ error: "Failed to fetch user plan override" });
    }
  });

  // Create or update user plan override
  app.post("/api/admin/user-plan-overrides", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      console.log("=== POST /api/admin/user-plan-overrides ===");
      console.log("Request body:", JSON.stringify(req.body, null, 2));
      
      const validation = insertUserPlanOverrideSchema.safeParse(req.body);
      if (!validation.success) {
        console.log("Validation failed:", validation.error);
        return res.status(400).json({ error: validation.error });
      }

      console.log("Validation passed, data:", JSON.stringify(validation.data, null, 2));

      // Get the admin user ID from request
      const adminUserId = req.user?.id || req.user?.claims?.sub;

      // Check if override already exists
      const existing = await storage.getUserPlanOverride(validation.data.userId);
      
      if (existing) {
        // Update existing override
        await storage.updateUserPlanOverride(validation.data.userId, {
          ...validation.data,
          createdBy: adminUserId,
        });
        const updated = await storage.getUserPlanOverride(validation.data.userId);
        res.json(updated);
      } else {
        // Create new override
        const override = await storage.createUserPlanOverride({
          ...validation.data,
          createdBy: adminUserId,
        });
        res.status(201).json(override);
      }
    } catch (error) {
      console.error("Error creating/updating user plan override:", error);
      res.status(500).json({ error: "Failed to create/update user plan override" });
    }
  });

  // Bulk create/update user plan overrides
  app.post("/api/admin/user-plan-overrides/bulk", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const { userIds, override } = req.body;
      
      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ error: "userIds must be a non-empty array" });
      }

      // Get the admin user ID from request
      const adminUserId = req.user?.id || req.user?.claims?.sub;

      // Process each user
      const results = [];
      for (const userId of userIds) {
        const existing = await storage.getUserPlanOverride(userId);
        
        if (existing) {
          // Update existing
          await storage.updateUserPlanOverride(userId, {
            videoLimitOverride: override.videoLimitOverride,
            featuresOverride: override.featuresOverride,
            reportingFeaturesOverride: override.reportingFeaturesOverride,
            notes: override.notes,
            createdBy: adminUserId,
          });
          const updated = await storage.getUserPlanOverride(userId);
          results.push(updated);
        } else {
          // Create new
          const newOverride = await storage.createUserPlanOverride({
            userId,
            videoLimitOverride: override.videoLimitOverride,
            featuresOverride: override.featuresOverride,
            reportingFeaturesOverride: override.reportingFeaturesOverride,
            notes: override.notes,
            createdBy: adminUserId,
          });
          results.push(newOverride);
        }
      }

      res.json({ 
        message: `Successfully updated ${results.length} user(s)`,
        overrides: results 
      });
    } catch (error) {
      console.error("Error bulk creating/updating user plan overrides:", error);
      res.status(500).json({ error: "Failed to bulk create/update user plan overrides" });
    }
  });

  // Delete user plan override (revert to plan defaults)
  app.delete("/api/admin/user-plan-overrides/:userId", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.deleteUserPlanOverride(req.params.userId);
      res.json({ message: "User plan override deleted successfully" });
    } catch (error) {
      console.error("Error deleting user plan override:", error);
      res.status(500).json({ error: "Failed to delete user plan override" });
    }
  });

  // ============================================================================
  // ANALYST REVIEW REQUEST ROUTES
  // ============================================================================

  // Create analyst review request (authenticated users can request help)
  app.post("/api/analyst-review-requests", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = insertAnalystReviewRequestSchema.safeParse({
        ...req.body,
        requestedBy: currentUserId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }

      const request = await storage.createAnalystReviewRequest(validation.data);
      res.status(201).json(request);
    } catch (error) {
      console.error("Error creating analyst review request:", error);
      res.status(500).json({ error: "Failed to create analyst review request" });
    }
  });

  // Get analyst review requests for current user
  app.get("/api/analyst-review-requests/my-requests", isAuthenticatedCombined, async (req: any, res) => {
    try {
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const requests = await storage.getAnalystReviewRequestsByUser(currentUserId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching user review requests:", error);
      res.status(500).json({ error: "Failed to fetch review requests" });
    }
  });

  // Get all analyst review requests (threat analyst or admin only)
  app.get("/api/analyst-review-requests", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req, res) => {
    try {
      const requests = await storage.getAllAnalystReviewRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching analyst review requests:", error);
      res.status(500).json({ error: "Failed to fetch analyst review requests" });
    }
  });

  // Get analyst review requests assigned to current analyst
  app.get("/api/analyst-review-requests/assigned-to-me", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req: any, res) => {
    try {
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const requests = await storage.getAnalystReviewRequestsByAnalyst(currentUserId);
      res.json(requests);
    } catch (error) {
      console.error("Error fetching assigned review requests:", error);
      res.status(500).json({ error: "Failed to fetch assigned review requests" });
    }
  });

  // Get specific analyst review request
  app.get("/api/analyst-review-requests/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const request = await storage.getAnalystReviewRequest(req.params.id);
      
      if (!request) {
        return res.status(404).json({ error: "Review request not found" });
      }

      // Check permissions: user can view their own requests, analysts/admins can view all
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      const isOwner = request.requestedBy === currentUserId;
      const isAnalystOrAdmin = currentUser && (
        currentUser.role === "super_admin" || 
        currentUser.role === "admin" || 
        currentUser.role === "threat_analyst"
      );

      if (!isOwner && !isAnalystOrAdmin) {
        return res.status(403).json({ error: "Forbidden - You can only view your own requests" });
      }

      res.json(request);
    } catch (error) {
      console.error("Error fetching analyst review request:", error);
      res.status(500).json({ error: "Failed to fetch review request" });
    }
  });

  // Update analyst review request (threat analyst or admin only)
  app.patch("/api/analyst-review-requests/:id", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req, res) => {
    try {
      const validation = updateAnalystReviewRequestSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }

      await storage.updateAnalystReviewRequest(req.params.id, validation.data);
      res.json({ message: "Review request updated successfully" });
    } catch (error) {
      console.error("Error updating analyst review request:", error);
      res.status(500).json({ error: "Failed to update review request" });
    }
  });

  // Assign analyst to review request (admin only)
  app.post("/api/analyst-review-requests/:id/assign", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const { analystId } = req.body;
      
      if (!analystId) {
        return res.status(400).json({ error: "analystId is required" });
      }

      // Verify the analyst exists and has the correct role
      const analyst = await storage.getUser(analystId);
      if (!analyst) {
        return res.status(404).json({ error: "Analyst not found" });
      }

      if (analyst.role !== "threat_analyst" && analyst.role !== "admin" && analyst.role !== "super_admin") {
        return res.status(400).json({ error: "User is not a threat analyst or admin" });
      }

      await storage.assignAnalystToRequest(req.params.id, analystId);
      res.json({ message: "Analyst assigned successfully" });
    } catch (error) {
      console.error("Error assigning analyst:", error);
      res.status(500).json({ error: "Failed to assign analyst" });
    }
  });

  // Delete analyst review request (super admin only)
  app.delete("/api/analyst-review-requests/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser || currentUser.role !== "super_admin") {
        return res.status(403).json({ 
          error: "Forbidden - Only Super Admin can delete analyst review requests" 
        });
      }

      await storage.deleteAnalystReviewRequest(req.params.id);
      res.json({ message: "Review request deleted successfully" });
    } catch (error) {
      console.error("Error deleting analyst review request:", error);
      res.status(500).json({ error: "Failed to delete review request" });
    }
  });

  // ============================================================================
  // USER ANALYSIS SHARING ROUTES
  // ============================================================================

  // Search users (for sharing)
  app.get("/api/users/search", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { q } = req.query;
      
      if (!q || typeof q !== 'string' || q.trim().length < 2) {
        return res.status(400).json({ error: "Search query must be at least 2 characters" });
      }

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const allUsers = await storage.getAllUsers();
      const searchQuery = q.toLowerCase();
      
      // Filter users by email or name, exclude current user
      const filteredUsers = allUsers
        .filter(user => {
          if (user.id === currentUserId) return false;
          const email = user.email?.toLowerCase() || '';
          const firstName = user.firstName?.toLowerCase() || '';
          const lastName = user.lastName?.toLowerCase() || '';
          const fullName = `${firstName} ${lastName}`.trim();
          
          return email.includes(searchQuery) || 
                 firstName.includes(searchQuery) || 
                 lastName.includes(searchQuery) ||
                 fullName.includes(searchQuery);
        })
        .slice(0, 20) // Limit to 20 results
        .map(user => ({
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          profileImageUrl: user.profileImageUrl,
        }));
      
      res.json(filteredUsers);
    } catch (error) {
      console.error("Error searching users:", error);
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  // Create analysis share
  app.post("/api/analyses/:id/share", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { sharedWithId, accessLevel, expiresAt } = req.body;
      const analysisId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "You can only share your own analyses" });
      }

      // Validate shared user exists
      const sharedUser = await storage.getUser(sharedWithId);
      if (!sharedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if already shared
      const existingShare = await storage.checkUserAnalysisAccess(analysisId, sharedWithId);
      if (existingShare && !existingShare.revokedAt) {
        return res.status(400).json({ error: "Analysis already shared with this user" });
      }

      const share = await storage.createUserAnalysisShare({
        analysisId,
        ownerId: currentUserId,
        sharedWithId,
        accessLevel: accessLevel || 'view_basic',
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      });

      res.json(share);
    } catch (error) {
      console.error("Error creating share:", error);
      res.status(500).json({ error: "Failed to create share" });
    }
  });

  // Get shares for an analysis (owner only)
  app.get("/api/analyses/:id/shares", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const analysisId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "You can only view shares for your own analyses" });
      }

      const shares = await storage.getUserAnalysisSharesByAnalysisId(analysisId);
      
      // Fetch user details for each share
      const sharesWithUsers = await Promise.all(
        shares.map(async (share) => {
          const sharedWith = await storage.getUser(share.sharedWithId);
          return {
            ...share,
            sharedWith: sharedWith ? {
              id: sharedWith.id,
              email: sharedWith.email,
              firstName: sharedWith.firstName,
              lastName: sharedWith.lastName,
              profileImageUrl: sharedWith.profileImageUrl,
            } : null,
          };
        })
      );

      res.json(sharesWithUsers);
    } catch (error) {
      console.error("Error fetching shares:", error);
      res.status(500).json({ error: "Failed to fetch shares" });
    }
  });

  // Get analyses shared with current user
  app.get("/api/analyses/shared-with-me", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const sharedAnalyses = await storage.getAnalysesSharedWithUser(currentUserId);
      
      // Filter out expired and revoked shares
      const activeShares = sharedAnalyses.filter(share => {
        if (share.revokedAt) return false;
        if (share.expiresAt && new Date(share.expiresAt) < new Date()) return false;
        return true;
      });

      res.json(activeShares);
    } catch (error) {
      console.error("Error fetching shared analyses:", error);
      res.status(500).json({ error: "Failed to fetch shared analyses" });
    }
  });

  // Update analysis share
  app.patch("/api/analyses/:id/share/:shareId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { shareId } = req.params;
      const { accessLevel, expiresAt } = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify share exists and user owns it
      const share = await storage.getUserAnalysisShare(shareId);
      if (!share) {
        return res.status(404).json({ error: "Share not found" });
      }

      if (share.ownerId !== currentUserId) {
        return res.status(403).json({ error: "You can only update your own shares" });
      }

      await storage.updateUserAnalysisShare(shareId, {
        accessLevel,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      });

      res.json({ message: "Share updated successfully" });
    } catch (error) {
      console.error("Error updating share:", error);
      res.status(500).json({ error: "Failed to update share" });
    }
  });

  // Revoke/delete analysis share
  app.delete("/api/analyses/:id/share/:shareId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { shareId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify share exists and user owns it
      const share = await storage.getUserAnalysisShare(shareId);
      if (!share) {
        return res.status(404).json({ error: "Share not found" });
      }

      if (share.ownerId !== currentUserId) {
        return res.status(403).json({ error: "You can only delete your own shares" });
      }

      await storage.revokeUserAnalysisShare(shareId);
      res.json({ message: "Share revoked successfully" });
    } catch (error) {
      console.error("Error revoking share:", error);
      res.status(500).json({ error: "Failed to revoke share" });
    }
  });

  // Get all video analyses (admin only)
  app.get("/api/admin/video-analyses", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const analyses = await storage.getAllVideoAnalyses();
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching analyses:", error);
      res.status(500).json({ error: "Failed to fetch analyses" });
    }
  });

  // ============================================================================
  // INVESTIGATION ROUTES
  // ============================================================================

  // Create investigation
  app.post("/api/investigations", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = insertInvestigationSchema.safeParse({
        ...req.body,
        userId: currentUserId,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          error: "Invalid investigation data",
          details: validation.error.issues 
        });
      }

      const investigation = await storage.createInvestigation(validation.data);
      res.status(201).json(investigation);
    } catch (error) {
      console.error("Error creating investigation:", error);
      res.status(500).json({ error: "Failed to create investigation" });
    }
  });

  // Get user's investigations
  app.get("/api/investigations", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const investigations = await storage.getUserInvestigations(currentUserId);
      res.json(investigations);
    } catch (error) {
      console.error("Error fetching investigations:", error);
      res.status(500).json({ error: "Failed to fetch investigations" });
    }
  });

  // Get investigation with analyses
  app.get("/api/investigations/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const investigation = await storage.getInvestigationWithAnalyses(req.params.id);
      
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }

      // Verify user owns this investigation
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      res.json(investigation);
    } catch (error) {
      console.error("Error fetching investigation:", error);
      res.status(500).json({ error: "Failed to fetch investigation" });
    }
  });

  // Update investigation
  app.patch("/api/investigations/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const investigation = await storage.getInvestigation(req.params.id);
      
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }

      // Verify user owns this investigation
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const validation = updateInvestigationSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Invalid update data",
          details: validation.error.issues 
        });
      }

      await storage.updateInvestigation(req.params.id, validation.data);
      res.json({ message: "Investigation updated successfully" });
    } catch (error) {
      console.error("Error updating investigation:", error);
      res.status(500).json({ error: "Failed to update investigation" });
    }
  });

  // Close investigation
  app.post("/api/investigations/:id/close", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const investigation = await storage.getInvestigation(req.params.id);
      
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }

      // Verify user owns this investigation
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.closeInvestigation(req.params.id);
      res.json({ message: "Investigation closed successfully" });
    } catch (error) {
      console.error("Error closing investigation:", error);
      res.status(500).json({ error: "Failed to close investigation" });
    }
  });

  // Delete investigation
  app.delete("/api/investigations/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const investigation = await storage.getInvestigation(req.params.id);
      
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }

      // Verify user owns this investigation
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteInvestigation(req.params.id);
      res.json({ message: "Investigation deleted successfully" });
    } catch (error) {
      console.error("Error deleting investigation:", error);
      res.status(500).json({ error: "Failed to delete investigation" });
    }
  });

  // Add analysis to investigation
  app.post("/api/investigations/:id/analyses", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { analysisId } = req.body;
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "You can only add your own analyses" });
      }

      const validation = insertInvestigationAnalysisSchema.safeParse({
        investigationId,
        analysisId,
      });

      if (!validation.success) {
        return res.status(400).json({ 
          error: "Invalid data",
          details: validation.error.issues 
        });
      }

      const result = await storage.addAnalysisToInvestigation(validation.data);
      res.status(201).json(result);
    } catch (error) {
      console.error("Error adding analysis to investigation:", error);
      res.status(500).json({ error: "Failed to add analysis" });
    }
  });

  // Remove analysis from investigation
  app.delete("/api/investigations/:id/analyses/:analysisLinkId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id: investigationId, analysisLinkId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.removeAnalysisFromInvestigation(analysisLinkId);
      res.json({ message: "Analysis removed from investigation" });
    } catch (error) {
      console.error("Error removing analysis from investigation:", error);
      res.status(500).json({ error: "Failed to remove analysis" });
    }
  });

  // Investigation Evidence
  app.post("/api/investigations/:id/evidence", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;
      const evidenceData = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const evidence = await storage.createInvestigationEvidence({
        ...evidenceData,
        investigationId,
        addedBy: currentUserId,
      });

      res.status(201).json(evidence);
    } catch (error) {
      console.error("Error creating evidence:", error);
      res.status(500).json({ error: "Failed to create evidence" });
    }
  });

  app.get("/api/investigations/:id/evidence", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const evidence = await storage.getInvestigationEvidence(investigationId);
      res.json(evidence);
    } catch (error) {
      console.error("Error fetching evidence:", error);
      res.status(500).json({ error: "Failed to fetch evidence" });
    }
  });

  app.patch("/api/investigations/evidence/:evidenceId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { evidenceId } = req.params;
      const updates = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify evidence exists
      const evidence = await storage.getEvidenceById(evidenceId);
      if (!evidence) {
        return res.status(404).json({ error: "Evidence not found" });
      }

      // Verify user owns the investigation
      const investigation = await storage.getInvestigation(evidence.investigationId);
      if (!investigation || investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.updateInvestigationEvidence(evidenceId, updates);
      res.json({ message: "Evidence updated successfully" });
    } catch (error) {
      console.error("Error updating evidence:", error);
      res.status(500).json({ error: "Failed to update evidence" });
    }
  });

  app.delete("/api/investigations/evidence/:evidenceId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { evidenceId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify evidence exists
      const evidence = await storage.getEvidenceById(evidenceId);
      if (!evidence) {
        return res.status(404).json({ error: "Evidence not found" });
      }

      // Verify user owns the investigation
      const investigation = await storage.getInvestigation(evidence.investigationId);
      if (!investigation || investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteInvestigationEvidence(evidenceId);
      res.json({ message: "Evidence deleted successfully" });
    } catch (error) {
      console.error("Error deleting evidence:", error);
      res.status(500).json({ error: "Failed to delete evidence" });
    }
  });

  // Investigation Templates
  app.get("/api/investigation-templates", isAuthenticatedCombined, async (req, res) => {
    try {
      const templates = await storage.getPublicInvestigationTemplates();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching templates:", error);
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.get("/api/investigation-templates/:id", isAuthenticatedCombined, async (req, res) => {
    try {
      const { id } = req.params;
      const template = await storage.getInvestigationTemplate(id);
      
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }

      res.json(template);
    } catch (error) {
      console.error("Error fetching template:", error);
      res.status(500).json({ error: "Failed to fetch template" });
    }
  });

  app.post("/api/investigation-templates", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const templateData = req.body;
      const template = await storage.createInvestigationTemplate({
        ...templateData,
        createdBy: currentUserId,
      });

      res.status(201).json(template);
    } catch (error) {
      console.error("Error creating template:", error);
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  // Apply template to investigation
  app.post("/api/investigations/:investigationId/apply-template/:templateId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { investigationId, templateId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get template
      const template = await storage.getInvestigationTemplate(templateId);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }

      // Get existing phases count for proper ordering
      const existingPhases = await storage.getInvestigationPhases(investigationId);
      let nextOrder = existingPhases.length + 1;

      // Create phases from template
      const createdPhases = [];
      const defaultPhases = template.defaultPhases as Array<{ name: string; description: string; tasks: string[] }>;
      for (const phaseTemplate of defaultPhases) {
        const phase = await storage.createInvestigationPhase({
          investigationId,
          name: phaseTemplate.name,
          description: phaseTemplate.description,
          order: nextOrder++,
          tasks: phaseTemplate.tasks.map((task: string, index: number) => ({
            id: `task-${Date.now()}-${index}`,
            description: task,
            completed: false
          }))
        });
        createdPhases.push(phase);
      }

      // Create tactics from template
      const createdTactics = [];
      const defaultTactics = template.defaultTactics as Array<{ name: string; category: string; description: string }>;
      for (const tacticTemplate of defaultTactics) {
        const tactic = await storage.createInvestigationTactic({
          investigationId,
          name: tacticTemplate.name,
          category: tacticTemplate.category,
          description: tacticTemplate.description
        });
        createdTactics.push(tactic);
      }

      res.json({
        message: "Template applied successfully",
        phases: createdPhases,
        tactics: createdTactics
      });
    } catch (error) {
      console.error("Error applying template:", error);
      res.status(500).json({ error: "Failed to apply template" });
    }
  });

  // Investigation Phases
  app.post("/api/investigations/:id/phases", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;
      const phaseData = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const phase = await storage.createInvestigationPhase({
        ...phaseData,
        investigationId,
      });

      res.status(201).json(phase);
    } catch (error) {
      console.error("Error creating phase:", error);
      res.status(500).json({ error: "Failed to create phase" });
    }
  });

  app.get("/api/investigations/:id/phases", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const phases = await storage.getInvestigationPhases(investigationId);
      res.json(phases);
    } catch (error) {
      console.error("Error fetching phases:", error);
      res.status(500).json({ error: "Failed to fetch phases" });
    }
  });

  app.patch("/api/investigations/phases/:phaseId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { phaseId } = req.params;
      const updates = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify phase exists
      const phase = await storage.getPhaseById(phaseId);
      if (!phase) {
        return res.status(404).json({ error: "Phase not found" });
      }

      // Verify user owns the investigation
      const investigation = await storage.getInvestigation(phase.investigationId);
      if (!investigation || investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.updateInvestigationPhase(phaseId, updates);
      res.json({ message: "Phase updated successfully" });
    } catch (error) {
      console.error("Error updating phase:", error);
      res.status(500).json({ error: "Failed to update phase" });
    }
  });

  app.delete("/api/investigations/phases/:phaseId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { phaseId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify phase exists
      const phase = await storage.getPhaseById(phaseId);
      if (!phase) {
        return res.status(404).json({ error: "Phase not found" });
      }

      // Verify user owns the investigation
      const investigation = await storage.getInvestigation(phase.investigationId);
      if (!investigation || investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteInvestigationPhase(phaseId);
      res.json({ message: "Phase deleted successfully" });
    } catch (error) {
      console.error("Error deleting phase:", error);
      res.status(500).json({ error: "Failed to delete phase" });
    }
  });

  // Investigation Tactics
  app.post("/api/investigations/:id/tactics", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;
      const tacticData = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const tactic = await storage.createInvestigationTactic({
        ...tacticData,
        investigationId,
      });

      res.status(201).json(tactic);
    } catch (error) {
      console.error("Error creating tactic:", error);
      res.status(500).json({ error: "Failed to create tactic" });
    }
  });

  app.get("/api/investigations/:id/tactics", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const tactics = await storage.getInvestigationTactics(investigationId);
      res.json(tactics);
    } catch (error) {
      console.error("Error fetching tactics:", error);
      res.status(500).json({ error: "Failed to fetch tactics" });
    }
  });

  app.delete("/api/investigations/tactics/:tacticId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { tacticId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify tactic exists
      const tactic = await storage.getTacticById(tacticId);
      if (!tactic) {
        return res.status(404).json({ error: "Tactic not found" });
      }

      // Verify user owns the investigation
      const investigation = await storage.getInvestigation(tactic.investigationId);
      if (!investigation || investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.deleteInvestigationTactic(tacticId);
      res.json({ message: "Tactic deleted successfully" });
    } catch (error) {
      console.error("Error deleting tactic:", error);
      res.status(500).json({ error: "Failed to delete tactic" });
    }
  });

  // ============================================================================
  // CROSS-ANALYSIS CORRELATION ROUTES
  // ============================================================================

  // Run correlation analysis on an investigation
  app.post("/api/investigations/:id/correlate", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigationWithAnalyses(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get all analysis IDs from the investigation
      const analysisIds = investigation.analyses?.map((a: any) => a.analysisId) || [];

      if (analysisIds.length < 2) {
        return res.status(400).json({ 
          error: "At least 2 analyses are required for correlation analysis" 
        });
      }

      // Run correlation analysis
      const result = await analyzeCorrelations({
        analysisIds,
        investigationId,
        userId: currentUserId,
      });

      // Generate AI report
      const report = await generateCorrelationReport(result.correlations);

      res.json({
        ...result,
        report,
      });
    } catch (error: any) {
      console.error("Error running correlation analysis:", error);
      res.status(500).json({ error: error.message || "Failed to run correlation analysis" });
    }
  });

  // Get correlations for an investigation
  app.get("/api/investigations/:id/correlations", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get correlations from database
      const correlations = await storage.getInvestigationCorrelations(investigationId);

      res.json(correlations);
    } catch (error: any) {
      console.error("Error fetching correlations:", error);
      res.status(500).json({ error: error.message || "Failed to fetch correlations" });
    }
  });

  // Generate PDF report for correlation analysis
  app.get("/api/investigations/:id/correlations/report", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const investigationId = req.params.id;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get correlations with full analysis details
      const correlations = await storage.getInvestigationCorrelations(investigationId);

      if (correlations.length === 0) {
        return res.status(404).json({ error: "No correlations found for this investigation" });
      }

      // Get all analyses for this investigation to include in the report
      const investigationWithAnalyses = await storage.getInvestigationWithAnalyses(investigationId);
      const analysisIds = investigationWithAnalyses?.analyses?.map((a: any) => a.analysisId) || [];
      
      // Fetch full analysis details for each
      const analysesPromises = analysisIds.map((id: string) => storage.getVideoAnalysis(id));
      const analyses = await Promise.all(analysesPromises);

      // Attach analysis details to each correlation
      const correlationsWithAnalyses = correlations.map(correlation => {
        const correlationAnalysisIds = correlation.analysisIds as string[];
        const correlationAnalyses = analyses.filter(a => a && correlationAnalysisIds.includes(a.id));
        return {
          ...correlation,
          analyses: correlationAnalyses,
        };
      });

      // Prepare report data
      const reportData = {
        investigation: {
          id: investigation.id,
          title: investigation.title,
          description: investigation.description,
          createdAt: investigation.createdAt,
        },
        correlations: correlationsWithAnalyses,
        totalAnalyses: analyses.length,
      };

      // Set response headers for PDF download
      const filename = `correlation-report-${investigation.title.replace(/[^a-z0-9]/gi, '-')}-${Date.now()}.pdf`;
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

      // Generate PDF and stream it to response
      const pdfGenerator = new CorrelationPDFReportGenerator();
      const pdfDoc = pdfGenerator.generateReport(reportData);
      
      // Pipe the PDF stream to the response
      pdfDoc.pipe(res);
      
      // Finalize the PDF document
      pdfDoc.end();
    } catch (error: any) {
      console.error("Error generating correlation report:", error);
      res.status(500).json({ error: error.message || "Failed to generate correlation report" });
    }
  });

  // ============================================================================
  // COMMUNITY INVESTIGATION SHARING ROUTES
  // ============================================================================

  // Share investigation to community
  app.post("/api/community/investigations/share/:investigationId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { investigationId } = req.params;
      
      // Validate request body
      const shareSchema = z.object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        shareOptions: z.object({
          shareInvestigationDetails: z.boolean().optional(),
          shareAssociatedAnalyses: z.boolean().optional(),
          shareCorrelations: z.boolean().optional(),
          shareCustomThreats: z.boolean().optional(),
          shareTimeline: z.boolean().optional(),
          shareEvidence: z.boolean().optional(),
          shareFindings: z.boolean().optional(),
          shareNotes: z.boolean().optional(),
        }).optional(),
      });
      
      const validation = shareSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error });
      }
      
      const { title, description, shareOptions } = validation.data;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if investigation is closed
      if (investigation.status !== 'closed') {
        return res.status(400).json({ error: "Only closed investigations can be shared to community" });
      }

      // Ensure shareOptions has defaults
      const finalShareOptions = shareOptions || {
        shareInvestigationDetails: true,
        shareAssociatedAnalyses: true,
        shareCorrelations: true,
        shareCustomThreats: true,
        shareTimeline: true,
        shareEvidence: false,
        shareFindings: false,
        shareNotes: false,
      };

      // Import schema and create share
      const { communityInvestigationShares } = await import("@shared/schema");
      
      // Check if already shared
      const existingShare = await db.query.communityInvestigationShares.findFirst({
        where: eq(communityInvestigationShares.investigationId, investigationId),
      });

      if (existingShare) {
        return res.status(400).json({ error: "Investigation is already shared to community. Use PUT to update." });
      }

      // Create share
      const [share] = await db.insert(communityInvestigationShares).values({
        investigationId,
        sharedBy: currentUserId,
        shareOptions: finalShareOptions,
        title,
        description,
      }).returning();

      res.status(201).json(share);
    } catch (error) {
      console.error("Error sharing investigation:", error);
      res.status(500).json({ error: "Failed to share investigation" });
    }
  });

  // Get investigation share status
  app.get("/api/community/investigations/share/:investigationId/status", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { investigationId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { communityInvestigationShares } = await import("@shared/schema");
      const share = await db.query.communityInvestigationShares.findFirst({
        where: eq(communityInvestigationShares.investigationId, investigationId),
      });

      if (!share) {
        return res.json({ exists: false });
      }

      res.json({
        exists: true,
        title: share.title,
        description: share.description,
        shareOptions: share.shareOptions,
        viewCount: share.viewCount,
        upvotes: share.upvotes,
        downvotes: share.downvotes,
        sharedAt: share.sharedAt,
      });
    } catch (error) {
      console.error("Error fetching share status:", error);
      res.status(500).json({ error: "Failed to fetch share status" });
    }
  });

  // Update investigation community share
  app.put("/api/community/investigations/share/:investigationId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { investigationId } = req.params;
      
      const shareSchema = z.object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        shareOptions: z.object({
          shareInvestigationDetails: z.boolean().optional(),
          shareAssociatedAnalyses: z.boolean().optional(),
          shareCorrelations: z.boolean().optional(),
          shareCustomThreats: z.boolean().optional(),
          shareTimeline: z.boolean().optional(),
          shareEvidence: z.boolean().optional(),
          shareFindings: z.boolean().optional(),
          shareNotes: z.boolean().optional(),
        }).optional(),
      });
      
      const validation = shareSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error });
      }
      
      const { title, description, shareOptions } = validation.data;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { communityInvestigationShares } = await import("@shared/schema");
      const existingShare = await db.query.communityInvestigationShares.findFirst({
        where: eq(communityInvestigationShares.investigationId, investigationId),
      });

      if (!existingShare) {
        return res.status(404).json({ error: "Investigation is not shared to community. Use POST to create share." });
      }

      // Build update object
      const updateData: any = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (shareOptions !== undefined) updateData.shareOptions = shareOptions;

      await db
        .update(communityInvestigationShares)
        .set(updateData)
        .where(eq(communityInvestigationShares.investigationId, investigationId));

      const updatedShare = await db.query.communityInvestigationShares.findFirst({
        where: eq(communityInvestigationShares.investigationId, investigationId),
      });

      res.json(updatedShare);
    } catch (error) {
      console.error("Error updating investigation share:", error);
      res.status(500).json({ error: "Failed to update investigation share" });
    }
  });

  // Unshare investigation from community
  app.delete("/api/community/investigations/share/:investigationId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { investigationId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify investigation exists and user owns it
      const investigation = await storage.getInvestigation(investigationId);
      if (!investigation) {
        return res.status(404).json({ error: "Investigation not found" });
      }
      if (investigation.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const { communityInvestigationShares } = await import("@shared/schema");
      await db
        .delete(communityInvestigationShares)
        .where(eq(communityInvestigationShares.investigationId, investigationId));

      res.json({ message: "Investigation unshared from community" });
    } catch (error) {
      console.error("Error unsharing investigation:", error);
      res.status(500).json({ error: "Failed to unshare investigation" });
    }
  });

  // Get all community shared investigations (browse)
  app.get("/api/community/investigations", isAuthenticatedCombined, requireApprovedMembership, async (req, res) => {
    try {
      const { communityInvestigationShares, investigations, users: usersTable } = await import("@shared/schema");
      
      const sharedInvestigations = await db
        .select({
          share: communityInvestigationShares,
          investigation: investigations,
          sharedBy: {
            id: usersTable.id,
            firstName: usersTable.firstName,
            lastName: usersTable.lastName,
          },
        })
        .from(communityInvestigationShares)
        .innerJoin(investigations, eq(communityInvestigationShares.investigationId, investigations.id))
        .innerJoin(usersTable, eq(communityInvestigationShares.sharedBy, usersTable.id))
        .orderBy(sql`${communityInvestigationShares.sharedAt} DESC`);

      res.json(sharedInvestigations);
    } catch (error) {
      console.error("Error fetching community investigations:", error);
      res.status(500).json({ error: "Failed to fetch community investigations" });
    }
  });

  // Get specific community investigation details
  app.get("/api/community/investigations/:id", isAuthenticatedCombined, requireApprovedMembership, async (req, res) => {
    try {
      const { id } = req.params;
      
      const { communityInvestigationShares, investigations, users: usersTable } = await import("@shared/schema");
      
      const result = await db
        .select({
          share: communityInvestigationShares,
          investigation: investigations,
          sharedBy: {
            id: usersTable.id,
            firstName: usersTable.firstName,
            lastName: usersTable.lastName,
          },
        })
        .from(communityInvestigationShares)
        .innerJoin(investigations, eq(communityInvestigationShares.investigationId, investigations.id))
        .innerJoin(usersTable, eq(communityInvestigationShares.sharedBy, usersTable.id))
        .where(eq(investigations.id, id))
        .limit(1);

      if (result.length === 0) {
        return res.status(404).json({ error: "Community investigation not found" });
      }

      // Track view
      await db
        .update(communityInvestigationShares)
        .set({ 
          viewCount: sql`${communityInvestigationShares.viewCount} + 1`,
          lastViewedAt: new Date(),
        })
        .where(eq(communityInvestigationShares.investigationId, id));

      res.json(result[0]);
    } catch (error) {
      console.error("Error fetching community investigation:", error);
      res.status(500).json({ error: "Failed to fetch community investigation" });
    }
  });

  // ============================================================================
  // COMMUNITY SHARING ROUTES
  // ============================================================================

  // Get community analyses (public shared analyses)
  app.get("/api/community/analyses", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string | undefined;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      }

      const { search, sort, featured } = req.query;
      const analyses = await storage.getCommunityAnalyses({
        search: search as string,
        sort: sort as string,
        featured: featured === 'true',
        excludeUserId: currentUserId, // Don't show user's own analyses
      });

      res.json(analyses);
    } catch (error) {
      console.error("Error fetching community analyses:", error);
      res.status(500).json({ error: "Failed to fetch community analyses" });
    }
  });

  // Get community analysis details
  app.get("/api/community/analyses/:id", isAuthenticatedCombined, requireApprovedMembership, async (req, res) => {
    try {
      const { id } = req.params;
      const analysis = await storage.getCommunityAnalysisDetails(id);

      if (!analysis) {
        return res.status(404).json({ error: "Community analysis not found" });
      }

      // Track view
      await storage.trackCommunityAnalysisView(id);

      res.json(analysis);
    } catch (error) {
      console.error("Error fetching community analysis:", error);
      res.status(500).json({ error: "Failed to fetch community analysis" });
    }
  });

  // Share analysis to community
  app.post("/api/community/share/:analysisId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { analysisId } = req.params;
      
      // Validate request body
      const shareSchema = z.object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        shareOptions: z.object({
          shareVehicleDetections: z.boolean(),
          shareThreatAssessment: z.boolean(),
          shareLicensePlates: z.boolean(),
          shareRouteContext: z.boolean(),
          shareAIAnalysis: z.boolean(),
          shareMetadataTags: z.boolean(),
          shareAnalystReviews: z.boolean(),
          shareVideoPreview: z.boolean(),
        }).optional(),
      });
      
      const validation = shareSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error });
      }
      
      const { title, description, shareOptions } = validation.data;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if analysis is finalized
      if (!analysis.isFinalized) {
        return res.status(400).json({ error: "Only finalized analyses can be shared to community" });
      }

      // Ensure shareOptions has defaults
      const finalShareOptions = shareOptions || {
        shareVehicleDetections: true,
        shareThreatAssessment: true,
        shareLicensePlates: true,
        shareRouteContext: true,
        shareAIAnalysis: true,
        shareMetadataTags: true,
        shareAnalystReviews: false,
        shareVideoPreview: false,
      };

      const share = await storage.shareAnalysisToCommunity(analysisId, currentUserId, title, description, finalShareOptions);
      res.status(201).json(share);
    } catch (error) {
      console.error("Error sharing analysis:", error);
      res.status(500).json({ error: "Failed to share analysis" });
    }
  });

  // Get analysis share status (for owner to check current configuration)
  app.get("/api/community/share/:analysisId/status", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { analysisId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const share = await storage.getCommunityAnalysisShare(analysisId);
      if (!share) {
        return res.json({ exists: false });
      }

      res.json({
        exists: true,
        title: analysis.communityShareTitle,
        description: analysis.communityShareDescription,
        shareOptions: share.shareOptions || {
          shareVehicleDetections: true,
          shareThreatAssessment: true,
          shareLicensePlates: true,
          shareRouteContext: true,
          shareAIAnalysis: true,
          shareMetadataTags: true,
          shareAnalystReviews: false,
          shareVideoPreview: false,
        },
      });
    } catch (error) {
      console.error("Error fetching share status:", error);
      res.status(500).json({ error: "Failed to fetch share status" });
    }
  });

  // Update analysis community share
  app.put("/api/community/share/:analysisId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { analysisId } = req.params;
      
      // Validate request body
      const shareSchema = z.object({
        title: z.string().min(1).max(200).optional(),
        description: z.string().max(2000).optional(),
        shareOptions: z.object({
          shareVehicleDetections: z.boolean(),
          shareThreatAssessment: z.boolean(),
          shareLicensePlates: z.boolean(),
          shareRouteContext: z.boolean(),
          shareAIAnalysis: z.boolean(),
          shareMetadataTags: z.boolean(),
          shareAnalystReviews: z.boolean(),
          shareVideoPreview: z.boolean(),
        }).optional(),
      });
      
      const validation = shareSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid request data", details: validation.error });
      }
      
      const { title, description, shareOptions } = validation.data;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get existing share to merge with defaults if shareOptions not provided
      const existingShare = await storage.getCommunityAnalysisShare(analysisId);
      const finalShareOptions = shareOptions || (existingShare?.shareOptions as any) || {
        shareVehicleDetections: true,
        shareThreatAssessment: true,
        shareLicensePlates: true,
        shareRouteContext: true,
        shareAIAnalysis: true,
        shareMetadataTags: true,
        shareAnalystReviews: false,
        shareVideoPreview: false,
      };

      const share = await storage.updateCommunityAnalysisShare(analysisId, title, description, finalShareOptions);
      res.json(share);
    } catch (error) {
      console.error("Error updating share:", error);
      res.status(500).json({ error: "Failed to update share" });
    }
  });

  // Unshare analysis from community
  app.delete("/api/community/share/:analysisId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { analysisId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.unshareAnalysisFromCommunity(analysisId);
      res.json({ message: "Analysis unshared from community" });
    } catch (error) {
      console.error("Error unsharing analysis:", error);
      res.status(500).json({ error: "Failed to unshare analysis" });
    }
  });

  // Vote on community analysis
  app.post("/api/community/vote/:analysisId", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { analysisId } = req.params;
      const { vote } = req.body; // 'up' or 'down'

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      if (!['up', 'down'].includes(vote)) {
        return res.status(400).json({ error: "Invalid vote type" });
      }

      await storage.voteOnCommunityAnalysis(analysisId, currentUserId, vote);
      res.json({ message: "Vote recorded" });
    } catch (error) {
      console.error("Error voting on analysis:", error);
      res.status(500).json({ error: "Failed to record vote" });
    }
  });

  // Create analysis reference
  app.post("/api/community/reference", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { sourceAnalysisId, referencedAnalysisId, referenceNotes } = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify source analysis exists and user owns it
      const sourceAnalysis = await storage.getVideoAnalysis(sourceAnalysisId);
      if (!sourceAnalysis) {
        return res.status(404).json({ error: "Source analysis not found" });
      }
      if (sourceAnalysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const reference = await storage.createAnalysisReference({
        sourceAnalysisId,
        referencedAnalysisId,
        referencedBy: currentUserId,
        referenceType: "manual",
        referenceNotes,
      });

      res.status(201).json(reference);
    } catch (error) {
      console.error("Error creating reference:", error);
      res.status(500).json({ error: "Failed to create reference" });
    }
  });

  // Get analysis references
  app.get("/api/analyses/:id/references", isAuthenticatedCombined, async (req, res) => {
    try {
      const { id} = req.params;
      const references = await storage.getAnalysisReferences(id);
      res.json(references);
    } catch (error) {
      console.error("Error fetching references:", error);
      res.status(500).json({ error: "Failed to fetch references" });
    }
  });

  // ============================================================================
  // COMMUNITY MEMBERSHIP ROUTES
  // ============================================================================

  // Request to join community
  app.post("/api/community/membership", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const membership = await storage.requestCommunityMembership(currentUserId);
      res.status(201).json(membership);
    } catch (error) {
      console.error("Error requesting community membership:", error);
      res.status(500).json({ error: "Failed to request community membership" });
    }
  });

  // Get current user's community membership status
  app.get("/api/community/membership/status", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const membership = await storage.getCommunityMembership(currentUserId);
      if (!membership) {
        return res.json({ isMember: false, status: 'not_member', membership: null });
      }

      res.json({ 
        isMember: true,
        status: membership.status, 
        membership 
      });
    } catch (error) {
      console.error("Error fetching membership status:", error);
      res.status(500).json({ error: "Failed to fetch membership status" });
    }
  });

  // Get pending membership requests (Admin only)
  app.get("/api/admin/community/membership-requests", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const requests = await storage.getPendingMembershipRequests();
      res.json(requests);
    } catch (error) {
      console.error("Error fetching membership requests:", error);
      res.status(500).json({ error: "Failed to fetch membership requests" });
    }
  });

  // Review membership request (Admin only)
  app.patch("/api/admin/community/membership/:id", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      // Get current user ID (reviewer)
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      if (!['approved', 'denied'].includes(status)) {
        return res.status(400).json({ error: "Invalid status. Must be 'approved' or 'denied'" });
      }

      const updated = await storage.reviewMembershipRequest(id, currentUserId, status, notes);
      res.json(updated);
    } catch (error) {
      console.error("Error reviewing membership request:", error);
      res.status(500).json({ error: "Failed to review membership request" });
    }
  });

  // ============================================================================
  // THREAT VALIDATION ROUTES
  // ============================================================================

  // Create threat validation
  app.post("/api/threat-validation", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { vehicleId, validationStatus, confidenceScore, validationNotes } = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = await storage.createThreatValidation({
        vehicleId,
        userId: currentUserId,
        validationStatus,
        confidenceLevel: confidenceScore,
        validationNotes,
      });

      res.status(201).json(validation);
    } catch (error) {
      console.error("Error creating validation:", error);
      res.status(500).json({ error: "Failed to create validation" });
    }
  });

  // Get vehicle validations
  app.get("/api/vehicles/:id/validations", isAuthenticatedCombined, async (req, res) => {
    try {
      const { id } = req.params;
      const validations = await storage.getVehicleValidations(id);
      res.json(validations);
    } catch (error) {
      console.error("Error fetching validations:", error);
      res.status(500).json({ error: "Failed to fetch validations" });
    }
  });

  // ============================================================================
  // ANALYSIS VERSIONING ROUTES
  // ============================================================================

  // Create new analysis version (re-analyze)
  app.post("/api/analyses/:id/reanalyze", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const { id: parentAnalysisId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify parent analysis exists and user owns it
      const parentAnalysis = await storage.getVideoAnalysis(parentAnalysisId);
      if (!parentAnalysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (parentAnalysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Create new version with same file
      const newVersion = await storage.createAnalysisVersion(parentAnalysisId, {
        userId: currentUserId,
        filename: parentAnalysis.filename,
        videoUrl: parentAnalysis.videoUrl,
        status: "queued",
        duration: parentAnalysis.duration,
      });

      res.status(201).json(newVersion);
    } catch (error) {
      console.error("Error creating analysis version:", error);
      res.status(500).json({ error: "Failed to create analysis version" });
    }
  });

  // Get analysis versions
  app.get("/api/analyses/:id/versions", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const versions = await storage.getAnalysisVersions(id);
      res.json(versions);
    } catch (error) {
      console.error("Error fetching versions:", error);
      res.status(500).json({ error: "Failed to fetch versions" });
    }
  });

  // Finalize analysis
  app.post("/api/analyses/:id/finalize", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const { id } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify analysis exists and user owns it
      const analysis = await storage.getVideoAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      if (analysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Check if analysis is completed
      if (analysis.status !== "completed") {
        return res.status(400).json({ error: "Only completed analyses can be finalized" });
      }

      await storage.finalizeAnalysis(id);
      res.json({ message: "Analysis finalized successfully" });
    } catch (error) {
      console.error("Error finalizing analysis:", error);
      res.status(500).json({ error: "Failed to finalize analysis" });
    }
  });

  // Create version comparison
  app.post("/api/analyses/compare", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { olderVersionId, newerVersionId } = req.body;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify both analyses exist and user owns them
      const [olderAnalysis, newerAnalysis] = await Promise.all([
        storage.getVideoAnalysis(olderVersionId),
        storage.getVideoAnalysis(newerVersionId),
      ]);

      if (!olderAnalysis || !newerAnalysis) {
        return res.status(404).json({ error: "One or both analyses not found" });
      }

      if (olderAnalysis.userId !== currentUserId || newerAnalysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Get vehicles for comparison
      const [olderVehicles, newerVehicles] = await Promise.all([
        storage.getVehiclesByAnalysisId(olderVersionId),
        storage.getVehiclesByAnalysisId(newerVersionId),
      ]);

      // Calculate differences
      const vehiclesAdded = newerVehicles.length - olderVehicles.length;
      const vehiclesRemoved = vehiclesAdded < 0 ? Math.abs(vehiclesAdded) : 0;
      const vehiclesUnchanged = Math.min(olderVehicles.length, newerVehicles.length);

      // Calculate threats differences
      const olderThreats = olderVehicles.filter(v => v.threatScore && v.threatScore > 50).length;
      const newerThreats = newerVehicles.filter(v => v.threatScore && v.threatScore > 50).length;
      const threatsAdded = Math.max(0, newerThreats - olderThreats);
      const threatsRemoved = Math.max(0, olderThreats - newerThreats);

      const comparison = await storage.createVersionComparison({
        olderVersionId,
        newerVersionId,
        comparedBy: currentUserId,
        addedVehicles: vehiclesAdded,
        removedVehicles: vehiclesRemoved,
        changedThreatLevels: threatsAdded + threatsRemoved,
      });

      res.status(201).json(comparison);
    } catch (error) {
      console.error("Error creating comparison:", error);
      res.status(500).json({ error: "Failed to create comparison" });
    }
  });

  // Get version comparison
  app.get("/api/analyses/compare/:olderVersionId/:newerVersionId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { olderVersionId, newerVersionId } = req.params;

      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      // Verify both analyses exist and user owns them
      const [olderAnalysis, newerAnalysis] = await Promise.all([
        storage.getVideoAnalysis(olderVersionId),
        storage.getVideoAnalysis(newerVersionId),
      ]);

      if (!olderAnalysis || !newerAnalysis) {
        return res.status(404).json({ error: "One or both analyses not found" });
      }

      if (olderAnalysis.userId !== currentUserId || newerAnalysis.userId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      const comparison = await storage.getVersionComparison(olderVersionId, newerVersionId);
      res.json(comparison);
    } catch (error) {
      console.error("Error fetching comparison:", error);
      res.status(500).json({ error: "Failed to fetch comparison" });
    }
  });

  // ============================================================================
  // COMMUNITY PORTAL ROUTES
  // ============================================================================

  // Get all categories (public + members-only if authenticated)
  app.get("/api/community/categories", async (req: any, res) => {
    try {
      const categories = await storage.getCommunityCategories();
      
      // Filter by visibility based on authentication
      let filteredCategories = categories;
      if (!req.user) {
        // Public only for non-authenticated users
        filteredCategories = categories.filter(c => c.isPublic);
      }
      
      res.json(filteredCategories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Create category (admin only)
  app.post("/api/community/categories", hasRole('super_admin', 'administrator'), async (req: any, res) => {
    try {
      const validation = insertCommunityCategorySchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid data", details: validation.error });
      }

      const category = await storage.createCommunityCategory(validation.data);
      res.json(category);
    } catch (error) {
      console.error("Error creating category:", error);
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  // Get posts (with filtering)
  app.get("/api/community/posts", async (req: any, res) => {
    try {
      const { categorySlug, postType, search, sortBy, limit, offset } = req.query;
      
      // Get current user ID for visibility filtering
      let currentUserId: string | undefined;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      }

      // Resolve category slug to ID if provided
      let categoryId: string | undefined;
      if (categorySlug) {
        const categories = await storage.getCommunityCategories();
        const category = categories.find(c => c.slug === categorySlug);
        if (category) {
          categoryId = category.id;
        }
      }

      const posts = await storage.getCommunityPosts({
        categoryId: categoryId,
        postType: postType as any,
        search: search as string | undefined,
        sortBy: (sortBy as any) || 'latest',
        limit: limit ? parseInt(limit as string) : 20,
        offset: offset ? parseInt(offset as string) : 0,
        userId: currentUserId,
      });
      
      res.json(posts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ error: "Failed to fetch posts" });
    }
  });

  // Get post by ID/slug
  app.get("/api/community/posts/:identifier", async (req: any, res) => {
    try {
      const { identifier } = req.params;
      
      // Get current user ID for permission checking
      let currentUserId: string | undefined;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      }

      const post = await storage.getCommunityPostByIdOrSlug(identifier, currentUserId);
      
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check visibility permissions
      if (post.visibility === 'members_only' && !currentUserId) {
        return res.status(403).json({ error: "Members only" });
      }
      
      if (post.visibility === 'private' && post.authorId !== currentUserId) {
        return res.status(403).json({ error: "Access denied" });
      }

      // Track view (increment viewCount manually)
      await storage.updateCommunityPost(post.id, {
        viewCount: post.viewCount + 1,
        lastViewedAt: new Date(),
      });
      
      res.json(post);
    } catch (error) {
      console.error("Error fetching post:", error);
      res.status(500).json({ error: "Failed to fetch post" });
    }
  });

  // Create post (authenticated users)
  app.post("/api/community/posts", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = insertCommunityPostSchema.safeParse({
        ...req.body,
        authorId: currentUserId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid data", details: validation.error });
      }

      const post = await storage.createCommunityPost(validation.data);
      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ error: "Failed to create post" });
    }
  });

  // Update post (author or moderator)
  app.patch("/api/community/posts/:id", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const user = await storage.getUser(currentUserId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if post exists
      const post = await storage.getCommunityPostByIdOrSlug(id, currentUserId);
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check permissions (author or moderator)
      const isMod = user.role === 'moderator' || user.role === 'super_admin' || user.role === 'administrator';
      if (post.authorId !== currentUserId && !isMod) {
        return res.status(403).json({ error: "Access denied" });
      }

      await storage.updateCommunityPost(id, req.body);
      const updated = await storage.getCommunityPostByIdOrSlug(id, currentUserId);
      res.json(updated);
    } catch (error) {
      console.error("Error updating post:", error);
      res.status(500).json({ error: "Failed to update post" });
    }
  });

  // Pin/unpin post (moderator only)
  app.post("/api/community/posts/:id/pin", hasRole('moderator', 'super_admin', 'administrator'), async (req, res) => {
    try {
      const { id } = req.params;
      const { isPinned } = req.body;
      
      await storage.togglePostPin(id, isPinned);
      res.json({ success: true });
    } catch (error) {
      console.error("Error toggling pin:", error);
      res.status(500).json({ error: "Failed to toggle pin" });
    }
  });

  // Lock/unlock post (moderator only)
  app.post("/api/community/posts/:id/lock", hasRole('moderator', 'super_admin', 'administrator'), async (req, res) => {
    try {
      const { id } = req.params;
      const { isLocked } = req.body;
      
      await storage.togglePostLock(id, isLocked);
      res.json({ success: true });
    } catch (error) {
      console.error("Error toggling lock:", error);
      res.status(500).json({ error: "Failed to toggle lock" });
    }
  });

  // Feature post (admin only)
  app.post("/api/community/posts/:id/feature", hasRole('super_admin', 'administrator'), async (req, res) => {
    try {
      const { id } = req.params;
      const { isFeatured } = req.body;
      
      await storage.togglePostFeature(id, isFeatured);
      res.json({ success: true });
    } catch (error) {
      console.error("Error toggling feature:", error);
      res.status(500).json({ error: "Failed to toggle feature" });
    }
  });

  // Get comments for a post
  app.get("/api/community/posts/:postId/comments", async (req: any, res) => {
    try {
      const { postId } = req.params;
      
      // Get current user ID for visibility filtering
      let currentUserId: string | undefined;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      }
      
      const comments = await storage.getPostComments(postId, currentUserId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  // Create comment (authenticated users)
  app.post("/api/community/comments", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = insertCommunityCommentSchema.safeParse({
        ...req.body,
        authorId: currentUserId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid data", details: validation.error });
      }

      const comment = await storage.createCommunityComment(validation.data);
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  // Toggle reaction (upvote/downvote)
  app.post("/api/community/reactions", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { postId, commentId, reactionType } = req.body;
      
      if (!['upvote', 'downvote'].includes(reactionType)) {
        return res.status(400).json({ error: "Invalid reaction type" });
      }

      await storage.toggleCommunityReaction(currentUserId, postId || null, commentId || null, reactionType);
      res.json({ success: true });
    } catch (error) {
      console.error("Error toggling reaction:", error);
      res.status(500).json({ error: "Failed to toggle reaction" });
    }
  });

  // Flag content for moderation
  app.post("/api/community/flags", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const validation = insertCommunityFlagSchema.safeParse({
        ...req.body,
        reportedBy: currentUserId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid data", details: validation.error });
      }

      const flag = await storage.createCommunityFlag(validation.data);
      res.json(flag);
    } catch (error) {
      console.error("Error creating flag:", error);
      res.status(500).json({ error: "Failed to create flag" });
    }
  });

  // ============================================================================
  // COMMUNITY PARTICIPATION ROUTES
  // ============================================================================

  // Get community stats
  app.get("/api/community/stats", async (req: any, res) => {
    try {
      // Get total member count from community memberships
      const memberCount = await storage.getCommunityMemberCount();
      
      // Get shared analyses count
      const sharedAnalysesCount = await storage.getSharedAnalysesCount();
      
      // Get total vehicles and threats from all shared analyses
      const stats = await storage.getCommunityAnalysisStats();
      
      res.json({
        memberCount: memberCount || 0,
        sharedAnalysesCount: sharedAnalysesCount || 0,
        totalVehiclesDetected: stats?.totalVehicles || 0,
        totalThreatsIdentified: stats?.totalThreats || 0,
      });
    } catch (error) {
      console.error("Error fetching community stats:", error);
      res.status(500).json({ error: "Failed to fetch community stats" });
    }
  });

  // Join community - opt-in to community participation
  app.post("/api/community/join", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { role, preferences, ipAddress, userAgent } = req.body;

      // Check if already a member
      const existing = await storage.getCommunityMembership(currentUserId);
      if (existing && existing.isActive) {
        return res.status(400).json({ error: "Already a community member" });
      }

      // Create membership
      const membership = await storage.createCommunityMembership(currentUserId, role || 'observer');

      // Create preferences
      const userPreferences = await storage.createCommunityPreferences(currentUserId, preferences || {});

      // Create consent audit
      await storage.createConsentAudit({
        userId: currentUserId,
        action: 'joined_community',
        previousState: null,
        newState: { role: membership.role, isActive: true, ...preferences },
        ipAddress,
        userAgent,
      });

      res.status(201).json({ membership, preferences: userPreferences });
    } catch (error) {
      console.error("Error joining community:", error);
      res.status(500).json({ error: "Failed to join community" });
    }
  });

  // Leave community - opt-out from community participation
  app.post("/api/community/leave", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { ipAddress, userAgent } = req.body;

      // Get current state for audit
      const membership = await storage.getCommunityMembership(currentUserId);
      const preferences = await storage.getCommunityPreferences(currentUserId);

      // Leave community
      await storage.leaveCommunity(currentUserId);

      // Create consent audit
      await storage.createConsentAudit({
        userId: currentUserId,
        action: 'left_community',
        previousState: { ...membership, ...preferences },
        newState: { isActive: false, leftAt: new Date() },
        ipAddress,
        userAgent,
      });

      res.json({ message: "Successfully left community" });
    } catch (error) {
      console.error("Error leaving community:", error);
      res.status(500).json({ error: "Failed to leave community" });
    }
  });

  // Get community membership status
  app.get("/api/community/membership", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const membership = await storage.getCommunityMembership(currentUserId);
      res.json(membership || null);
    } catch (error) {
      console.error("Error fetching membership:", error);
      res.status(500).json({ error: "Failed to fetch membership" });
    }
  });

  // Update community membership role
  app.patch("/api/community/membership", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { role, ipAddress, userAgent } = req.body;

      // Get current state for audit
      const membership = await storage.getCommunityMembership(currentUserId);

      // Update membership
      await storage.updateCommunityMembership(currentUserId, { role });

      // Create consent audit
      await storage.createConsentAudit({
        userId: currentUserId,
        action: 'updated_preferences',
        previousState: { role: membership?.role },
        newState: { role },
        ipAddress,
        userAgent,
      });

      res.json({ message: "Membership updated successfully" });
    } catch (error) {
      console.error("Error updating membership:", error);
      res.status(500).json({ error: "Failed to update membership" });
    }
  });

  // Get community preferences
  app.get("/api/community/preferences", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const preferences = await storage.getCommunityPreferences(currentUserId);
      res.json(preferences || null);
    } catch (error) {
      console.error("Error fetching preferences:", error);
      res.status(500).json({ error: "Failed to fetch preferences" });
    }
  });

  // Update community preferences
  app.patch("/api/community/preferences", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { preferences, ipAddress, userAgent } = req.body;

      // Get current state for audit
      const currentPrefs = await storage.getCommunityPreferences(currentUserId);

      // Update preferences
      await storage.updateCommunityPreferences(currentUserId, preferences);

      // Create consent audit
      await storage.createConsentAudit({
        userId: currentUserId,
        action: 'updated_preferences',
        previousState: currentPrefs,
        newState: preferences,
        ipAddress,
        userAgent,
      });

      res.json({ message: "Preferences updated successfully" });
    } catch (error) {
      console.error("Error updating preferences:", error);
      res.status(500).json({ error: "Failed to update preferences" });
    }
  });

  // Get consent audit history
  app.get("/api/community/consent-history", isAuthenticatedCombined, requireApprovedMembership, async (req: any, res) => {
    try {
      // Get current user ID
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const audits = await storage.getConsentAuditsForUser(currentUserId);
      res.json(audits);
    } catch (error) {
      console.error("Error fetching consent history:", error);
      res.status(500).json({ error: "Failed to fetch consent history" });
    }
  });

  // Get community metrics (dashboard)
  app.get("/api/community/metrics", isAuthenticatedCombined, requireApprovedMembership, async (req, res) => {
    try {
      const metrics = await storage.getCommunityMetrics();
      res.json(metrics || null);
    } catch (error) {
      console.error("Error fetching community metrics:", error);
      res.status(500).json({ error: "Failed to fetch community metrics" });
    }
  });

  // Get all active community members (for admin)
  app.get("/api/community/members", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const members = await storage.getAllActiveCommunityMembers();
      res.json(members);
    } catch (error) {
      console.error("Error fetching members:", error);
      res.status(500).json({ error: "Failed to fetch members" });
    }
  });

  // ============================================================================
  // THREAT MANAGEMENT ROUTES (Admin Only)
  // ============================================================================

  // Threat Types
  app.get("/api/admin/threat-types", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const threatTypes = await storage.getAllThreatTypes();
      res.json(threatTypes);
    } catch (error) {
      console.error("Error fetching threat types:", error);
      res.status(500).json({ error: "Failed to fetch threat types" });
    }
  });

  app.post("/api/admin/threat-types", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const threatType = await storage.createThreatType(req.body);
      res.status(201).json(threatType);
    } catch (error) {
      console.error("Error creating threat type:", error);
      res.status(500).json({ error: "Failed to create threat type" });
    }
  });

  app.patch("/api/admin/threat-types/:id", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.updateThreatType(req.params.id, req.body);
      res.json({ message: "Threat type updated successfully" });
    } catch (error) {
      console.error("Error updating threat type:", error);
      res.status(500).json({ error: "Failed to update threat type" });
    }
  });

  app.delete("/api/admin/threat-types/:id", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if user has permission to delete threat types
      if (!canDeleteThreatType(currentUser)) {
        return res.status(403).json({ 
          error: "Forbidden - Only Super Admin can delete threat types" 
        });
      }

      await storage.deleteThreatType(req.params.id);
      res.json({ message: "Threat type deleted successfully" });
    } catch (error) {
      console.error("Error deleting threat type:", error);
      res.status(500).json({ error: "Failed to delete threat type" });
    }
  });

  // Threat Type Tuning Configurations
  app.get("/api/admin/threat-types/:threatTypeId/tuning", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const config = await storage.getThreatTypeTuningConfig(req.params.threatTypeId);
      if (!config) {
        return res.status(404).json({ error: "Tuning configuration not found" });
      }
      res.json(config);
    } catch (error) {
      console.error("Error fetching tuning config:", error);
      res.status(500).json({ error: "Failed to fetch tuning configuration" });
    }
  });

  app.get("/api/admin/threat-tuning-configs", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const configs = await storage.getAllThreatTypeTuningConfigs();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching tuning configs:", error);
      res.status(500).json({ error: "Failed to fetch tuning configurations" });
    }
  });

  app.post("/api/admin/threat-types/:threatTypeId/tuning", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const userId = req.user?.id;
      const config = await storage.createThreatTypeTuningConfig({
        ...req.body,
        threatTypeId: req.params.threatTypeId,
        lastModifiedBy: userId,
      });
      res.status(201).json(config);
    } catch (error) {
      console.error("Error creating tuning config:", error);
      res.status(500).json({ error: "Failed to create tuning configuration" });
    }
  });

  app.patch("/api/admin/threat-types/:threatTypeId/tuning", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const userId = req.user?.id;
      await storage.updateThreatTypeTuningConfig(req.params.threatTypeId, {
        ...req.body,
        lastModifiedBy: userId,
      });
      res.json({ message: "Tuning configuration updated successfully" });
    } catch (error) {
      console.error("Error updating tuning config:", error);
      res.status(500).json({ error: "Failed to update tuning configuration" });
    }
  });

  app.delete("/api/admin/threat-types/:threatTypeId/tuning", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.deleteThreatTypeTuningConfig(req.params.threatTypeId);
      res.json({ message: "Tuning configuration deleted successfully" });
    } catch (error) {
      console.error("Error deleting tuning config:", error);
      res.status(500).json({ error: "Failed to delete tuning configuration" });
    }
  });

  // Intelligence Features
  app.get("/api/admin/intelligence-features", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const features = await storage.getAllIntelligenceFeatures();
      res.json(features);
    } catch (error) {
      console.error("Error fetching intelligence features:", error);
      res.status(500).json({ error: "Failed to fetch intelligence features" });
    }
  });

  app.post("/api/admin/intelligence-features", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const feature = await storage.createIntelligenceFeature(req.body);
      res.status(201).json(feature);
    } catch (error) {
      console.error("Error creating intelligence feature:", error);
      res.status(500).json({ error: "Failed to create intelligence feature" });
    }
  });

  app.patch("/api/admin/intelligence-features/:id", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.updateIntelligenceFeature(req.params.id, req.body);
      res.json({ message: "Intelligence feature updated successfully" });
    } catch (error) {
      console.error("Error updating intelligence feature:", error);
      res.status(500).json({ error: "Failed to update intelligence feature" });
    }
  });

  app.delete("/api/admin/intelligence-features/:id", isAuthenticatedCombined, isAdminCombined, async (req: any, res) => {
    try {
      // Get current user
      let currentUserId: string;
      if (req.user?.claims?.sub) {
        currentUserId = req.user.claims.sub;
      } else if (req.user?.id) {
        currentUserId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const currentUser = await storage.getUser(currentUserId);
      if (!currentUser) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check if user has permission to delete intelligence features
      if (!canDeleteIntelligenceFeature(currentUser)) {
        return res.status(403).json({ 
          error: "Forbidden - Only Super Admin can delete intelligence features" 
        });
      }

      await storage.deleteIntelligenceFeature(req.params.id);
      res.json({ message: "Intelligence feature deleted successfully" });
    } catch (error) {
      console.error("Error deleting intelligence feature:", error);
      res.status(500).json({ error: "Failed to delete intelligence feature" });
    }
  });

  // Analysis Configurations
  app.get("/api/admin/analysis-configurations", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const configs = await storage.getAllAnalysisConfigurations();
      res.json(configs);
    } catch (error) {
      console.error("Error fetching analysis configurations:", error);
      res.status(500).json({ error: "Failed to fetch analysis configurations" });
    }
  });

  app.post("/api/admin/analysis-configurations", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      const config = await storage.createAnalysisConfiguration(req.body);
      res.status(201).json(config);
    } catch (error) {
      console.error("Error creating analysis configuration:", error);
      res.status(500).json({ error: "Failed to create analysis configuration" });
    }
  });

  app.patch("/api/admin/analysis-configurations/:id", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.updateAnalysisConfiguration(req.params.id, req.body);
      res.json({ message: "Analysis configuration updated successfully" });
    } catch (error) {
      console.error("Error updating analysis configuration:", error);
      res.status(500).json({ error: "Failed to update analysis configuration" });
    }
  });

  app.delete("/api/admin/analysis-configurations/:id", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      await storage.deleteAnalysisConfiguration(req.params.id);
      res.json({ message: "Analysis configuration deleted successfully" });
    } catch (error) {
      console.error("Error deleting analysis configuration:", error);
      res.status(500).json({ error: "Failed to delete analysis configuration" });
    }
  });

  // Get audit logs (admin only)
  app.get("/api/admin/audit-logs", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      // Parse query parameters for filtering
      const {
        userId,
        action,
        entityType,
        startDate,
        endDate,
        limit = 500,
        offset = 0
      } = req.query;

      // Build filters
      const filters: any = {};
      if (userId) filters.userId = userId as string;
      if (action) filters.action = action as string;
      if (entityType) filters.entityType = entityType as string;
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      filters.limit = parseInt(limit as string) || 500;
      filters.offset = parseInt(offset as string) || 0;

      // Use storage method with filters
      const allLogs = await storage.getAuditLogs(filters);
      
      // Transform to match frontend expectations
      const logs = await Promise.all(
        allLogs.map(async (log) => {
          let userEmail = null;
          if (log.userId) {
            const user = await storage.getUser(log.userId);
            userEmail = user?.email || null;
          }
          return {
            id: log.id,
            userId: log.userId,
            userEmail,
            action: log.action,
            resourceType: log.entityType, // Map entityType to resourceType for frontend
            resourceId: log.entityId,
            metadata: log.changes,
            ipAddress: log.ipAddress,
            userAgent: log.userAgent,
            createdAt: log.timestamp,
          };
        })
      );
      
      res.json(logs);
    } catch (error) {
      console.error("Error fetching audit logs:", error);
      res.status(500).json({ error: "Failed to fetch audit logs" });
    }
  });

  // Get report statistics (admin only)
  app.get("/api/admin/reports/stats", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      // Get total users
      const userCount = await db.select({ count: sql<number>`count(*)` }).from(users);
      const totalUsers = Number(userCount[0]?.count || 0);

      // Get active subscriptions
      const subCount = await db.select({ count: sql<number>`count(*)` })
        .from(userSubscriptions)
        .where(eq(userSubscriptions.status, 'active'));
      const activeSubscriptions = Number(subCount[0]?.count || 0);

      // Get total analyses
      const analysisCount = await db.select({ count: sql<number>`count(*)` }).from(videoAnalyses);
      const totalAnalyses = Number(analysisCount[0]?.count || 0);

      // Get completed analyses
      const completedCount = await db.select({ count: sql<number>`count(*)` })
        .from(videoAnalyses)
        .where(eq(videoAnalyses.status, 'completed'));
      const completedAnalyses = Number(completedCount[0]?.count || 0);

      // Get failed analyses
      const failedCount = await db.select({ count: sql<number>`count(*)` })
        .from(videoAnalyses)
        .where(eq(videoAnalyses.status, 'failed'));
      const failedAnalyses = Number(failedCount[0]?.count || 0);

      // Calculate average processing time (in seconds)
      const avgTime = await db.select({ avg: sql<number>`AVG(EXTRACT(EPOCH FROM (updated_at - created_at)))` })
        .from(videoAnalyses)
        .where(eq(videoAnalyses.status, 'completed'));
      const avgProcessingTime = Math.round(Number(avgTime[0]?.avg || 0));

      res.json({
        totalUsers,
        activeSubscriptions,
        totalRevenue: 0, // Would require payment integration
        totalAnalyses,
        completedAnalyses,
        failedAnalyses,
        avgProcessingTime,
      });
    } catch (error) {
      console.error("Error fetching report stats:", error);
      res.status(500).json({ error: "Failed to fetch report statistics" });
    }
  });

  // Get database statistics (admin only)
  app.get("/api/admin/database/stats", isAuthenticatedCombined, isAdminCombined, async (req, res) => {
    try {
      // Get total counts
      const userCount = await db.select({ count: sql<number>`count(*)` }).from(users);
      const totalUsers = Number(userCount[0]?.count || 0);

      const analysisCount = await db.select({ count: sql<number>`count(*)` }).from(videoAnalyses);
      const totalAnalyses = Number(analysisCount[0]?.count || 0);

      const vehicleCount = await db.select({ count: sql<number>`count(*)` }).from(detectedVehicles);
      const totalVehicles = Number(vehicleCount[0]?.count || 0);

      const threatCount = await db.select({ count: sql<number>`count(*)` }).from(threatRegistry);
      const totalThreats = Number(threatCount[0]?.count || 0);

      // Get database size
      const dbSize = await db.execute(sql`
        SELECT pg_size_pretty(pg_database_size(current_database())) as size
      `);
      const databaseSize = dbSize.rows[0]?.size || '0 bytes';

      // Get table statistics
      const tableStats = await db.execute(sql`
        SELECT 
          schemaname || '.' || tablename as table_name,
          pg_total_relation_size(schemaname || '.' || tablename) as total_size,
          pg_size_pretty(pg_total_relation_size(schemaname || '.' || tablename)) as size,
          n_tup_ins + n_tup_upd + n_tup_del as row_count
        FROM pg_tables t
        LEFT JOIN pg_stat_user_tables s ON t.tablename = s.relname
        WHERE schemaname = 'public'
        ORDER BY total_size DESC
        LIMIT 10
      `);

      const tableStatsFormatted = tableStats.rows.map((row: any) => ({
        tableName: row.table_name,
        rowCount: Number(row.row_count || 0),
        tableSize: row.size || '0 bytes',
      }));

      res.json({
        totalUsers,
        totalAnalyses,
        totalVehicles,
        totalThreats,
        databaseSize,
        tableStats: tableStatsFormatted,
      });
    } catch (error) {
      console.error("Error fetching database stats:", error);
      res.status(500).json({ error: "Failed to fetch database statistics" });
    }
  });

  // ============================================================================
  // VIDEO UPLOAD & ANALYSIS ROUTES
  // ============================================================================

  // Serve uploaded video objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Generate signed URL for direct-to-storage upload (bypasses 20MB HTTP limit)
  app.post("/api/video-upload/init", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const { filename, contentType, fileSize } = req.body;

      if (!filename || !contentType) {
        return res.status(400).json({ error: "Missing filename or contentType" });
      }

      const userId = req.user.id || req.user.claims?.sub;

      // Get user to check role
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Super Admin and Admin have unlimited video access for testing
      const isAdminUser = user.role === 'super_admin' || user.role === 'admin';

      // Check subscription and video limits (skip for admins)
      if (!isAdminUser) {
        const subscription = await storage.getUserSubscription(userId);
        if (!subscription) {
          return res.status(403).json({ error: "Active subscription required to upload videos" });
        }

        const usage = await storage.getCurrentVideoUsage(userId);
        
        // Check for user-specific overrides FIRST, then fall back to plan defaults
        const planOverride = await storage.getUserPlanOverride(userId);
        const videoLimit = planOverride?.videoLimitOverride !== null && planOverride?.videoLimitOverride !== undefined
          ? planOverride.videoLimitOverride
          : subscription.plan.videoLimit;
        
        if (videoLimit !== -1) { // -1 means unlimited
          const currentCount = usage?.videoCount || 0;
          if (currentCount >= videoLimit) {
            return res.status(403).json({ 
              error: `Video limit reached. You have used ${currentCount} of ${videoLimit} videos this month.`,
              limit: videoLimit,
              used: currentCount
            });
          }
        }
      }

      // Generate signed URL for direct upload
      const uploadInfo = await objectStorageService.generateUploadSignedUrl(filename, contentType);

      res.json({
        ...uploadInfo,
        fileSize,
      });
    } catch (error) {
      console.error("Error generating upload URL:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to generate upload URL", details: error instanceof Error ? error.message : String(error) });
      }
    }
  });

  // Finalize direct upload and create analysis
  app.post("/api/video-upload/finalize", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const { objectPath, filename, fileSize } = req.body;
      const userId = req.user.id || req.user.claims?.sub;

      if (!objectPath || !filename) {
        return res.status(400).json({ error: "Missing objectPath or filename" });
      }

      // Verify the file was actually uploaded
      const exists = await objectStorageService.fileExists(objectPath);
      if (!exists) {
        return res.status(400).json({ error: "File not found in storage" });
      }

      // Get file metadata
      const metadata = await objectStorageService.getFileMetadata(objectPath);
      const fileSizeBytes = fileSize || parseInt(metadata.size || '0', 10);

      // Calculate file hash for duplicate detection
      // For direct uploads, we'll generate hash during processing instead of now
      const fileHash = null; // Will be calculated during processing

      // Extract route context from request body
      const routeContext: any = {};
      if (req.body.routeStartTime) routeContext.routeStartTime = new Date(req.body.routeStartTime);
      if (req.body.routeStartLocation) routeContext.routeStartLocation = req.body.routeStartLocation;
      if (req.body.routeEndLocation) routeContext.routeEndLocation = req.body.routeEndLocation;
      if (req.body.routeDuration) routeContext.routeDuration = req.body.routeDuration;
      if (req.body.vehicleOccupants) routeContext.vehicleOccupants = req.body.vehicleOccupants;
      if (req.body.finalDestination) routeContext.finalDestination = req.body.finalDestination;
      if (req.body.userThreatConfidence) routeContext.userThreatConfidence = req.body.userThreatConfidence;

      // Create video analysis
      const publicUrl = `/objects/${objectPath}`;
      const analysis = await storage.createVideoAnalysis({
        userId,
        filename,
        videoUrl: publicUrl,
        fileHash,
        fileSizeBytes,
        status: "processing",
        progress: 0,
        ...routeContext,
      });

      // Increment video usage count
      await storage.incrementVideoUsage(userId);

      // Start processing in background (non-blocking)
      (async () => {
        try {
          // Download the video from object storage for processing
          const bucketId = objectStorageService.getBucketId();
          const bucket = objectStorageClient.bucket(bucketId);
          const file = bucket.file(objectPath);
          
          const tmpVideoPath = path.join('/tmp', `${analysis.id}.mp4`);
          await file.download({ destination: tmpVideoPath });

          console.log(`[${analysis.id}] Starting AI-powered video processing...`);
          
          // Calculate file hash now during processing
          const { calculateFileHash } = await import('./videoHasher');
          const calculatedHash = await calculateFileHash(tmpVideoPath);
          await storage.updateVideoAnalysisHash(analysis.id, calculatedHash);

          const { processVideoWithAI } = await import('./videoProcessor');
          await processVideoWithAI(analysis.id, tmpVideoPath);

          // Clean up temporary file
          try {
            await unlink(tmpVideoPath);
          } catch (cleanupError) {
            console.warn(`[${analysis.id}] Failed to cleanup temp file:`, cleanupError);
          }
        } catch (error) {
          console.error(`[${analysis.id}] Error processing video:`, error);
          await storage.updateVideoAnalysisStatus(analysis.id, "failed");
        }
      })();

      res.json({
        id: analysis.id,
        status: "processing",
        message: "Video uploaded successfully. AI analysis has begun.",
      });
    } catch (error) {
      console.error("Error finalizing upload:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to finalize upload", details: error instanceof Error ? error.message : String(error) });
      }
    }
  });

  // Traditional HTTP upload endpoint (fallback for when direct-to-storage fails)
  app.post("/api/video-upload", upload.single('video'), isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const userId = req.user.id || req.user.claims?.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Check subscription and limits
      const isAdminUser = user.role === 'super_admin' || user.role === 'admin';
      if (!isAdminUser) {
        const subscription = await storage.getUserSubscription(userId);
        if (!subscription) {
          return res.status(403).json({ error: "Active subscription required" });
        }

        const usage = await storage.getCurrentVideoUsage(userId);
        const planOverride = await storage.getUserPlanOverride(userId);
        const videoLimit = planOverride?.videoLimitOverride !== null && planOverride?.videoLimitOverride !== undefined
          ? planOverride.videoLimitOverride
          : subscription.plan.videoLimit;
        
        if (videoLimit !== -1) {
          const currentCount = usage?.videoCount || 0;
          if (currentCount >= videoLimit) {
            return res.status(403).json({ 
              error: `Video limit reached. You have used ${currentCount} of ${videoLimit} videos this month.`,
              limit: videoLimit,
              used: currentCount
            });
          }
        }
      }

      // Upload to object storage
      const videoUrl = await objectStorageService.uploadFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      // Calculate file hash
      const tmpVideoPath = path.join('/tmp', `upload-${Date.now()}.mp4`);
      await writeFile(tmpVideoPath, req.file.buffer);
      const { calculateFileHash } = await import('./videoHasher');
      const fileHash = await calculateFileHash(tmpVideoPath);

      // Extract route context
      const routeContext: any = {};
      if (req.body.routeStartTime) routeContext.routeStartTime = new Date(req.body.routeStartTime);
      if (req.body.routeStartLocation) routeContext.routeStartLocation = req.body.routeStartLocation;
      if (req.body.routeEndLocation) routeContext.routeEndLocation = req.body.routeEndLocation;
      if (req.body.routeDuration) routeContext.routeDuration = req.body.routeDuration;
      if (req.body.vehicleOccupants) routeContext.vehicleOccupants = req.body.vehicleOccupants;
      if (req.body.finalDestination) routeContext.finalDestination = req.body.finalDestination;
      if (req.body.userThreatConfidence) routeContext.userThreatConfidence = req.body.userThreatConfidence;

      // Create analysis
      const analysis = await storage.createVideoAnalysis({
        userId,
        filename: req.file.originalname,
        videoUrl,
        fileHash,
        fileSizeBytes: req.file.size,
        status: "processing",
        progress: 0,
        ...routeContext,
      });

      // Increment usage
      await storage.incrementVideoUsage(userId);

      // Start processing in background
      (async () => {
        try {
          const { processVideoWithAI } = await import('./videoProcessor');
          await processVideoWithAI(analysis.id, tmpVideoPath);
          await unlink(tmpVideoPath);
        } catch (error) {
          console.error(`[${analysis.id}] Processing error:`, error);
          await storage.updateVideoAnalysisStatus(analysis.id, "failed");
          try {
            await unlink(tmpVideoPath);
          } catch {}
        }
      })();

      res.json({
        id: analysis.id,
        status: "processing",
        message: "Video uploaded successfully. AI analysis has begun.",
      });
    } catch (error) {
      console.error("Error uploading video:", error);
      res.status(500).json({ error: "Failed to upload video", details: error instanceof Error ? error.message : String(error) });
    }
  });

  // Validate video and detect codec before processing
  app.post("/api/video-validate", upload.single('video'), isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const userId = req.user.id || req.user.claims?.sub;

      // Get user to check role
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Super Admin and Admin have unlimited video access for testing
      const isAdminUser = user.role === 'super_admin' || user.role === 'admin';

      // Check subscription and video limits (skip for admins)
      if (!isAdminUser) {
        const subscription = await storage.getUserSubscription(userId);
        if (!subscription) {
          return res.status(403).json({ error: "Active subscription required to upload videos" });
        }

        const usage = await storage.getCurrentVideoUsage(userId);
        
        // Check for user-specific overrides FIRST, then fall back to plan defaults
        const planOverride = await storage.getUserPlanOverride(userId);
        const videoLimit = planOverride?.videoLimitOverride !== null && planOverride?.videoLimitOverride !== undefined
          ? planOverride.videoLimitOverride
          : subscription.plan.videoLimit;
        
        if (videoLimit !== -1) { // -1 means unlimited
          const currentCount = usage?.videoCount || 0;
          if (currentCount >= videoLimit) {
            return res.status(403).json({ 
              error: `Video limit reached. You have used ${currentCount} of ${videoLimit} videos this month.`,
              limit: videoLimit,
              used: currentCount
            });
          }
        }
      }

      // Save video temporarily for codec detection
      const tmpVideoPath = path.join('/tmp', `validate-${Date.now()}.mp4`);
      await writeFile(tmpVideoPath, req.file.buffer);

      try {
        // Detect codec and get metadata
        const { detectVideoCodec } = await import('./codecDetector');
        const codecInfo = await detectVideoCodec(tmpVideoPath);

        // Return codec info for user confirmation
        res.json({
          filename: req.file.originalname,
          size: req.file.size,
          ...codecInfo,
        });
      } finally {
        // Clean up temporary file
        try {
          await unlink(tmpVideoPath);
        } catch (cleanupError) {
          console.warn("Failed to cleanup temp validation file:", cleanupError);
        }
      }
    } catch (error) {
      console.error("Error validating video:", error);
      // Ensure we always return JSON, never HTML
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to validate video", details: error instanceof Error ? error.message : String(error) });
      }
    }
  });

  // Upload video file directly and create analysis
  app.post("/api/video-upload", upload.single('video'), isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const userId = req.user.id || req.user.claims?.sub;

      // Get user to check role
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ error: "User not found" });
      }

      // Super Admin and Admin have unlimited video access for testing
      const isAdminUser = user.role === 'super_admin' || user.role === 'admin';

      // Check subscription and video limits (skip for admins)
      if (!isAdminUser) {
        const subscription = await storage.getUserSubscription(userId);
        if (!subscription) {
          return res.status(403).json({ error: "Active subscription required to upload videos" });
        }

        const usage = await storage.getCurrentVideoUsage(userId);
        
        // Check for user-specific overrides FIRST, then fall back to plan defaults
        const planOverride = await storage.getUserPlanOverride(userId);
        const videoLimit = planOverride?.videoLimitOverride !== null && planOverride?.videoLimitOverride !== undefined
          ? planOverride.videoLimitOverride
          : subscription.plan.videoLimit;
        
        if (videoLimit !== -1) { // -1 means unlimited
          const currentCount = usage?.videoCount || 0;
          if (currentCount >= videoLimit) {
            return res.status(403).json({ 
              error: `Video limit reached. You have used ${currentCount} of ${videoLimit} videos this month.`,
              limit: videoLimit,
              used: currentCount
            });
          }
        }
      }

      // Calculate file hash for duplicate detection
      const { calculateBufferHash } = await import('./videoHasher');
      const fileHash = calculateBufferHash(req.file.buffer);
      const fileSizeBytes = req.file.size;

      // Check for duplicates by hash
      const duplicatesByHash = await storage.findVideosByHash(fileHash);
      
      // Check for duplicates by filename (user's own videos only)
      const duplicatesByFilename = await storage.findVideosByFilename(req.file.originalname, userId);

      // Build duplicate warnings
      const duplicateWarnings = [];
      if (duplicatesByHash.length > 0) {
        const userOwnDuplicate = duplicatesByHash.find(v => v.userId === userId);
        if (userOwnDuplicate) {
          duplicateWarnings.push({
            type: 'exact_duplicate',
            message: `This exact file (${req.file.originalname}) was uploaded before on ${new Date(userOwnDuplicate.uploadedAt).toLocaleDateString()}`,
            analysisId: userOwnDuplicate.id
          });
        } else {
          duplicateWarnings.push({
            type: 'possible_duplicate',
            message: 'This video file may have been uploaded by another user (identical file hash detected)'
          });
        }
      } else if (duplicatesByFilename.length > 0) {
        // Same filename but different content (different hash)
        duplicateWarnings.push({
          type: 'filename_match',
          message: `You have uploaded ${duplicatesByFilename.length} video(s) with the name "${req.file.originalname}" before (different file content)`
        });
      }

      // Upload file to object storage
      const objectPath = await objectStorageService.uploadFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      // Extract route context from request body
      const routeContext: any = {};
      if (req.body.routeStartLocation) routeContext.routeStartLocation = req.body.routeStartLocation;
      if (req.body.routeEndLocation) routeContext.routeEndLocation = req.body.routeEndLocation;
      if (req.body.routeStartTime) routeContext.routeStartTime = new Date(req.body.routeStartTime);
      if (req.body.routeDuration) routeContext.routeDuration = req.body.routeDuration;
      if (req.body.vehicleOccupants) routeContext.vehicleOccupants = req.body.vehicleOccupants;
      if (req.body.finalDestination) routeContext.finalDestination = req.body.finalDestination;
      if (req.body.userThreatConfidence) routeContext.userThreatConfidence = req.body.userThreatConfidence;

      // Create video analysis with route context, hash, and file size
      const analysis = await storage.createVideoAnalysis({
        userId,
        filename: req.file.originalname,
        videoUrl: objectPath,
        fileHash,
        fileSizeBytes,
        status: "processing",
        progress: 0,
        ...routeContext,
      });

      // Increment video usage count
      await storage.incrementVideoUsage(userId);

      // Use AI-powered processing with real video analysis
      // Save video temporarily for ffmpeg processing
      const tmpVideoPath = path.join('/tmp', `video-${analysis.id}.mp4`);
      await writeFile(tmpVideoPath, req.file.buffer);

      // Start AI video processing in background
      processVideoWithAI(analysis.id, tmpVideoPath)
        .catch(error => {
          console.error("Background AI processing error:", error);
        })
        .finally(async () => {
          // Clean up temporary video file
          try {
            await unlink(tmpVideoPath);
          } catch (cleanupError) {
            console.warn("Failed to cleanup temp video:", cleanupError);
          }
        });

      // Return analysis with duplicate warnings and file hash
      res.status(201).json({
        ...analysis,
        duplicateWarnings: duplicateWarnings.length > 0 ? duplicateWarnings : undefined,
        fileHash,  // Include hash in response for user transparency
      });
    } catch (error) {
      console.error("Error uploading video:", error);
      // Ensure we always return JSON, never HTML
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to upload video", details: error instanceof Error ? error.message : String(error) });
      }
    }
  });

  // Search for duplicate videos by file hash (authenticated users)
  app.get("/api/video-analyses/duplicates/:hash", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { hash } = req.params;
      const userId = req.user.id || req.user.claims?.sub;
      
      // Validate hash format (SHA-256 is 64 hex characters)
      if (!hash || hash.length !== 64 || !/^[a-f0-9]{64}$/i.test(hash)) {
        return res.status(400).json({ error: "Invalid hash format. Expected 64-character SHA-256 hex string." });
      }

      // Find all videos with this hash
      const duplicates = await storage.findVideosByHash(hash);
      
      // Privacy-preserving response: separate own videos from others
      const ownVideos = duplicates.filter(v => v.userId === userId);
      const otherVideos = duplicates.filter(v => v.userId !== userId);
      
      res.json({
        hash,
        totalMatches: duplicates.length,
        ownVideos: ownVideos.map(v => ({
          id: v.id,
          filename: v.filename,
          uploadedAt: v.uploadedAt,
          status: v.status,
          duration: v.duration,
          fileHash: v.fileHash,
          fileSizeBytes: v.fileSizeBytes,
        })),
        otherVideosCount: otherVideos.length, // Just the count, no details (privacy)
        message: otherVideos.length > 0 
          ? `Found ${otherVideos.length} identical video(s) uploaded by other user(s)`
          : ownVideos.length > 1
            ? "You have uploaded this exact video multiple times"
            : ownVideos.length === 1
              ? "This is the only instance of this video"
              : "No videos found with this hash"
      });
    } catch (error) {
      console.error("Error searching for duplicate videos:", error);
      res.status(500).json({ error: "Failed to search for duplicates" });
    }
  });

  // Get all video analyses (for current user)
  app.get("/api/video-analyses", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const analyses = await storage.getVideoAnalysesByUserId(userId);
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching video analyses:", error);
      res.status(500).json({ error: "Failed to fetch video analyses" });
    }
  });

  // Get specific video analysis with vehicles
  app.get("/api/video-analyses/:id", async (req, res) => {
    try {
      const analysis = await storage.getVideoAnalysisWithVehicles(req.params.id);
      
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      res.json(analysis);
    } catch (error) {
      console.error("Error fetching video analysis:", error);
      res.status(500).json({ error: "Failed to fetch video analysis" });
    }
  });

  // Regenerate AI analysis report for an existing analysis
  app.post("/api/video-analyses/:id/regenerate-ai-report", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id || req.user.claims?.sub;

      // Get the analysis to verify ownership and that it's completed
      const analysis = await storage.getVideoAnalysisWithVehicles(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      // Verify ownership
      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this analysis" });
      }

      // Verify analysis is completed
      if (analysis.status !== 'completed') {
        return res.status(400).json({ error: "Analysis must be completed before generating AI report" });
      }

      console.log(`[${id}] Regenerating AI analysis report...`);
      console.log(`[${id}] Analysis has ${analysis.vehicles?.length || 0} vehicles detected`);

      // Generate AI analysis report
      const { AIAnalysisAgent } = await import('./aiAnalysisAgent');
      const aiAnalysisAgent = new AIAnalysisAgent();
      const aiReport = await aiAnalysisAgent.generateComprehensiveReport(analysis);
      await storage.updateVideoAnalysisAIReport(id, aiReport);

      console.log(`[${id}] AI analysis report regenerated successfully (${aiReport.length} characters)`);

      // Return the updated analysis
      const updatedAnalysis = await storage.getVideoAnalysisWithVehicles(id);
      res.json(updatedAnalysis);
    } catch (error) {
      console.error("Error regenerating AI report:", error);
      res.status(500).json({ error: "Failed to regenerate AI report" });
    }
  });

  // Generate PDF report for a video analysis
  app.get("/api/video-analyses/:id/report", isAuthenticatedCombined, requireFullAccount, async (req: any, res) => {
    try {
      const analysis = await storage.getVideoAnalysisWithVehicles(req.params.id);
      
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      // Verify the analysis belongs to the current user (unless admin)
      const userId = req.user.id || req.user.claims?.sub;
      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this analysis" });
      }

      console.log(`Generating PDF for analysis ${analysis.id}`);
      console.log(`Analysis has ${analysis.vehicles?.length || 0} vehicles`);
      console.log(`AI Analysis Report: ${analysis.aiAnalysisReport ? `YES (${analysis.aiAnalysisReport.length} chars)` : 'NO'}`);
      if (analysis.aiAnalysisReport) {
        console.log(`AI Report preview:`, analysis.aiAnalysisReport.substring(0, 200));
      }
      if (analysis.vehicles && analysis.vehicles.length > 0) {
        console.log(`First vehicle:`, analysis.vehicles[0]);
        const platesCount = analysis.vehicles.reduce((sum, v) => sum + (v.plates?.length || 0), 0);
        console.log(`Total plates across all vehicles: ${platesCount}`);
      }

      // Set response headers for PDF download BEFORE generating PDF
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="threat-analysis-${analysis.id}.pdf"`);

      const pdfGenerator = new PDFReportGenerator();
      const pdfDoc = await pdfGenerator.generateReport(analysis);

      // Pipe the PDF document to the response, then end it
      pdfDoc.pipe(res);
      pdfDoc.end();
      
      console.log(`PDF generation completed for analysis ${analysis.id}`);
    } catch (error) {
      console.error("Error generating PDF report:", error);
      res.status(500).json({ error: "Failed to generate PDF report" });
    }
  });

  // Delete video analysis
  app.delete("/api/video-analyses/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id || req.user.claims?.sub;

      // Get the analysis to verify ownership
      const analysis = await storage.getVideoAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      // Verify the analysis belongs to the current user (unless admin)
      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this analysis" });
      }

      // Delete the analysis (cascade will delete vehicles, plates, labels, etc.)
      await storage.deleteVideoAnalysis(id);

      res.json({ message: "Analysis deleted successfully" });
    } catch (error) {
      console.error("Error deleting video analysis:", error);
      res.status(500).json({ error: "Failed to delete video analysis" });
    }
  });

  // ============================================================================
  // Vehicle Labels Management
  // ============================================================================

  // Add or update a label for a vehicle
  app.post("/api/vehicles/:vehicleId/label", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { vehicleId } = req.params;
      const userId = req.user.id || req.user.claims?.sub;
      const { statusTagId, notes } = req.body;

      // Note: aiThreatLevel is NOT accepted from client - it should be set during analysis
      // and is read-only from the user's perspective

      // Verify the vehicle exists and belongs to one of the user's analyses
      const vehicle = await storage.getVehicleById(vehicleId);
      if (!vehicle) {
        return res.status(404).json({ error: "Vehicle not found" });
      }

      // Get the analysis to verify ownership
      const analysis = await storage.getVideoAnalysis(vehicle.analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this vehicle" });
      }

      // Check if a label already exists for this vehicle from this user
      const existingLabels = await storage.getVehicleLabels(vehicleId);
      const existingLabel = existingLabels.find(l => l.userId === userId);
      
      // AI threat level is only calculated on first label creation and then becomes immutable
      let aiThreatLevel: string | null = null;
      
      if (!existingLabel) {
        // Calculate AI threat level based on vehicle appearance count in the analysis
        // This is done server-side to prevent user manipulation
        const analysisVehicles: VehicleWithPlates[] = await storage.getVehiclesByAnalysisId(analysis.id);
        
        // Count appearances of this vehicle's plate number
        let appearanceCount = 1;
        const vehiclePlate = vehicle.plates?.[0]?.plateNumber;
        if (vehiclePlate && analysisVehicles) {
          appearanceCount = analysisVehicles.filter(v => 
            v.plates?.some(p => p.plateNumber === vehiclePlate)
          ).length;
        }
        
        // Calculate AI threat level based on appearance count
        if (appearanceCount >= 5) {
          aiThreatLevel = 'critical';
        } else if (appearanceCount >= 3) {
          aiThreatLevel = 'high';
        } else if (appearanceCount >= 2) {
          aiThreatLevel = 'medium';
        } else {
          aiThreatLevel = 'low';
        }
      } else {
        // Preserve existing AI threat level (immutable)
        aiThreatLevel = existingLabel.aiThreatLevel;
      }

      // Add or update the label - aiThreatLevel is auto-calculated once and immutable
      const vehicleLabel = await storage.addVehicleLabel({
        vehicleId,
        userId,
        statusTagId: statusTagId || null,
        aiThreatLevel,
        notes: notes || null,
      });

      res.json(vehicleLabel);
    } catch (error) {
      console.error("Error adding vehicle label:", error);
      res.status(500).json({ error: "Failed to add vehicle label" });
    }
  });

  // Get labels for a vehicle
  app.get("/api/vehicles/:vehicleId/labels", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { vehicleId } = req.params;
      const labels = await storage.getVehicleLabels(vehicleId);
      res.json(labels);
    } catch (error) {
      console.error("Error fetching vehicle labels:", error);
      res.status(500).json({ error: "Failed to fetch vehicle labels" });
    }
  });

  // Delete a vehicle label
  app.delete("/api/vehicles/:vehicleId/label/:labelId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { labelId } = req.params;
      const userId = req.user.id || req.user.claims?.sub;

      // Get the label to verify ownership
      const label = await storage.getVehicleLabelById(labelId);
      if (!label) {
        return res.status(404).json({ error: "Label not found" });
      }

      // Verify the label belongs to the current user (unless admin)
      if (label.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this label" });
      }

      await storage.deleteVehicleLabel(labelId);
      res.json({ message: "Label deleted successfully" });
    } catch (error) {
      console.error("Error deleting vehicle label:", error);
      res.status(500).json({ error: "Failed to delete vehicle label" });
    }
  });

  // ============================================================================
  // Video Metadata Management
  // ============================================================================

  // Update video metadata (Available to all users)
  app.patch("/api/video-analyses/:id/metadata", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.id || req.user.claims?.sub;

      // Verify the analysis belongs to the current user (unless admin)
      const analysis = await storage.getVideoAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this analysis" });
      }

      const {
        latitude,
        longitude,
        locationName,
        recordedAt,
        cameraSource,
        weatherConditions,
        tags,
        notes,
      } = req.body;

      await storage.updateVideoMetadata(id, {
        latitude,
        longitude,
        locationName,
        recordedAt,
        cameraSource,
        weatherConditions,
        tags,
        notes,
      });

      // Return updated analysis
      const updated = await storage.getVideoAnalysis(id);
      res.json(updated);
    } catch (error) {
      console.error("Error updating video metadata:", error);
      res.status(500).json({ error: "Failed to update video metadata" });
    }
  });

  // ============================================================================
  // User Preferences
  // ============================================================================

  // Get user preferences
  app.get("/api/user/preferences", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const preferences = await storage.getUserPreferences(userId);
      
      // Return default preferences if none exist
      if (!preferences) {
        return res.json({
          analysisGroupBy: 'none',
          analysisSortBy: 'date_desc',
          analysisViewMode: 'grid',
        });
      }
      
      res.json(preferences);
    } catch (error) {
      console.error("Error fetching user preferences:", error);
      res.status(500).json({ error: "Failed to fetch preferences" });
    }
  });

  // Update user preferences
  app.put("/api/user/preferences", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const { analysisGroupBy, analysisSortBy, analysisViewMode } = req.body;
      
      const preferences = await storage.upsertUserPreferences(userId, {
        analysisGroupBy,
        analysisSortBy,
        analysisViewMode,
      });
      
      res.json(preferences);
    } catch (error) {
      console.error("Error updating user preferences:", error);
      res.status(500).json({ error: "Failed to update preferences" });
    }
  });

  // ============================================================================
  // STATUS TAGS ROUTES (User-Defined Workflow Status)
  // ============================================================================

  // Get user's status tags
  app.get("/api/status-tags", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const tags = await storage.getUserStatusTags(userId);
      res.json(tags);
    } catch (error) {
      console.error("Error fetching status tags:", error);
      res.status(500).json({ error: "Failed to fetch status tags" });
    }
  });

  // Create new status tag
  app.post("/api/status-tags", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      
      const tag = await storage.createStatusTag({
        userId,
        name: req.body.name,
        color: req.body.color,
        description: req.body.description,
        sortOrder: req.body.sortOrder || 0,
      });
      
      res.json(tag);
    } catch (error) {
      console.error("Error creating status tag:", error);
      res.status(500).json({ error: "Failed to create status tag" });
    }
  });

  // Update status tag
  app.patch("/api/status-tags/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const tag = await storage.getStatusTag(req.params.id);
      
      if (!tag) {
        return res.status(404).json({ error: "Status tag not found" });
      }
      
      if (tag.userId !== userId) {
        return res.status(403).json({ error: "Forbidden - not your tag" });
      }
      
      await storage.updateStatusTag(req.params.id, req.body);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating status tag:", error);
      res.status(500).json({ error: "Failed to update status tag" });
    }
  });

  // Delete status tag (soft delete)
  app.delete("/api/status-tags/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      const tag = await storage.getStatusTag(req.params.id);
      
      if (!tag) {
        return res.status(404).json({ error: "Status tag not found" });
      }
      
      if (tag.userId !== userId) {
        return res.status(403).json({ error: "Forbidden - not your tag" });
      }
      
      await storage.deleteStatusTag(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting status tag:", error);
      res.status(500).json({ error: "Failed to delete status tag" });
    }
  });

  // ============================================================================
  // THREAT REGISTRY ROUTES
  // ============================================================================

  // Get aggregated threats from user's analyses (dynamic view)
  app.get("/api/threats/aggregated", isAuthenticatedCombined, async (req: any, res) => {
    try {
      // Get current user ID
      let userId: string;
      if (req.user?.claims?.sub) {
        userId = req.user.claims.sub;
      } else if (req.user?.id) {
        userId = req.user.id;
      } else {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const threats = await storage.getAggregatedThreatsFromAnalyses(userId);
      res.json(threats);
    } catch (error) {
      console.error("Error fetching aggregated threats:", error);
      res.status(500).json({ error: "Failed to fetch aggregated threats" });
    }
  });

  // Get all threat registry entries (all users can view)
  app.get("/api/threat-registry", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const entries = await storage.getAllThreatRegistryEntries();
      res.json(entries);
    } catch (error) {
      console.error("Error fetching threat registry:", error);
      res.status(500).json({ error: "Failed to fetch threat registry" });
    }
  });

  // Get single threat registry entry with appearances
  app.get("/api/threat-registry/:id", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      const entry = await storage.getThreatRegistryEntryWithAppearances(id);
      
      if (!entry) {
        return res.status(404).json({ error: "Threat registry entry not found" });
      }
      
      res.json(entry);
    } catch (error) {
      console.error("Error fetching threat registry entry:", error);
      res.status(500).json({ error: "Failed to fetch threat registry entry" });
    }
  });

  // Create threat registry entry (threat analysts and admins only)
  app.post("/api/threat-registry", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req: any, res) => {
    try {
      const userId = req.user.id || req.user.claims?.sub;
      
      // Check if plate already exists in registry
      const existing = await storage.getThreatRegistryByPlate(req.body.plateNumber);
      if (existing) {
        return res.status(409).json({ error: "Threat already registered with this plate number" });
      }
      
      const entry = await storage.createThreatRegistryEntry({
        ...req.body,
        registeredBy: userId,
      });
      
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating threat registry entry:", error);
      res.status(500).json({ error: "Failed to create threat registry entry" });
    }
  });

  // Update threat registry entry (threat analysts and admins only)
  app.patch("/api/threat-registry/:id", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      await storage.updateThreatRegistryEntry(id, req.body);
      res.json({ message: "Threat registry entry updated successfully" });
    } catch (error) {
      console.error("Error updating threat registry entry:", error);
      res.status(500).json({ error: "Failed to update threat registry entry" });
    }
  });

  // Delete threat registry entry (admin only)
  app.delete("/api/threat-registry/:id", isAdminCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      await storage.deleteThreatRegistryEntry(id);
      res.json({ message: "Threat registry entry deleted successfully" });
    } catch (error) {
      console.error("Error deleting threat registry entry:", error);
      res.status(500).json({ error: "Failed to delete threat registry entry" });
    }
  });

  // Add appearance to existing registry entry (threat analysts and admins only)
  app.post("/api/threat-registry/:registryId/appearances", isAuthenticatedCombined, isThreatAnalystOrAdminCombined, async (req: any, res) => {
    try {
      const { registryId } = req.params;
      
      const appearance = await storage.addThreatRegistryAppearance({
        registryId,
        ...req.body,
      });
      
      res.status(201).json(appearance);
    } catch (error) {
      console.error("Error adding threat registry appearance:", error);
      res.status(500).json({ error: "Failed to add threat registry appearance" });
    }
  });

  // ============================================================================
  // Video Streaming
  // ============================================================================

  // Stream video file
  // Diagnostic endpoint to list files in object storage (admin only)
  app.get("/api/debug/object-storage-files", isAdminCombined, async (req: any, res) => {
    try {
      const bucketId = objectStorageService.getBucketId();
      const { objectStorageClient } = await import("./objectStorage");
      const bucket = objectStorageClient.bucket(bucketId);
      const [files] = await bucket.getFiles({ prefix: '.private/' });
      
      const fileList = files.map(file => ({
        name: file.name,
        size: file.metadata.size,
        created: file.metadata.timeCreated,
      }));
      
      res.json({
        bucketId,
        fileCount: fileList.length,
        files: fileList,
      });
    } catch (error) {
      console.error("Error listing object storage files:", error);
      res.status(500).json({ error: "Failed to list files" });
    }
  });

  app.get("/api/video-stream/:analysisId", isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { analysisId } = req.params;
      const userId = req.user.id || req.user.claims?.sub;
      
      // Get the analysis to verify ownership and get video URL
      const analysis = await storage.getVideoAnalysis(analysisId);
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }
      
      // Verify the analysis belongs to the current user (unless admin)
      if (analysis.userId !== userId && !req.user.isAdmin) {
        return res.status(403).json({ error: "Unauthorized access to this video" });
      }
      
      // Get the video file from object storage
      try {
        const file = await objectStorageService.getObjectEntityFile(analysis.videoUrl);
        const [metadata] = await file.getMetadata();
        
        // Set appropriate headers for video streaming
        res.setHeader('Content-Type', metadata.contentType || 'video/mp4');
        res.setHeader('Accept-Ranges', 'bytes');
        
        // Check if range request (for seeking)
        const range = req.headers.range;
        if (range && metadata.size) {
          const parts = range.replace(/bytes=/, "").split("-");
          const start = parseInt(parts[0], 10);
          const fileSize = typeof metadata.size === 'string' ? parseInt(metadata.size, 10) : metadata.size;
          const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
          const chunksize = (end - start) + 1;
          
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${metadata.size}`);
          res.setHeader('Content-Length', chunksize);
          
          const stream = file.createReadStream({ start, end });
          stream.pipe(res);
        } else {
          // Full file download
          if (metadata.size) {
            res.setHeader('Content-Length', metadata.size);
          }
          objectStorageService.downloadObject(file, res);
        }
      } catch (error: any) {
        console.error("Error streaming video:", error);
        if (error.name === 'ObjectNotFoundError') {
          return res.status(404).json({ error: "Video file not found" });
        }
        return res.status(500).json({ error: "Failed to stream video" });
      }
    } catch (error) {
      console.error("Error in video stream endpoint:", error);
      res.status(500).json({ error: "Failed to stream video" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
