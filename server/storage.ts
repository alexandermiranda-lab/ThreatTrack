import {
  users,
  subscriptionPlans,
  userSubscriptions,
  videoUsage,
  userPlanOverrides,
  videoAnalyses,
  detectedVehicles,
  licensePlates,
  statusTags,
  vehicleLabels,
  threatTypes,
  threatTypeTuningConfigs,
  intelligenceFeatures,
  analysisConfigurations,
  secureFileShares,
  userPreferences,
  threatRegistry,
  threatRegistryAppearances,
  analystReviewRequests,
  userAnalysisShares,
  passwordResetTokens,
  type User,
  type UpsertUser,
  type SubscriptionPlan,
  type InsertSubscriptionPlan,
  type UserSubscription,
  type InsertUserSubscription,
  type VideoUsage,
  type InsertVideoUsage,
  type UserPlanOverride,
  type InsertUserPlanOverride,
  type VideoAnalysis,
  type InsertVideoAnalysis,
  type DetectedVehicle,
  type InsertDetectedVehicle,
  type LicensePlate,
  type InsertLicensePlate,
  type StatusTag,
  type InsertStatusTag,
  type VehicleLabel,
  type InsertVehicleLabel,
  type ThreatType,
  type InsertThreatType,
  type ThreatTypeTuningConfig,
  type InsertThreatTypeTuningConfig,
  type UpdateThreatTypeTuningConfig,
  type IntelligenceFeature,
  type InsertIntelligenceFeature,
  type AnalysisConfiguration,
  type InsertAnalysisConfiguration,
  type SecureFileShare,
  type InsertSecureFileShare,
  type UserPreferences,
  type InsertUserPreferences,
  type VideoMetadata,
  type AnalysisWithVehicles,
  type VehicleWithPlates,
  type UserWithSubscription,
  type SubscriptionWithPlan,
  type ThreatRegistry,
  type InsertThreatRegistry,
  type UpdateThreatRegistry,
  type ThreatRegistryAppearance,
  type InsertThreatRegistryAppearance,
  type ThreatRegistryWithAppearances,
  type AnalystReviewRequest,
  type InsertAnalystReviewRequest,
  type UpdateAnalystReviewRequest,
  type UserAnalysisShare,
  type InsertUserAnalysisShare,
  type UpdateUserAnalysisShare,
  type Investigation,
  type InsertInvestigation,
  type UpdateInvestigation,
  type InvestigationAnalysis,
  type InsertInvestigationAnalysis,
  type InvestigationWithAnalyses,
  type InvestigationEvidence,
  type InsertInvestigationEvidence,
  type UpdateInvestigationEvidence,
  type InvestigationTemplate,
  type InsertInvestigationTemplate,
  type InvestigationPhase,
  type InsertInvestigationPhase,
  type UpdateInvestigationPhase,
  type InvestigationTactic,
  type InsertInvestigationTactic,
  investigations,
  investigationAnalyses,
  investigationEvidence,
  investigationTemplates,
  investigationPhases,
  investigationTactics,
  crossAnalysisCorrelations,
  type CrossAnalysisCorrelation,
  communityAnalysisShares,
  analysisReferences,
  threatValidations,
  analysisVersionComparisons,
  type CommunityAnalysisShare,
  type InsertCommunityAnalysisShare,
  type AnalysisReference,
  type InsertAnalysisReference,
  type ThreatValidation,
  type InsertThreatValidation,
  type AnalysisVersionComparison,
  type InsertAnalysisVersionComparison,
  communityMemberships,
  communityPreferences,
  consentAudits,
  communityMetrics,
  type CommunityMembership,
  type InsertCommunityMembership,
  type UpdateCommunityMembership,
  type CommunityPreferences,
  type InsertCommunityPreferences,
  type UpdateCommunityPreferences,
  type ConsentAudit,
  type InsertConsentAudit,
  type CommunityMetrics,
  type InsertCommunityMetrics,
  communityCategories,
  communityPosts,
  communityComments,
  communityReactions,
  communityTags,
  postTags,
  communityFlags,
  moderationLogs,
  userCommunityReputation,
  auditLogs,
  type AuditLog,
  type InsertAuditLog,
  type PasswordResetToken,
  type InsertPasswordResetToken,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, lt, inArray, sql as drizzleSql, sql, or, asc, like } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: Partial<User> & { email: string; firstName: string; lastName: string; passwordHash?: string; role?: string }): Promise<User>;
  updateUser(userId: string, updates: Partial<User>): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  updateUserAdmin(userId: string, isAdmin: boolean): Promise<void>;
  updateUserRole(userId: string, role: string): Promise<void>;
  getUserWithSubscription(userId: string): Promise<UserWithSubscription | undefined>;

  // Subscription Plans
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  getSubscriptionPlan(id: string): Promise<SubscriptionPlan | undefined>;
  getAllSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getActiveSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  updateSubscriptionPlan(id: string, updates: Partial<InsertSubscriptionPlan>): Promise<void>;
  deleteSubscriptionPlan(id: string): Promise<void>;

  // User Subscriptions
  createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription>;
  getUserSubscription(userId: string): Promise<SubscriptionWithPlan | undefined>;
  updateUserSubscription(id: string, updates: Partial<InsertUserSubscription>): Promise<void>;
  cancelUserSubscription(id: string): Promise<void>;
  getAllUserSubscriptions(): Promise<(UserSubscription & { user: User; plan: SubscriptionPlan })[]>;

  // Video Usage
  getCurrentVideoUsage(userId: string): Promise<VideoUsage | undefined>;
  createVideoUsage(usage: InsertVideoUsage): Promise<VideoUsage>;
  incrementVideoUsage(userId: string): Promise<void>;

  // User Plan Overrides
  getUserPlanOverride(userId: string): Promise<UserPlanOverride | undefined>;
  getAllUserPlanOverrides(): Promise<(UserPlanOverride & { user: User })[]>;
  createUserPlanOverride(override: InsertUserPlanOverride): Promise<UserPlanOverride>;
  updateUserPlanOverride(userId: string, updates: Partial<InsertUserPlanOverride>): Promise<void>;
  deleteUserPlanOverride(userId: string): Promise<void>;
  bulkCreateUserPlanOverrides(overrides: InsertUserPlanOverride[]): Promise<UserPlanOverride[]>;

  // Video Analysis
  createVideoAnalysis(analysis: InsertVideoAnalysis): Promise<VideoAnalysis>;
  getVideoAnalysis(id: string): Promise<VideoAnalysis | undefined>;
  getAllVideoAnalyses(): Promise<VideoAnalysis[]>;
  getVideoAnalysesByUserId(userId: string): Promise<VideoAnalysis[]>;
  getVideoAnalysisWithVehicles(id: string): Promise<AnalysisWithVehicles | undefined>;
  getStuckVideoAnalyses(): Promise<VideoAnalysis[]>;
  updateVideoAnalysisStatus(id: string, status: string, progress: number, errorMessage?: string): Promise<void>;
  completeVideoAnalysis(id: string, frameCount: number, duration: number): Promise<void>;
  updateVideoAnalysisAIReport(id: string, aiReport: string): Promise<void>;
  updateVideoAnalysisMetrics(id: string, metrics: any): Promise<void>;
  deleteVideoAnalysis(id: string): Promise<void>;
  
  // Video Duplicate Detection
  findVideosByHash(fileHash: string): Promise<VideoAnalysis[]>;
  findVideosByFilename(filename: string, userId?: string): Promise<VideoAnalysis[]>;

  // Detected Vehicles
  createDetectedVehicle(vehicle: InsertDetectedVehicle): Promise<DetectedVehicle>;
  getVehicleById(id: string): Promise<DetectedVehicle | undefined>;
  getVehiclesByAnalysisId(analysisId: string): Promise<VehicleWithPlates[]>;
  deleteVehiclesByAnalysisId(analysisId: string): Promise<void>;

  // License Plates
  createLicensePlate(plate: InsertLicensePlate): Promise<LicensePlate>;

  // Vehicle Labels
  addVehicleLabel(label: InsertVehicleLabel): Promise<VehicleLabel>;
  getVehicleLabels(vehicleId: string): Promise<VehicleLabel[]>;
  getVehicleLabelById(id: string): Promise<VehicleLabel | undefined>;
  deleteVehicleLabel(id: string): Promise<void>;

  // Security - Password Management
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  getUserByEmail(email: string): Promise<User | undefined>;

  // Security - Two-Factor Authentication
  update2FASecret(userId: string, secret: string | null, enabled: boolean, backupCodes?: string[]): Promise<void>;
  get2FAStatus(userId: string): Promise<{ enabled: boolean; secret: string | null; backupCodes: string[] | null }>;
  use2FABackupCode(userId: string, remainingCodes: string[]): Promise<void>;

  // Security - Secure File Sharing
  createSecureFileShare(share: InsertSecureFileShare): Promise<SecureFileShare>;
  getSecureFileShare(id: string): Promise<SecureFileShare | undefined>;
  getUserFileShares(userId: string): Promise<SecureFileShare[]>;
  incrementFileShareAccess(id: string, ipAddress: string): Promise<void>;
  deactivateFileShare(id: string): Promise<void>;
  cleanupExpiredFileShares(): Promise<void>;
  
  // User Preferences
  getUserPreferences(userId: string): Promise<UserPreferences | undefined>;
  upsertUserPreferences(userId: string, preferences: Partial<InsertUserPreferences>): Promise<UserPreferences>;
  
  // Video Metadata Management
  updateVideoMetadata(analysisId: string, metadata: VideoMetadata): Promise<void>;
  
  // Threat Registry
  createThreatRegistryEntry(entry: InsertThreatRegistry): Promise<ThreatRegistry>;
  getThreatRegistryEntry(id: string): Promise<ThreatRegistry | undefined>;
  getThreatRegistryByPlate(plateNumber: string): Promise<ThreatRegistry | undefined>;
  getThreatRegistryEntryWithAppearances(id: string): Promise<ThreatRegistryWithAppearances | undefined>;
  getAllThreatRegistryEntries(userId?: string): Promise<ThreatRegistryWithAppearances[]>;
  updateThreatRegistryEntry(id: string, updates: UpdateThreatRegistry): Promise<void>;
  deleteThreatRegistryEntry(id: string): Promise<void>;
  
  // Threat Registry Appearances
  addThreatRegistryAppearance(appearance: InsertThreatRegistryAppearance): Promise<ThreatRegistryAppearance>;
  getThreatRegistryAppearances(registryId: string): Promise<ThreatRegistryAppearance[]>;

  // Status Tags (User-Defined Workflow Status)
  createStatusTag(tag: InsertStatusTag): Promise<StatusTag>;
  getUserStatusTags(userId: string): Promise<StatusTag[]>;
  getStatusTag(id: string): Promise<StatusTag | undefined>;
  updateStatusTag(id: string, updates: Partial<InsertStatusTag>): Promise<void>;
  deleteStatusTag(id: string): Promise<void>;

  // Threat Type Tuning Configurations
  getThreatTypeTuningConfig(threatTypeId: string): Promise<ThreatTypeTuningConfig | undefined>;
  getAllThreatTypeTuningConfigs(): Promise<ThreatTypeTuningConfig[]>;
  createThreatTypeTuningConfig(data: InsertThreatTypeTuningConfig): Promise<ThreatTypeTuningConfig>;
  updateThreatTypeTuningConfig(threatTypeId: string, data: UpdateThreatTypeTuningConfig): Promise<void>;
  deleteThreatTypeTuningConfig(threatTypeId: string): Promise<void>;
  
  // Analyst Review Requests
  createAnalystReviewRequest(request: InsertAnalystReviewRequest): Promise<AnalystReviewRequest>;
  getAnalystReviewRequest(id: string): Promise<AnalystReviewRequest | undefined>;
  getAllAnalystReviewRequests(): Promise<AnalystReviewRequest[]>;
  getAnalystReviewRequestsByUser(userId: string): Promise<AnalystReviewRequest[]>;
  getAnalystReviewRequestsByAnalyst(analystId: string): Promise<AnalystReviewRequest[]>;
  getAnalystReviewRequestsByStatus(status: string): Promise<AnalystReviewRequest[]>;
  updateAnalystReviewRequest(id: string, updates: UpdateAnalystReviewRequest): Promise<void>;
  assignAnalystToRequest(requestId: string, analystId: string): Promise<void>;
  deleteAnalystReviewRequest(id: string): Promise<void>;

  // User Analysis Sharing
  createUserAnalysisShare(share: InsertUserAnalysisShare): Promise<UserAnalysisShare>;
  getUserAnalysisShare(id: string): Promise<UserAnalysisShare | undefined>;
  getUserAnalysisSharesByAnalysisId(analysisId: string): Promise<UserAnalysisShare[]>;
  getUserAnalysisSharesByOwner(ownerId: string): Promise<UserAnalysisShare[]>;
  getAnalysesSharedWithUser(userId: string): Promise<(UserAnalysisShare & { analysis: AnalysisWithVehicles; owner: User })[]>;
  updateUserAnalysisShare(id: string, updates: UpdateUserAnalysisShare): Promise<void>;
  revokeUserAnalysisShare(id: string): Promise<void>;
  deleteUserAnalysisShare(id: string): Promise<void>;
  checkUserAnalysisAccess(analysisId: string, userId: string): Promise<UserAnalysisShare | undefined>;

  // Investigations
  createInvestigation(investigation: InsertInvestigation): Promise<Investigation>;
  getInvestigation(id: string): Promise<Investigation | undefined>;
  getInvestigationWithAnalyses(id: string): Promise<InvestigationWithAnalyses | undefined>;
  getUserInvestigations(userId: string): Promise<Investigation[]>;
  updateInvestigation(id: string, updates: UpdateInvestigation): Promise<void>;
  closeInvestigation(id: string): Promise<void>;
  deleteInvestigation(id: string): Promise<void>;
  
  // Investigation Analyses
  addAnalysisToInvestigation(data: InsertInvestigationAnalysis): Promise<InvestigationAnalysis>;
  removeAnalysisFromInvestigation(id: string): Promise<void>;
  getInvestigationAnalyses(investigationId: string): Promise<InvestigationAnalysis[]>;

  // Investigation Evidence
  createInvestigationEvidence(evidence: InsertInvestigationEvidence): Promise<InvestigationEvidence>;
  getInvestigationEvidence(investigationId: string): Promise<InvestigationEvidence[]>;
  getEvidenceById(id: string): Promise<InvestigationEvidence | undefined>;
  updateInvestigationEvidence(id: string, updates: UpdateInvestigationEvidence): Promise<void>;
  deleteInvestigationEvidence(id: string): Promise<void>;

  // Investigation Templates
  createInvestigationTemplate(template: InsertInvestigationTemplate): Promise<InvestigationTemplate>;
  getAllInvestigationTemplates(): Promise<InvestigationTemplate[]>;
  getInvestigationTemplate(id: string): Promise<InvestigationTemplate | undefined>;
  getPublicInvestigationTemplates(): Promise<InvestigationTemplate[]>;

  // Investigation Phases
  createInvestigationPhase(phase: InsertInvestigationPhase): Promise<InvestigationPhase>;
  getInvestigationPhases(investigationId: string): Promise<InvestigationPhase[]>;
  getPhaseById(id: string): Promise<InvestigationPhase | undefined>;
  updateInvestigationPhase(id: string, updates: UpdateInvestigationPhase): Promise<void>;
  deleteInvestigationPhase(id: string): Promise<void>;

  // Investigation Tactics
  createInvestigationTactic(tactic: InsertInvestigationTactic): Promise<InvestigationTactic>;
  getInvestigationTactics(investigationId: string): Promise<InvestigationTactic[]>;
  getTacticById(id: string): Promise<InvestigationTactic | undefined>;
  deleteInvestigationTactic(id: string): Promise<void>;

  // Cross-Analysis Correlations
  getInvestigationCorrelations(investigationId: string): Promise<CrossAnalysisCorrelation[]>;
  getAnalysisGroupCorrelations(groupId: string): Promise<CrossAnalysisCorrelation[]>;

  // Community Participation
  createCommunityMembership(userId: string, role?: string): Promise<CommunityMembership>;
  getCommunityMembership(userId: string): Promise<CommunityMembership | undefined>;
  updateCommunityMembership(userId: string, updates: UpdateCommunityMembership): Promise<void>;
  leaveCommunity(userId: string): Promise<void>;
  getAllActiveCommunityMembers(): Promise<CommunityMembership[]>;
  
  createCommunityPreferences(userId: string, preferences?: Partial<InsertCommunityPreferences>): Promise<CommunityPreferences>;
  getCommunityPreferences(userId: string): Promise<CommunityPreferences | undefined>;
  updateCommunityPreferences(userId: string, updates: UpdateCommunityPreferences): Promise<void>;
  
  createConsentAudit(audit: InsertConsentAudit): Promise<ConsentAudit>;
  getConsentAuditsForUser(userId: string): Promise<ConsentAudit[]>;
  
  getCommunityMetrics(): Promise<CommunityMetrics | undefined>;
  updateCommunityMetrics(metrics: Partial<InsertCommunityMetrics>): Promise<void>;

  // Community Sharing
  shareAnalysisToCommunity(analysisId: string, userId: string, title?: string, description?: string, shareOptions?: any): Promise<CommunityAnalysisShare>;
  getCommunityAnalysisShare(analysisId: string): Promise<CommunityAnalysisShare | undefined>;
  updateCommunityAnalysisShare(analysisId: string, title?: string, description?: string, shareOptions?: any): Promise<CommunityAnalysisShare>;
  unshareAnalysisFromCommunity(analysisId: string): Promise<void>;
  getCommunityAnalyses(options: { search?: string; sort?: string; featured?: boolean; excludeUserId?: string }): Promise<(CommunityAnalysisShare & { analysis: AnalysisWithVehicles; sharedByUser: User })[]>;
  getCommunityAnalysisDetails(analysisId: string): Promise<(CommunityAnalysisShare & { analysis: AnalysisWithVehicles; sharedByUser: User }) | undefined>;
  trackCommunityAnalysisView(analysisId: string): Promise<void>;
  voteOnCommunityAnalysis(analysisId: string, userId: string, vote: 'up' | 'down'): Promise<void>;
  
  // Analysis References
  createAnalysisReference(data: InsertAnalysisReference): Promise<AnalysisReference>;
  getAnalysisReferences(sourceAnalysisId: string): Promise<(AnalysisReference & { referencedAnalysis: AnalysisWithVehicles })[]>;
  
  // Threat Validation
  createThreatValidation(validation: InsertThreatValidation): Promise<ThreatValidation>;
  getVehicleValidations(vehicleId: string): Promise<ThreatValidation[]>;
  updateVehicleValidationStatus(vehicleId: string, status: string, notes?: string): Promise<void>;
  
  // Analysis Versioning
  createAnalysisVersion(parentAnalysisId: string, newAnalysis: InsertVideoAnalysis): Promise<VideoAnalysis>;
  getAnalysisVersions(parentAnalysisId: string): Promise<VideoAnalysis[]>;
  finalizeAnalysis(analysisId: string): Promise<void>;
  createVersionComparison(data: InsertAnalysisVersionComparison): Promise<AnalysisVersionComparison>;
  getVersionComparison(olderVersionId: string, newerVersionId: string): Promise<AnalysisVersionComparison | undefined>;

  // Community Portal - Categories
  getCommunityCategories(): Promise<any[]>;
  getCommunityCategoryById(id: string): Promise<any | null>;
  createCommunityCategory(data: any): Promise<any>;
  updateCommunityCategory(id: string, data: any): Promise<void>;
  deleteCommunityCategory(id: string): Promise<void>;

  // Community Portal - Posts
  getCommunityPosts(filters: {
    categoryId?: string;
    postType?: string;
    visibility?: string;
    status?: string;
    userId?: string;
    search?: string;
    sortBy?: string;
    limit?: number;
    offset?: number;
  }): Promise<any[]>;
  getCommunityPostByIdOrSlug(idOrSlug: string, userId?: string): Promise<any | null>;
  createCommunityPost(data: any): Promise<any>;
  updateCommunityPost(id: string, data: any): Promise<void>;
  deleteCommunityPost(id: string): Promise<void>;
  incrementPostViewCount(id: string): Promise<void>;
  togglePostPin(id: string, isPinned: boolean): Promise<void>;
  togglePostLock(id: string, isLocked: boolean): Promise<void>;
  togglePostFeature(id: string, isFeatured: boolean): Promise<void>;
  updatePostStatus(id: string, status: string, moderatorId?: string, notes?: string): Promise<void>;

  // Community Portal - Comments
  getPostComments(postId: string, userId?: string): Promise<any[]>;
  getCommunityCommentById(id: string): Promise<any | null>;
  createCommunityComment(data: any): Promise<any>;
  updateCommunityComment(id: string, data: any): Promise<void>;
  deleteCommunityComment(id: string): Promise<void>;

  // Community Portal - Reactions
  toggleCommunityReaction(userId: string, postId: string | null, commentId: string | null, reactionType: string): Promise<void>;
  getUserPostReaction(userId: string, postId: string): Promise<any | null>;
  getUserCommentReaction(userId: string, commentId: string): Promise<any | null>;

  // Community Portal - Tags
  getCommunityTags(): Promise<any[]>;
  createCommunityTag(data: any): Promise<any>;
  getPostTags(postId: string): Promise<any[]>;
  addTagToPost(postId: string, tagId: string): Promise<void>;
  removeTagFromPost(postId: string, tagId: string): Promise<void>;

  // Community Portal - Moderation
  getCommunityFlags(filters: { status?: string; postId?: string; commentId?: string; limit?: number; offset?: number }): Promise<any[]>;
  getCommunityFlagById(id: string): Promise<any | null>;
  createCommunityFlag(data: any): Promise<any>;
  reviewCommunityFlag(id: string, reviewerId: string, status: string, notes: string, action?: string): Promise<void>;
  getModerationLogs(filters: { limit?: number; offset?: number }): Promise<any[]>;
  createModerationLog(data: any): Promise<any>;

  // Community Portal - Reputation
  getUserCommunityReputation(userId: string): Promise<any | null>;
  updateUserCommunityReputation(userId: string, updates: any): Promise<void>;
  muteCommunityUser(userId: string, mutedUntil: Date, moderatorId: string, reason: string): Promise<void>;
  banCommunityUser(userId: string, moderatorId: string, reason: string): Promise<void>;

  // Activity Logging / Audit Logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(filters?: { userId?: string; action?: string; entityType?: string; startDate?: Date; endDate?: Date; limit?: number; offset?: number }): Promise<AuditLog[]>;
  getAuditLogsByUser(userId: string, limit?: number): Promise<AuditLog[]>;
  getAuditLogsByEntity(entityType: string, entityId: string): Promise<AuditLog[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    if (!userData.email) {
      throw new Error("Email is required for user creation");
    }
    
    // Check if user exists by ID first (primary key)
    let existingUser: User | undefined;
    if (userData.id) {
      existingUser = await this.getUser(userData.id);
    }
    
    // If not found by ID, check by email
    if (!existingUser) {
      const [userByEmail] = await db.select().from(users).where(eq(users.email, userData.email));
      existingUser = userByEmail;
    }
    
    if (existingUser) {
      // Update existing user - preserve admin status and role
      // Only update email if it's not already taken by another user
      const emailChanged = existingUser.email !== userData.email;
      let emailToUse: string | null = userData.email;
      
      if (emailChanged) {
        // Check if the new email is already taken by another user
        const [userWithNewEmail] = await db.select().from(users).where(eq(users.email, userData.email));
        if (userWithNewEmail && userWithNewEmail.id !== existingUser.id) {
          // Email is taken by another user, keep the existing email
          emailToUse = existingUser.email;
        }
      }
      
      const [user] = await db
        .update(users)
        .set({
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: emailToUse,
          profileImageUrl: userData.profileImageUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingUser.id))
        .returning();
      return user;
    }
    
    // Create new user - use ON CONFLICT to handle race conditions
    try {
      const [user] = await db
        .insert(users)
        .values(userData)
        .returning();
      return user;
    } catch (error: any) {
      // If email conflict on insert, try to find and return the existing user
      if (error.code === '23505' && error.constraint === 'users_email_unique') {
        const [existing] = await db.select().from(users).where(eq(users.email, userData.email));
        if (existing) {
          return existing;
        }
      }
      throw error;
    }
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUserAdmin(userId: string, isAdmin: boolean): Promise<void> {
    await db
      .update(users)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async updateUserRole(userId: string, role: string): Promise<void> {
    await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async createUser(userData: Partial<User> & { email: string; firstName: string; lastName: string; passwordHash?: string; role?: string }): Promise<User> {
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const [user] = await db
      .insert(users)
      .values({
        id: userId,
        email: userData.email,
        passwordHash: userData.passwordHash || null,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: userData.role || 'user',
        isAdmin: userData.role === 'super_admin' || userData.role === 'administrator' || userData.role === 'admin',
        profileImageUrl: userData.profileImageUrl || null,
        provider: 'local',
        emailVerified: true,
        twofaEnabled: false,
        twofaSecret: null,
        backupCodes: null,
      })
      .returning();
    return user;
  }

  async updateUser(userId: string, updates: Partial<User>): Promise<void> {
    await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async deleteUser(userId: string): Promise<void> {
    await db.delete(users).where(eq(users.id, userId));
  }

  async getUserWithSubscription(userId: string): Promise<UserWithSubscription | undefined> {
    const user = await this.getUser(userId);
    if (!user) return undefined;

    const subscription = await this.getUserSubscription(userId);
    const videoUsage = await this.getCurrentVideoUsage(userId);
    const planOverride = await this.getUserPlanOverride(userId);

    // Don't send passwordHash to frontend for security reasons
    const { passwordHash, ...userWithoutHash } = user;

    return {
      ...userWithoutHash,
      // Compute isAdmin based on role for proper frontend access control
      isAdmin: user.role === 'super_admin' || user.role === 'administrator' || user.role === 'admin',
      // Indicate if user has a password (for enabling password change button)
      hasPassword: !!passwordHash,
      subscription: subscription || null,
      videoUsage: videoUsage || null,
      planOverride: planOverride || null,
    } as UserWithSubscription;
  }

  // Subscription Plans
  async createSubscriptionPlan(planData: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const [plan] = await db.insert(subscriptionPlans).values(planData).returning();
    return plan;
  }

  async getSubscriptionPlan(id: string): Promise<SubscriptionPlan | undefined> {
    const [plan] = await db.select().from(subscriptionPlans).where(eq(subscriptionPlans.id, id));
    return plan;
  }

  async getAllSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db.select().from(subscriptionPlans).orderBy(subscriptionPlans.sortOrder);
  }

  async getActiveSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.sortOrder);
  }

  async updateSubscriptionPlan(id: string, updates: Partial<InsertSubscriptionPlan>): Promise<void> {
    await db.update(subscriptionPlans).set(updates).where(eq(subscriptionPlans.id, id));
  }

  async deleteSubscriptionPlan(id: string): Promise<void> {
    await db.delete(subscriptionPlans).where(eq(subscriptionPlans.id, id));
  }

  // User Subscriptions
  async createUserSubscription(subscriptionData: InsertUserSubscription): Promise<UserSubscription> {
    const [subscription] = await db.insert(userSubscriptions).values(subscriptionData).returning();
    return subscription;
  }

  async getUserSubscription(userId: string): Promise<SubscriptionWithPlan | undefined> {
    const results = await db
      .select()
      .from(userSubscriptions)
      .leftJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .where(and(
        eq(userSubscriptions.userId, userId),
        eq(userSubscriptions.status, 'active')
      ));

    if (results.length === 0 || !results[0].subscription_plans) return undefined;

    return {
      ...results[0].user_subscriptions,
      plan: results[0].subscription_plans,
    };
  }

  async updateUserSubscription(id: string, updates: Partial<InsertUserSubscription>): Promise<void> {
    await db
      .update(userSubscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userSubscriptions.id, id));
  }

  async cancelUserSubscription(id: string): Promise<void> {
    await db
      .update(userSubscriptions)
      .set({ cancelAtPeriodEnd: true, updatedAt: new Date() })
      .where(eq(userSubscriptions.id, id));
  }

  async getAllUserSubscriptions(): Promise<(UserSubscription & { user: User; plan: SubscriptionPlan })[]> {
    const results = await db
      .select()
      .from(userSubscriptions)
      .leftJoin(users, eq(userSubscriptions.userId, users.id))
      .leftJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .orderBy(desc(userSubscriptions.createdAt));

    return results
      .filter((r) => r.users && r.subscription_plans)
      .map((r) => ({
        ...r.user_subscriptions,
        user: r.users!,
        plan: r.subscription_plans!,
      }));
  }

  // Video Usage
  async getCurrentVideoUsage(userId: string): Promise<VideoUsage | undefined> {
    const now = new Date();
    const [usage] = await db
      .select()
      .from(videoUsage)
      .where(
        and(
          eq(videoUsage.userId, userId),
          lte(videoUsage.periodStart, now),
          gte(videoUsage.periodEnd, now)
        )
      );
    return usage;
  }

  async createVideoUsage(usageData: InsertVideoUsage): Promise<VideoUsage> {
    const [usage] = await db.insert(videoUsage).values(usageData).returning();
    return usage;
  }

  async incrementVideoUsage(userId: string): Promise<void> {
    const current = await this.getCurrentVideoUsage(userId);
    
    if (current) {
      await db
        .update(videoUsage)
        .set({ 
          videoCount: current.videoCount + 1,
          updatedAt: new Date(),
        })
        .where(eq(videoUsage.id, current.id));
    } else {
      // Create new usage period (monthly)
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      
      await this.createVideoUsage({
        userId,
        periodStart,
        periodEnd,
        videoCount: 1,
      });
    }
  }

  // User Plan Overrides
  async getUserPlanOverride(userId: string): Promise<UserPlanOverride | undefined> {
    const [override] = await db
      .select()
      .from(userPlanOverrides)
      .where(eq(userPlanOverrides.userId, userId));
    return override;
  }

  async getAllUserPlanOverrides(): Promise<(UserPlanOverride & { user: User })[]> {
    const results = await db
      .select()
      .from(userPlanOverrides)
      .leftJoin(users, eq(userPlanOverrides.userId, users.id))
      .orderBy(desc(userPlanOverrides.createdAt));

    return results
      .filter((r) => r.users)
      .map((r) => ({
        ...r.user_plan_overrides,
        user: r.users!,
      }));
  }

  async createUserPlanOverride(overrideData: InsertUserPlanOverride): Promise<UserPlanOverride> {
    const [override] = await db
      .insert(userPlanOverrides)
      .values(overrideData)
      .returning();
    return override;
  }

  async updateUserPlanOverride(userId: string, updates: Partial<InsertUserPlanOverride>): Promise<void> {
    await db
      .update(userPlanOverrides)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userPlanOverrides.userId, userId));
  }

  async deleteUserPlanOverride(userId: string): Promise<void> {
    await db
      .delete(userPlanOverrides)
      .where(eq(userPlanOverrides.userId, userId));
  }

  async bulkCreateUserPlanOverrides(overridesData: InsertUserPlanOverride[]): Promise<UserPlanOverride[]> {
    if (overridesData.length === 0) return [];
    
    const overrides = await db
      .insert(userPlanOverrides)
      .values(overridesData)
      .returning();
    return overrides;
  }

  // Video Analysis
  async createVideoAnalysis(insertAnalysis: InsertVideoAnalysis): Promise<VideoAnalysis> {
    const [analysis] = await db
      .insert(videoAnalyses)
      .values(insertAnalysis)
      .returning();
    return analysis;
  }

  async getVideoAnalysis(id: string): Promise<VideoAnalysis | undefined> {
    const [analysis] = await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.id, id));
    return analysis || undefined;
  }

  async getAllVideoAnalyses(): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .orderBy(desc(videoAnalyses.uploadedAt));
  }

  async getVideoAnalysesByUserId(userId: string): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.userId, userId))
      .orderBy(desc(videoAnalyses.uploadedAt));
  }

  async getStuckVideoAnalyses(): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.status, "processing"));
  }

  async getVideoAnalysisWithVehicles(id: string): Promise<AnalysisWithVehicles | undefined> {
    const analysis = await this.getVideoAnalysis(id);
    if (!analysis) return undefined;

    const vehicles = await this.getVehiclesByAnalysisId(id);

    return {
      ...analysis,
      vehicles,
    };
  }

  async updateVideoAnalysisStatus(id: string, status: string, progress: number, errorMessage?: string): Promise<void> {
    const updates: any = { status, progress };
    
    // Error message logic:
    // - If status is "failed" and errorMessage is provided: set it
    // - If status is not "failed": clear it (recovery case)
    // - If status is "failed" but errorMessage is undefined: don't modify it (preserve existing)
    if (status === "failed" && errorMessage !== undefined) {
      updates.errorMessage = errorMessage;
    } else if (status !== "failed") {
      updates.errorMessage = null;
    }
    
    await db
      .update(videoAnalyses)
      .set(updates)
      .where(eq(videoAnalyses.id, id));
  }

  async updateVideoAnalysisHash(id: string, fileHash: string): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({ fileHash })
      .where(eq(videoAnalyses.id, id));
  }

  async completeVideoAnalysis(id: string, frameCount: number, duration: number): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({
        status: "completed",
        progress: 100,
        frameCount,
        duration,
        completedAt: new Date(),
        errorMessage: null, // Clear any previous error message
      })
      .where(eq(videoAnalyses.id, id));
  }

  async updateVideoAnalysisAIReport(id: string, aiReport: string): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({ aiAnalysisReport: aiReport })
      .where(eq(videoAnalyses.id, id));
  }

  async updateVideoAnalysisMetrics(id: string, metrics: any): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({ processingMetrics: metrics })
      .where(eq(videoAnalyses.id, id));
  }

  // Detected Vehicles
  async createDetectedVehicle(insertVehicle: InsertDetectedVehicle): Promise<DetectedVehicle> {
    const [vehicle] = await db
      .insert(detectedVehicles)
      .values(insertVehicle)
      .returning();
    return vehicle;
  }

  async getVehiclesByAnalysisId(analysisId: string): Promise<VehicleWithPlates[]> {
    const vehicles = await db
      .select()
      .from(detectedVehicles)
      .where(eq(detectedVehicles.analysisId, analysisId));

    const vehiclesWithPlates: VehicleWithPlates[] = await Promise.all(
      vehicles.map(async (vehicle) => {
        const plates = await db
          .select()
          .from(licensePlates)
          .where(eq(licensePlates.vehicleId, vehicle.id));

        return {
          ...vehicle,
          plates,
        };
      })
    );

    return vehiclesWithPlates;
  }

  async deleteVehiclesByAnalysisId(analysisId: string): Promise<void> {
    // Get all vehicles for this analysis
    const vehicles = await db
      .select()
      .from(detectedVehicles)
      .where(eq(detectedVehicles.analysisId, analysisId));
    
    // Delete license plates for each vehicle (cascade)
    for (const vehicle of vehicles) {
      await db.delete(licensePlates).where(eq(licensePlates.vehicleId, vehicle.id));
      await db.delete(vehicleLabels).where(eq(vehicleLabels.vehicleId, vehicle.id));
    }
    
    // Delete all vehicles for this analysis
    await db.delete(detectedVehicles).where(eq(detectedVehicles.analysisId, analysisId));
  }

  async deleteVideoAnalysis(id: string): Promise<void> {
    await db.delete(videoAnalyses).where(eq(videoAnalyses.id, id));
  }

  // Video Duplicate Detection
  async findVideosByHash(fileHash: string): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.fileHash, fileHash))
      .orderBy(desc(videoAnalyses.uploadedAt));
  }

  async findVideosByFilename(filename: string, userId?: string): Promise<VideoAnalysis[]> {
    if (userId) {
      // Find videos with same filename uploaded by specific user
      return await db
        .select()
        .from(videoAnalyses)
        .where(
          and(
            eq(videoAnalyses.filename, filename),
            eq(videoAnalyses.userId, userId)
          )
        )
        .orderBy(desc(videoAnalyses.uploadedAt));
    } else {
      // Find videos with same filename across all users
      return await db
        .select()
        .from(videoAnalyses)
        .where(eq(videoAnalyses.filename, filename))
        .orderBy(desc(videoAnalyses.uploadedAt));
    }
  }

  async getVehicleById(id: string): Promise<DetectedVehicle | undefined> {
    const [vehicle] = await db
      .select()
      .from(detectedVehicles)
      .where(eq(detectedVehicles.id, id));
    return vehicle || undefined;
  }

  // License Plates
  async createLicensePlate(insertPlate: InsertLicensePlate): Promise<LicensePlate> {
    const [plate] = await db
      .insert(licensePlates)
      .values(insertPlate)
      .returning();
    return plate;
  }

  // Vehicle Labels
  async addVehicleLabel(insertLabel: InsertVehicleLabel): Promise<VehicleLabel> {
    const [label] = await db
      .insert(vehicleLabels)
      .values(insertLabel)
      .returning();
    return label;
  }

  async getVehicleLabels(vehicleId: string): Promise<VehicleLabel[]> {
    return await db
      .select()
      .from(vehicleLabels)
      .where(eq(vehicleLabels.vehicleId, vehicleId));
  }

  async getVehicleLabelById(id: string): Promise<VehicleLabel | undefined> {
    const [label] = await db
      .select()
      .from(vehicleLabels)
      .where(eq(vehicleLabels.id, id));
    return label || undefined;
  }

  async deleteVehicleLabel(id: string): Promise<void> {
    await db.delete(vehicleLabels).where(eq(vehicleLabels.id, id));
  }

  // ============================================================================
  // THREAT MANAGEMENT METHODS
  // ============================================================================

  // Threat Types
  async getAllThreatTypes() {
    return await db.select().from(threatTypes).orderBy(threatTypes.sortOrder);
  }

  async createThreatType(data: InsertThreatType) {
    const [threatType] = await db.insert(threatTypes).values(data).returning();
    return threatType;
  }

  async updateThreatType(id: string, data: Partial<InsertThreatType>) {
    await db.update(threatTypes).set(data).where(eq(threatTypes.id, id));
  }

  async deleteThreatType(id: string) {
    await db.delete(threatTypes).where(eq(threatTypes.id, id));
  }

  // Threat Type Tuning Configurations
  async getThreatTypeTuningConfig(threatTypeId: string): Promise<ThreatTypeTuningConfig | undefined> {
    const [config] = await db
      .select()
      .from(threatTypeTuningConfigs)
      .where(eq(threatTypeTuningConfigs.threatTypeId, threatTypeId));
    return config;
  }

  async getAllThreatTypeTuningConfigs() {
    return await db.select().from(threatTypeTuningConfigs);
  }

  async createThreatTypeTuningConfig(data: InsertThreatTypeTuningConfig) {
    const [config] = await db
      .insert(threatTypeTuningConfigs)
      .values(data)
      .returning();
    return config;
  }

  async updateThreatTypeTuningConfig(threatTypeId: string, data: UpdateThreatTypeTuningConfig) {
    await db
      .update(threatTypeTuningConfigs)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(threatTypeTuningConfigs.threatTypeId, threatTypeId));
  }

  async deleteThreatTypeTuningConfig(threatTypeId: string) {
    await db
      .delete(threatTypeTuningConfigs)
      .where(eq(threatTypeTuningConfigs.threatTypeId, threatTypeId));
  }
  
  // Analyst Review Requests
  async createAnalystReviewRequest(request: InsertAnalystReviewRequest): Promise<AnalystReviewRequest> {
    const [reviewRequest] = await db
      .insert(analystReviewRequests)
      .values(request)
      .returning();
    return reviewRequest;
  }
  
  async getAnalystReviewRequest(id: string): Promise<AnalystReviewRequest | undefined> {
    const [request] = await db
      .select()
      .from(analystReviewRequests)
      .where(eq(analystReviewRequests.id, id));
    return request;
  }
  
  async getAllAnalystReviewRequests(): Promise<AnalystReviewRequest[]> {
    return await db
      .select()
      .from(analystReviewRequests)
      .orderBy(desc(analystReviewRequests.createdAt));
  }
  
  async getAnalystReviewRequestsByUser(userId: string): Promise<AnalystReviewRequest[]> {
    return await db
      .select()
      .from(analystReviewRequests)
      .where(eq(analystReviewRequests.requestedBy, userId))
      .orderBy(desc(analystReviewRequests.createdAt));
  }
  
  async getAnalystReviewRequestsByAnalyst(analystId: string): Promise<AnalystReviewRequest[]> {
    return await db
      .select()
      .from(analystReviewRequests)
      .where(eq(analystReviewRequests.assignedTo, analystId))
      .orderBy(desc(analystReviewRequests.createdAt));
  }
  
  async getAnalystReviewRequestsByStatus(status: string): Promise<AnalystReviewRequest[]> {
    return await db
      .select()
      .from(analystReviewRequests)
      .where(eq(analystReviewRequests.status, status))
      .orderBy(desc(analystReviewRequests.createdAt));
  }
  
  async updateAnalystReviewRequest(id: string, updates: UpdateAnalystReviewRequest): Promise<void> {
    await db
      .update(analystReviewRequests)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(analystReviewRequests.id, id));
  }
  
  async assignAnalystToRequest(requestId: string, analystId: string): Promise<void> {
    await db
      .update(analystReviewRequests)
      .set({ 
        assignedTo: analystId, 
        status: 'assigned',
        updatedAt: new Date() 
      })
      .where(eq(analystReviewRequests.id, requestId));
  }
  
  async deleteAnalystReviewRequest(id: string): Promise<void> {
    await db
      .delete(analystReviewRequests)
      .where(eq(analystReviewRequests.id, id));
  }

  // User Analysis Sharing
  async createUserAnalysisShare(share: InsertUserAnalysisShare): Promise<UserAnalysisShare> {
    const [newShare] = await db.insert(userAnalysisShares).values(share).returning();
    return newShare;
  }
  
  async getUserAnalysisShare(id: string): Promise<UserAnalysisShare | undefined> {
    const [share] = await db
      .select()
      .from(userAnalysisShares)
      .where(eq(userAnalysisShares.id, id));
    return share;
  }
  
  async getUserAnalysisSharesByAnalysisId(analysisId: string): Promise<UserAnalysisShare[]> {
    return await db
      .select()
      .from(userAnalysisShares)
      .where(eq(userAnalysisShares.analysisId, analysisId))
      .orderBy(desc(userAnalysisShares.createdAt));
  }
  
  async getUserAnalysisSharesByOwner(ownerId: string): Promise<UserAnalysisShare[]> {
    return await db
      .select()
      .from(userAnalysisShares)
      .where(eq(userAnalysisShares.ownerId, ownerId))
      .orderBy(desc(userAnalysisShares.createdAt));
  }
  
  async getAnalysesSharedWithUser(userId: string): Promise<(UserAnalysisShare & { analysis: AnalysisWithVehicles; owner: User })[]> {
    const shares = await db
      .select()
      .from(userAnalysisShares)
      .where(eq(userAnalysisShares.sharedWithId, userId))
      .orderBy(desc(userAnalysisShares.createdAt));
    
    // Fetch analysis and owner details for each share
    const result = [];
    for (const share of shares) {
      const analysis = await this.getVideoAnalysisWithVehicles(share.analysisId);
      const owner = await this.getUser(share.ownerId);
      
      if (analysis && owner) {
        result.push({ ...share, analysis, owner });
      }
    }
    
    return result;
  }
  
  async updateUserAnalysisShare(id: string, updates: UpdateUserAnalysisShare): Promise<void> {
    await db
      .update(userAnalysisShares)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userAnalysisShares.id, id));
  }
  
  async revokeUserAnalysisShare(id: string): Promise<void> {
    await db
      .update(userAnalysisShares)
      .set({ revokedAt: new Date(), updatedAt: new Date() })
      .where(eq(userAnalysisShares.id, id));
  }
  
  async deleteUserAnalysisShare(id: string): Promise<void> {
    await db
      .delete(userAnalysisShares)
      .where(eq(userAnalysisShares.id, id));
  }
  
  async checkUserAnalysisAccess(analysisId: string, userId: string): Promise<UserAnalysisShare | undefined> {
    const [share] = await db
      .select()
      .from(userAnalysisShares)
      .where(
        and(
          eq(userAnalysisShares.analysisId, analysisId),
          eq(userAnalysisShares.sharedWithId, userId)
        )
      );
    return share;
  }

  // Investigations
  async createInvestigation(investigation: InsertInvestigation): Promise<Investigation> {
    const [result] = await db
      .insert(investigations)
      .values(investigation)
      .returning();
    return result;
  }

  async getInvestigation(id: string): Promise<Investigation | undefined> {
    const [result] = await db
      .select()
      .from(investigations)
      .where(eq(investigations.id, id));
    return result;
  }

  async getInvestigationWithAnalyses(id: string): Promise<InvestigationWithAnalyses | undefined> {
    const investigation = await this.getInvestigation(id);
    if (!investigation) return undefined;

    const invAnalyses = await db
      .select()
      .from(investigationAnalyses)
      .where(eq(investigationAnalyses.investigationId, id))
      .orderBy(desc(investigationAnalyses.addedAt));

    const analysesWithDetails = await Promise.all(
      invAnalyses.map(async (ia) => {
        const analysis = await this.getVideoAnalysisWithVehicles(ia.analysisId);
        return {
          ...ia,
          analysis: analysis!,
        };
      })
    );

    let threatRegistryData: ThreatRegistry | undefined;
    if (investigation.threatRegistryId) {
      threatRegistryData = await this.getThreatRegistryEntry(investigation.threatRegistryId);
    }

    return {
      ...investigation,
      analyses: analysesWithDetails,
      threatRegistry: threatRegistryData,
    };
  }

  async getUserInvestigations(userId: string): Promise<Investigation[]> {
    return await db
      .select()
      .from(investigations)
      .where(eq(investigations.userId, userId))
      .orderBy(desc(investigations.createdAt));
  }

  async updateInvestigation(id: string, updates: UpdateInvestigation): Promise<void> {
    await db
      .update(investigations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(investigations.id, id));
  }

  async closeInvestigation(id: string): Promise<void> {
    await db
      .update(investigations)
      .set({ status: 'closed', closedAt: new Date(), updatedAt: new Date() })
      .where(eq(investigations.id, id));
  }

  async deleteInvestigation(id: string): Promise<void> {
    await db
      .delete(investigationAnalyses)
      .where(eq(investigationAnalyses.investigationId, id));
    
    await db
      .delete(investigations)
      .where(eq(investigations.id, id));
  }

  // Investigation Analyses
  async addAnalysisToInvestigation(data: InsertInvestigationAnalysis): Promise<InvestigationAnalysis> {
    const [result] = await db
      .insert(investigationAnalyses)
      .values(data)
      .returning();
    return result;
  }

  async removeAnalysisFromInvestigation(id: string): Promise<void> {
    await db
      .delete(investigationAnalyses)
      .where(eq(investigationAnalyses.id, id));
  }

  async getInvestigationAnalyses(investigationId: string): Promise<InvestigationAnalysis[]> {
    return await db
      .select()
      .from(investigationAnalyses)
      .where(eq(investigationAnalyses.investigationId, investigationId))
      .orderBy(desc(investigationAnalyses.addedAt));
  }

  // Community Participation
  async createCommunityMembership(userId: string, role: string = 'observer'): Promise<CommunityMembership> {
    const [result] = await db
      .insert(communityMemberships)
      .values({
        userId,
        role,
        isActive: true,
        analysesShared: 0,
        threatsValidated: 0,
        investigationsShared: 0,
      })
      .returning();
    return result;
  }

  async getCommunityMembership(userId: string): Promise<CommunityMembership | undefined> {
    const [result] = await db
      .select()
      .from(communityMemberships)
      .where(eq(communityMemberships.userId, userId));
    return result;
  }

  async updateCommunityMembership(userId: string, updates: UpdateCommunityMembership): Promise<void> {
    await db
      .update(communityMemberships)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(communityMemberships.userId, userId));
  }

  async leaveCommunity(userId: string): Promise<void> {
    await db
      .update(communityMemberships)
      .set({ isActive: false, leftAt: new Date(), updatedAt: new Date() })
      .where(eq(communityMemberships.userId, userId));
  }

  async getAllActiveCommunityMembers(): Promise<CommunityMembership[]> {
    return await db
      .select()
      .from(communityMemberships)
      .where(eq(communityMemberships.isActive, true))
      .orderBy(desc(communityMemberships.joinedAt));
  }

  async createCommunityPreferences(userId: string, preferences: Partial<InsertCommunityPreferences> = {}): Promise<CommunityPreferences> {
    const [result] = await db
      .insert(communityPreferences)
      .values({
        userId,
        shareAnalysesAutomatically: preferences.shareAnalysesAutomatically ?? false,
        shareThreats: preferences.shareThreats ?? true,
        shareValidations: preferences.shareValidations ?? true,
        shareInvestigations: preferences.shareInvestigations ?? false,
        anonymizeContributions: preferences.anonymizeContributions ?? false,
        allowReferences: preferences.allowReferences ?? true,
        requireAttribution: preferences.requireAttribution ?? true,
        notifyOnReference: preferences.notifyOnReference ?? true,
        notifyOnValidation: preferences.notifyOnValidation ?? false,
      })
      .returning();
    return result;
  }

  async getCommunityPreferences(userId: string): Promise<CommunityPreferences | undefined> {
    const [result] = await db
      .select()
      .from(communityPreferences)
      .where(eq(communityPreferences.userId, userId));
    return result;
  }

  async updateCommunityPreferences(userId: string, updates: UpdateCommunityPreferences): Promise<void> {
    await db
      .update(communityPreferences)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(communityPreferences.userId, userId));
  }

  async createConsentAudit(audit: InsertConsentAudit): Promise<ConsentAudit> {
    const [result] = await db
      .insert(consentAudits)
      .values(audit)
      .returning();
    return result;
  }

  async getConsentAuditsForUser(userId: string): Promise<ConsentAudit[]> {
    return await db
      .select()
      .from(consentAudits)
      .where(eq(consentAudits.userId, userId))
      .orderBy(desc(consentAudits.createdAt));
  }

  async getCommunityMetrics(): Promise<CommunityMetrics | undefined> {
    const [result] = await db
      .select()
      .from(communityMetrics)
      .orderBy(desc(communityMetrics.calculatedAt))
      .limit(1);
    return result;
  }

  async updateCommunityMetrics(metrics: Partial<InsertCommunityMetrics>): Promise<void> {
    const now = new Date();
    const existing = await this.getCommunityMetrics();
    
    if (existing) {
      await db
        .update(communityMetrics)
        .set({ ...metrics, calculatedAt: now })
        .where(eq(communityMetrics.id, existing.id));
    } else {
      await db
        .insert(communityMetrics)
        .values({
          ...metrics,
          periodStart: metrics.periodStart ?? now,
          periodEnd: metrics.periodEnd ?? now,
          calculatedAt: now,
          totalMembers: metrics.totalMembers ?? 0,
          activeMembers: metrics.activeMembers ?? 0,
          observers: metrics.observers ?? 0,
          contributors: metrics.contributors ?? 0,
          validators: metrics.validators ?? 0,
          totalAnalysesShared: metrics.totalAnalysesShared ?? 0,
          totalThreatsValidated: metrics.totalThreatsValidated ?? 0,
          totalInvestigationsShared: metrics.totalInvestigationsShared ?? 0,
          analysesViewedToday: metrics.analysesViewedToday ?? 0,
          analysesViewedThisWeek: metrics.analysesViewedThisWeek ?? 0,
          analysesViewedThisMonth: metrics.analysesViewedThisMonth ?? 0,
        });
    }
  }

  // Investigation Evidence
  async createInvestigationEvidence(evidence: InsertInvestigationEvidence): Promise<InvestigationEvidence> {
    const [result] = await db
      .insert(investigationEvidence)
      .values(evidence)
      .returning();
    return result;
  }

  async getInvestigationEvidence(investigationId: string): Promise<InvestigationEvidence[]> {
    return await db
      .select()
      .from(investigationEvidence)
      .where(eq(investigationEvidence.investigationId, investigationId))
      .orderBy(desc(investigationEvidence.createdAt));
  }

  async getEvidenceById(id: string): Promise<InvestigationEvidence | undefined> {
    const [result] = await db
      .select()
      .from(investigationEvidence)
      .where(eq(investigationEvidence.id, id));
    return result;
  }

  async updateInvestigationEvidence(id: string, updates: UpdateInvestigationEvidence): Promise<void> {
    await db
      .update(investigationEvidence)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(investigationEvidence.id, id));
  }

  async deleteInvestigationEvidence(id: string): Promise<void> {
    await db
      .delete(investigationEvidence)
      .where(eq(investigationEvidence.id, id));
  }

  // Investigation Templates
  async createInvestigationTemplate(template: InsertInvestigationTemplate): Promise<InvestigationTemplate> {
    const [result] = await db
      .insert(investigationTemplates)
      .values(template)
      .returning();
    return result;
  }

  async getAllInvestigationTemplates(): Promise<InvestigationTemplate[]> {
    return await db
      .select()
      .from(investigationTemplates)
      .orderBy(investigationTemplates.createdAt);
  }

  async getInvestigationTemplate(id: string): Promise<InvestigationTemplate | undefined> {
    const [result] = await db
      .select()
      .from(investigationTemplates)
      .where(eq(investigationTemplates.id, id));
    return result;
  }

  async getPublicInvestigationTemplates(): Promise<InvestigationTemplate[]> {
    return await db
      .select()
      .from(investigationTemplates)
      .where(eq(investigationTemplates.isPublic, true))
      .orderBy(investigationTemplates.createdAt);
  }

  // Investigation Phases
  async createInvestigationPhase(phase: InsertInvestigationPhase): Promise<InvestigationPhase> {
    const [result] = await db
      .insert(investigationPhases)
      .values(phase)
      .returning();
    return result;
  }

  async getInvestigationPhases(investigationId: string): Promise<InvestigationPhase[]> {
    return await db
      .select()
      .from(investigationPhases)
      .where(eq(investigationPhases.investigationId, investigationId))
      .orderBy(investigationPhases.order);
  }

  async getPhaseById(id: string): Promise<InvestigationPhase | undefined> {
    const [result] = await db
      .select()
      .from(investigationPhases)
      .where(eq(investigationPhases.id, id));
    return result;
  }

  async updateInvestigationPhase(id: string, updates: UpdateInvestigationPhase): Promise<void> {
    await db
      .update(investigationPhases)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(investigationPhases.id, id));
  }

  async deleteInvestigationPhase(id: string): Promise<void> {
    await db
      .delete(investigationPhases)
      .where(eq(investigationPhases.id, id));
  }

  // Investigation Tactics
  async createInvestigationTactic(tactic: InsertInvestigationTactic): Promise<InvestigationTactic> {
    const [result] = await db
      .insert(investigationTactics)
      .values(tactic)
      .returning();
    return result;
  }

  async getInvestigationTactics(investigationId: string): Promise<InvestigationTactic[]> {
    return await db
      .select()
      .from(investigationTactics)
      .where(eq(investigationTactics.investigationId, investigationId))
      .orderBy(desc(investigationTactics.createdAt));
  }

  async getTacticById(id: string): Promise<InvestigationTactic | undefined> {
    const [result] = await db
      .select()
      .from(investigationTactics)
      .where(eq(investigationTactics.id, id));
    return result;
  }

  async deleteInvestigationTactic(id: string): Promise<void> {
    await db
      .delete(investigationTactics)
      .where(eq(investigationTactics.id, id));
  }

  // Cross-Analysis Correlations
  async getInvestigationCorrelations(investigationId: string): Promise<CrossAnalysisCorrelation[]> {
    return await db
      .select()
      .from(crossAnalysisCorrelations)
      .where(eq(crossAnalysisCorrelations.investigationId, investigationId))
      .orderBy(desc(crossAnalysisCorrelations.appearances), desc(crossAnalysisCorrelations.createdAt));
  }

  async getAnalysisGroupCorrelations(groupId: string): Promise<CrossAnalysisCorrelation[]> {
    return await db
      .select()
      .from(crossAnalysisCorrelations)
      .where(eq(crossAnalysisCorrelations.groupId, groupId))
      .orderBy(desc(crossAnalysisCorrelations.appearances), desc(crossAnalysisCorrelations.createdAt));
  }

  // Intelligence Features
  async getAllIntelligenceFeatures() {
    return await db.select().from(intelligenceFeatures).orderBy(intelligenceFeatures.sortOrder);
  }

  async createIntelligenceFeature(data: InsertIntelligenceFeature) {
    const [feature] = await db.insert(intelligenceFeatures).values(data).returning();
    return feature;
  }

  async updateIntelligenceFeature(id: string, data: Partial<InsertIntelligenceFeature>) {
    await db.update(intelligenceFeatures).set(data).where(eq(intelligenceFeatures.id, id));
  }

  async deleteIntelligenceFeature(id: string) {
    await db.delete(intelligenceFeatures).where(eq(intelligenceFeatures.id, id));
  }

  // Analysis Configurations
  async getAllAnalysisConfigurations() {
    return await db.select().from(analysisConfigurations).orderBy(analysisConfigurations.createdAt);
  }

  async createAnalysisConfiguration(data: InsertAnalysisConfiguration) {
    const [config] = await db.insert(analysisConfigurations).values(data).returning();
    return config;
  }

  async updateAnalysisConfiguration(id: string, data: Partial<InsertAnalysisConfiguration>) {
    await db.update(analysisConfigurations).set(data).where(eq(analysisConfigurations.id, id));
  }

  async deleteAnalysisConfiguration(id: string) {
    await db.delete(analysisConfigurations).where(eq(analysisConfigurations.id, id));
  }

  // ============================================================================
  // SECURITY METHODS
  // ============================================================================

  // Password Management
  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  // Two-Factor Authentication
  async update2FASecret(
    userId: string,
    secret: string | null,
    enabled: boolean,
    backupCodes?: string[]
  ): Promise<void> {
    await db
      .update(users)
      .set({
        twoFactorSecret: secret,
        twoFactorEnabled: enabled,
        twoFactorBackupCodes: backupCodes ? backupCodes : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async get2FAStatus(userId: string): Promise<{
    enabled: boolean;
    secret: string | null;
    backupCodes: string[] | null;
  }> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    return {
      enabled: user.twoFactorEnabled,
      secret: user.twoFactorSecret,
      backupCodes: user.twoFactorBackupCodes as string[] | null,
    };
  }

  async use2FABackupCode(userId: string, remainingCodes: string[]): Promise<void> {
    await db
      .update(users)
      .set({
        twoFactorBackupCodes: remainingCodes,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Secure File Sharing
  async createSecureFileShare(shareData: InsertSecureFileShare): Promise<SecureFileShare> {
    const [share] = await db
      .insert(secureFileShares)
      .values(shareData)
      .returning();
    return share;
  }

  async getSecureFileShare(id: string): Promise<SecureFileShare | undefined> {
    const [share] = await db
      .select()
      .from(secureFileShares)
      .where(eq(secureFileShares.id, id));
    return share;
  }

  async getUserFileShares(userId: string): Promise<SecureFileShare[]> {
    return await db
      .select()
      .from(secureFileShares)
      .where(eq(secureFileShares.userId, userId))
      .orderBy(desc(secureFileShares.createdAt));
  }

  async incrementFileShareAccess(id: string, ipAddress: string): Promise<void> {
    const share = await this.getSecureFileShare(id);
    if (!share) {
      throw new Error("File share not found");
    }

    await db
      .update(secureFileShares)
      .set({
        accessCount: share.accessCount + 1,
        lastAccessedAt: new Date(),
        lastAccessedIp: ipAddress,
      })
      .where(eq(secureFileShares.id, id));
  }

  async deactivateFileShare(id: string): Promise<void> {
    await db
      .update(secureFileShares)
      .set({ isActive: false })
      .where(eq(secureFileShares.id, id));
  }

  async cleanupExpiredFileShares(): Promise<void> {
    const now = new Date();
    await db
      .delete(secureFileShares)
      .where(lte(secureFileShares.expiresAt, now));
  }

  // User Preferences
  async getUserPreferences(userId: string): Promise<UserPreferences | undefined> {
    const [preferences] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId));
    return preferences;
  }

  async upsertUserPreferences(
    userId: string,
    preferencesData: Partial<InsertUserPreferences>
  ): Promise<UserPreferences> {
    const existing = await this.getUserPreferences(userId);

    if (existing) {
      // Update existing preferences
      const [updated] = await db
        .update(userPreferences)
        .set({
          ...preferencesData,
          updatedAt: new Date(),
        })
        .where(eq(userPreferences.userId, userId))
        .returning();
      return updated;
    } else {
      // Create new preferences with defaults
      const [created] = await db
        .insert(userPreferences)
        .values({
          userId,
          ...preferencesData,
        })
        .returning();
      return created;
    }
  }

  // Video Metadata Management
  async updateVideoMetadata(analysisId: string, metadata: VideoMetadata): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({
        latitude: metadata.latitude,
        longitude: metadata.longitude,
        locationName: metadata.locationName,
        recordedAt: metadata.recordedAt,
        cameraSource: metadata.cameraSource,
        weatherConditions: metadata.weatherConditions,
        tags: metadata.tags,
        notes: metadata.notes,
      })
      .where(eq(videoAnalyses.id, analysisId));
  }

  // Threat Registry
  async createThreatRegistryEntry(entry: InsertThreatRegistry): Promise<ThreatRegistry> {
    const [created] = await db
      .insert(threatRegistry)
      .values(entry)
      .returning();
    return created;
  }

  async getThreatRegistryEntry(id: string): Promise<ThreatRegistry | undefined> {
    const [entry] = await db
      .select()
      .from(threatRegistry)
      .where(eq(threatRegistry.id, id));
    return entry;
  }

  async getThreatRegistryByPlate(plateNumber: string): Promise<ThreatRegistry | undefined> {
    const [entry] = await db
      .select()
      .from(threatRegistry)
      .where(eq(threatRegistry.plateNumber, plateNumber));
    return entry;
  }

  async getThreatRegistryEntryWithAppearances(id: string): Promise<ThreatRegistryWithAppearances | undefined> {
    const entry = await this.getThreatRegistryEntry(id);
    if (!entry) return undefined;

    const appearances = await this.getThreatRegistryAppearances(id);
    
    // Get user details
    let registeredByUser: User | undefined;
    let assignedToUser: User | undefined;

    if (entry.registeredBy) {
      registeredByUser = await this.getUser(entry.registeredBy);
    }
    if (entry.assignedTo) {
      assignedToUser = await this.getUser(entry.assignedTo);
    }

    return {
      ...entry,
      appearances,
      registeredByUser,
      assignedToUser,
    };
  }

  async getAllThreatRegistryEntries(userId?: string): Promise<ThreatRegistryWithAppearances[]> {
    const query = userId
      ? db.select().from(threatRegistry).where(eq(threatRegistry.registeredBy, userId)).orderBy(desc(threatRegistry.lastSeenAt))
      : db.select().from(threatRegistry).orderBy(desc(threatRegistry.lastSeenAt));
    
    const entries = await query;

    // Enrich each entry with appearances and user details
    const enriched = await Promise.all(
      entries.map(async (entry) => {
        const appearances = await this.getThreatRegistryAppearances(entry.id);
        let registeredByUser: User | undefined;
        let assignedToUser: User | undefined;

        if (entry.registeredBy) {
          registeredByUser = await this.getUser(entry.registeredBy);
        }
        if (entry.assignedTo) {
          assignedToUser = await this.getUser(entry.assignedTo);
        }

        return {
          ...entry,
          appearances,
          registeredByUser,
          assignedToUser,
        };
      })
    );

    return enriched;
  }

  async updateThreatRegistryEntry(id: string, updates: UpdateThreatRegistry): Promise<void> {
    await db
      .update(threatRegistry)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(threatRegistry.id, id));
  }

  async deleteThreatRegistryEntry(id: string): Promise<void> {
    await db.delete(threatRegistry).where(eq(threatRegistry.id, id));
  }

  // Threat Registry Appearances
  async addThreatRegistryAppearance(appearance: InsertThreatRegistryAppearance): Promise<ThreatRegistryAppearance> {
    const [created] = await db
      .insert(threatRegistryAppearances)
      .values(appearance)
      .returning();
    return created;
  }

  async getThreatRegistryAppearances(registryId: string): Promise<ThreatRegistryAppearance[]> {
    return await db
      .select()
      .from(threatRegistryAppearances)
      .where(eq(threatRegistryAppearances.registryId, registryId))
      .orderBy(desc(threatRegistryAppearances.detectionTimestamp));
  }

  // Aggregate Threats from User Analyses (Dynamic Threat View)
  async getAggregatedThreatsFromAnalyses(userId: string): Promise<any[]> {
    // Get all completed analyses for the user
    const analyses = await db
      .select()
      .from(videoAnalyses)
      .where(and(
        eq(videoAnalyses.userId, userId),
        eq(videoAnalyses.status, 'completed')
      ));

    if (analyses.length === 0) {
      return [];
    }

    const analysisIds = analyses.map(a => a.id);

    // Get all detected vehicles with plates for these analyses
    const vehicles = await db
      .select({
        vehicle: detectedVehicles,
        plate: licensePlates,
        analysis: videoAnalyses,
      })
      .from(detectedVehicles)
      .leftJoin(licensePlates, eq(licensePlates.vehicleId, detectedVehicles.id))
      .leftJoin(videoAnalyses, eq(videoAnalyses.id, detectedVehicles.analysisId))
      .where(inArray(detectedVehicles.analysisId, analysisIds));

    // Group by license plate
    const plateGroups = new Map<string, any[]>();
    vehicles.forEach((v) => {
      if (v.plate?.plateNumber) {
        const key = v.plate.plateNumber;
        if (!plateGroups.has(key)) {
          plateGroups.set(key, []);
        }
        plateGroups.get(key)!.push(v);
      }
    });

    // Build aggregated threat data
    const threats: any[] = [];
    plateGroups.forEach((groupVehicles, plateNumber) => {
      // Only show vehicles that appear more than once (potential threats)
      if (groupVehicles.length < 2) return;

      const sortedVehicles = groupVehicles.sort((a, b) => a.vehicle.timestamp - b.vehicle.timestamp);
      const firstVehicle = sortedVehicles[0];
      const lastVehicle = sortedVehicles[sortedVehicles.length - 1];

      // Get unique analyses this vehicle appears in
      const analysisAppearances = new Map<string, any>();
      groupVehicles.forEach(v => {
        if (v.analysis) {
          if (!analysisAppearances.has(v.analysis.id)) {
            analysisAppearances.set(v.analysis.id, {
              analysisId: v.analysis.id,
              filename: v.analysis.filename,
              recordedAt: v.analysis.recordedAt,
              locationName: v.analysis.locationName,
              appearances: [],
            });
          }
          analysisAppearances.get(v.analysis.id)!.appearances.push({
            timestamp: v.vehicle.timestamp,
            vehicleId: v.vehicle.id,
            thumbnailUrl: v.vehicle.thumbnailUrl,
            confidence: v.vehicle.confidence,
          });
        }
      });

      // Calculate threat level
      let threatLevel: 'critical' | 'high' | 'medium' = 'medium';
      const appearanceCount = groupVehicles.length;
      const uniqueAnalysisCount = analysisAppearances.size;

      if (uniqueAnalysisCount >= 3 || appearanceCount >= 5) {
        threatLevel = 'critical';
      } else if (uniqueAnalysisCount >= 2 || appearanceCount >= 3) {
        threatLevel = 'high';
      }

      threats.push({
        plateNumber,
        vehicleType: firstVehicle.vehicle.vehicleType,
        vehicleModel: firstVehicle.vehicle.vehicleModel,
        color: firstVehicle.vehicle.color,
        totalAppearances: appearanceCount,
        uniqueAnalyses: uniqueAnalysisCount,
        threatLevel,
        firstSeen: firstVehicle.analysis?.uploadedAt || firstVehicle.analysis?.recordedAt,
        lastSeen: lastVehicle.analysis?.uploadedAt || lastVehicle.analysis?.recordedAt,
        analyses: Array.from(analysisAppearances.values()),
      });
    });

    // Sort by threat level (critical first) then by appearances
    threats.sort((a, b) => {
      const levelOrder: Record<string, number> = { critical: 0, high: 1, medium: 2 };
      if (levelOrder[a.threatLevel] !== levelOrder[b.threatLevel]) {
        return levelOrder[a.threatLevel] - levelOrder[b.threatLevel];
      }
      return b.totalAppearances - a.totalAppearances;
    });

    return threats;
  }

  // Status Tags (User-Defined Workflow Status)
  async createStatusTag(tag: InsertStatusTag): Promise<StatusTag> {
    const [created] = await db
      .insert(statusTags)
      .values(tag)
      .returning();
    return created;
  }

  async getUserStatusTags(userId: string): Promise<StatusTag[]> {
    return await db
      .select()
      .from(statusTags)
      .where(and(
        eq(statusTags.userId, userId),
        eq(statusTags.isActive, true)
      ))
      .orderBy(statusTags.sortOrder, statusTags.name);
  }

  async getStatusTag(id: string): Promise<StatusTag | undefined> {
    const [tag] = await db
      .select()
      .from(statusTags)
      .where(eq(statusTags.id, id));
    return tag;
  }

  async updateStatusTag(id: string, updates: Partial<InsertStatusTag>): Promise<void> {
    await db
      .update(statusTags)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(statusTags.id, id));
  }

  async deleteStatusTag(id: string): Promise<void> {
    // Set isActive to false instead of hard delete (preserves history)
    await db
      .update(statusTags)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(statusTags.id, id));
  }

  // Community Sharing
  async shareAnalysisToCommunity(analysisId: string, userId: string, title?: string, description?: string, shareOptions?: any): Promise<CommunityAnalysisShare> {
    // Update analysis to mark as shared - build update object conditionally
    const analysisUpdate: any = {
      sharedToCommunity: true,
    };
    if (title !== undefined) analysisUpdate.communityShareTitle = title;
    if (description !== undefined) analysisUpdate.communityShareDescription = description;
    
    await db
      .update(videoAnalyses)
      .set(analysisUpdate)
      .where(eq(videoAnalyses.id, analysisId));

    // Create or update community share record
    const [share] = await db
      .insert(communityAnalysisShares)
      .values({
        analysisId,
        sharedBy: userId,
        shareOptions: shareOptions,
      })
      .onConflictDoUpdate({
        target: communityAnalysisShares.analysisId,
        set: {
          shareOptions: shareOptions,
        },
      })
      .returning();
    return share;
  }

  async getCommunityAnalysisShare(analysisId: string): Promise<CommunityAnalysisShare | undefined> {
    const [share] = await db
      .select()
      .from(communityAnalysisShares)
      .where(eq(communityAnalysisShares.analysisId, analysisId));
    return share;
  }

  async updateCommunityAnalysisShare(analysisId: string, title?: string, description?: string, shareOptions?: any): Promise<CommunityAnalysisShare> {
    // Update analysis fields - build update object conditionally
    const analysisUpdate: any = {};
    if (title !== undefined) analysisUpdate.communityShareTitle = title;
    if (description !== undefined) analysisUpdate.communityShareDescription = description;
    
    if (Object.keys(analysisUpdate).length > 0) {
      await db
        .update(videoAnalyses)
        .set(analysisUpdate)
        .where(eq(videoAnalyses.id, analysisId));
    }

    // Update community share record
    const [share] = await db
      .update(communityAnalysisShares)
      .set({
        shareOptions: shareOptions,
      })
      .where(eq(communityAnalysisShares.analysisId, analysisId))
      .returning();
    
    return share;
  }

  async unshareAnalysisFromCommunity(analysisId: string): Promise<void> {
    // Update analysis to mark as not shared
    await db
      .update(videoAnalyses)
      .set({
        sharedToCommunity: false,
        communityShareTitle: null,
        communityShareDescription: null,
      })
      .where(eq(videoAnalyses.id, analysisId));

    // Delete community share record
    await db
      .delete(communityAnalysisShares)
      .where(eq(communityAnalysisShares.analysisId, analysisId));
  }

  async getCommunityAnalyses(options: {
    search?: string;
    sort?: string;
    featured?: boolean;
    excludeUserId?: string;
  }): Promise<(CommunityAnalysisShare & { analysis: AnalysisWithVehicles; sharedByUser: User })[]> {
    // Build query
    let query = db
      .select()
      .from(communityAnalysisShares)
      .leftJoin(videoAnalyses, eq(communityAnalysisShares.analysisId, videoAnalyses.id))
      .leftJoin(users, eq(communityAnalysisShares.sharedBy, users.id));

    // Apply filters
    const conditions: any[] = [eq(videoAnalyses.sharedToCommunity, true)];
    
    if (options.featured) {
      conditions.push(eq(communityAnalysisShares.isFeatured, true));
    }
    
    if (options.excludeUserId) {
      conditions.push(drizzleSql`${videoAnalyses.userId} != ${options.excludeUserId}`);
    }

    const results = await query.where(and(...conditions));

    // Get vehicles for each analysis
    const analysisIds = results.map(r => r.video_analyses?.id).filter(Boolean) as string[];
    const vehiclesWithPlates = await this.getBulkVehiclesWithPlates(analysisIds);

    return results.map(r => ({
      ...r.community_analysis_shares!,
      analysis: {
        ...r.video_analyses!,
        vehicles: vehiclesWithPlates[r.video_analyses!.id] || [],
      } as AnalysisWithVehicles,
      sharedByUser: r.users!,
    }));
  }

  async getCommunityAnalysisDetails(analysisId: string): Promise<(CommunityAnalysisShare & { analysis: AnalysisWithVehicles; sharedByUser: User }) | undefined> {
    const [result] = await db
      .select()
      .from(communityAnalysisShares)
      .leftJoin(videoAnalyses, eq(communityAnalysisShares.analysisId, videoAnalyses.id))
      .leftJoin(users, eq(communityAnalysisShares.sharedBy, users.id))
      .where(eq(communityAnalysisShares.analysisId, analysisId));

    if (!result) return undefined;

    // Get shareOptions to determine what data to include
    const shareOptions = result.community_analysis_shares!.shareOptions as any || {
      shareVehicleDetections: true,
      shareThreatAssessment: true,
      shareLicensePlates: true,
      shareRouteContext: true,
      shareAIAnalysis: true,
      shareMetadataTags: true,
      shareAnalystReviews: false,
      shareVideoPreview: false,
    };

    // Get vehicles if vehicle detections are shared
    let vehicles: any[] = [];
    if (shareOptions.shareVehicleDetections) {
      vehicles = await this.getVehiclesByAnalysisId(analysisId);
      
      // If license plates shouldn't be shared, remove them from vehicles
      if (!shareOptions.shareLicensePlates) {
        vehicles = vehicles.map((v: any) => ({
          ...v,
          licensePlate: null,
          plateConfidence: null,
          licensePlates: [],
        }));
      }
    }

    // Build filtered analysis object
    const analysis: any = result.video_analyses!;
    const filteredAnalysis: any = {
      id: analysis.id,
      filename: analysis.filename,
      userId: analysis.userId,
      uploadedAt: analysis.uploadedAt,
      completedAt: analysis.completedAt,
      status: analysis.status,
      sharedToCommunity: analysis.sharedToCommunity,
      communityShareTitle: analysis.communityShareTitle,
      communityShareDescription: analysis.communityShareDescription,
      isFinalized: analysis.isFinalized,
      vehicles,
    };

    // Conditionally include data based on shareOptions
    if (shareOptions.shareThreatAssessment) {
      filteredAnalysis.overallThreatLevel = analysis.overallThreatLevel;
      filteredAnalysis.keyFindings = analysis.keyFindings;
      filteredAnalysis.recommendations = analysis.recommendations;
      filteredAnalysis.detectedThreats = analysis.detectedThreats;
    } else {
      filteredAnalysis.overallThreatLevel = null;
      filteredAnalysis.keyFindings = null;
      filteredAnalysis.recommendations = null;
      filteredAnalysis.detectedThreats = null;
    }

    if (shareOptions.shareRouteContext) {
      filteredAnalysis.geolocation = analysis.geolocation;
      filteredAnalysis.recordingDateTime = analysis.recordingDateTime;
      filteredAnalysis.cameraSource = analysis.cameraSource;
      filteredAnalysis.weatherConditions = analysis.weatherConditions;
      filteredAnalysis.trafficConditions = analysis.trafficConditions;
      filteredAnalysis.locationDescription = analysis.locationDescription;
      filteredAnalysis.contextNotes = analysis.contextNotes;
    } else {
      filteredAnalysis.geolocation = null;
      filteredAnalysis.recordingDateTime = null;
      filteredAnalysis.cameraSource = null;
      filteredAnalysis.weatherConditions = null;
      filteredAnalysis.trafficConditions = null;
      filteredAnalysis.locationDescription = null;
      filteredAnalysis.contextNotes = null;
    }

    if (shareOptions.shareAIAnalysis) {
      filteredAnalysis.aiAnalysisReport = analysis.aiAnalysisReport;
      filteredAnalysis.detectedPatterns = analysis.detectedPatterns;
    } else {
      filteredAnalysis.aiAnalysisReport = null;
      filteredAnalysis.detectedPatterns = null;
    }

    if (shareOptions.shareMetadataTags) {
      filteredAnalysis.customTags = analysis.customTags;
    } else {
      filteredAnalysis.customTags = null;
    }

    if (shareOptions.shareVideoPreview) {
      filteredAnalysis.videoUrl = analysis.videoUrl;
    } else {
      filteredAnalysis.videoUrl = null;
    }

    // Note: shareAnalystReviews filtering would need to be handled in separate query
    // as analyst reviews are in a different table

    return {
      ...result.community_analysis_shares!,
      analysis: filteredAnalysis as AnalysisWithVehicles,
      sharedByUser: result.users!,
    };
  }

  async trackCommunityAnalysisView(analysisId: string): Promise<void> {
    await db
      .update(communityAnalysisShares)
      .set({
        viewCount: drizzleSql`${communityAnalysisShares.viewCount} + 1`,
        lastViewedAt: new Date(),
      })
      .where(eq(communityAnalysisShares.analysisId, analysisId));
  }

  async voteOnCommunityAnalysis(analysisId: string, userId: string, vote: 'up' | 'down'): Promise<void> {
    const field = vote === 'up' ? communityAnalysisShares.upvotes : communityAnalysisShares.downvotes;
    await db
      .update(communityAnalysisShares)
      .set({
        [vote === 'up' ? 'upvotes' : 'downvotes']: drizzleSql`${field} + 1`,
      })
      .where(eq(communityAnalysisShares.analysisId, analysisId));
  }

  // Analysis References
  async createAnalysisReference(data: InsertAnalysisReference): Promise<AnalysisReference> {
    const [reference] = await db
      .insert(analysisReferences)
      .values(data)
      .returning();

    // Increment reference count on community share
    await db
      .update(communityAnalysisShares)
      .set({
        referenceCount: drizzleSql`${communityAnalysisShares.referenceCount} + 1`,
      })
      .where(eq(communityAnalysisShares.analysisId, data.referencedAnalysisId));

    return reference;
  }

  async getAnalysisReferences(sourceAnalysisId: string): Promise<(AnalysisReference & { referencedAnalysis: AnalysisWithVehicles })[]> {
    const references = await db
      .select()
      .from(analysisReferences)
      .where(eq(analysisReferences.sourceAnalysisId, sourceAnalysisId));

    const results = [];
    for (const ref of references) {
      const analysis = await this.getVideoAnalysisWithVehicles(ref.referencedAnalysisId);
      if (analysis) {
        results.push({
          ...ref,
          referencedAnalysis: analysis,
        });
      }
    }
    return results;
  }

  // Threat Validation
  async createThreatValidation(validation: InsertThreatValidation): Promise<ThreatValidation> {
    const [created] = await db
      .insert(threatValidations)
      .values(validation)
      .returning();

    // Update vehicle validation status
    await db
      .update(detectedVehicles)
      .set({
        userValidationStatus: validation.validationStatus,
        validatedAt: new Date(),
        validationNotes: validation.validationNotes,
      })
      .where(eq(detectedVehicles.id, validation.vehicleId));

    return created;
  }

  async getVehicleValidations(vehicleId: string): Promise<ThreatValidation[]> {
    return await db
      .select()
      .from(threatValidations)
      .where(eq(threatValidations.vehicleId, vehicleId))
      .orderBy(desc(threatValidations.validatedAt));
  }

  async updateVehicleValidationStatus(vehicleId: string, status: string, notes?: string): Promise<void> {
    await db
      .update(detectedVehicles)
      .set({
        userValidationStatus: status,
        validatedAt: new Date(),
        validationNotes: notes,
      })
      .where(eq(detectedVehicles.id, vehicleId));
  }

  // Analysis Versioning
  async createAnalysisVersion(parentAnalysisId: string, newAnalysis: InsertVideoAnalysis): Promise<VideoAnalysis> {
    // Get parent analysis to determine next version number
    const parent = await this.getVideoAnalysis(parentAnalysisId);
    if (!parent) {
      throw new Error("Parent analysis not found");
    }

    // Get all versions to determine next version number
    const versions = await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.parentAnalysisId, parentAnalysisId));
    
    const nextVersion = versions.length > 0 
      ? Math.max(...versions.map(v => v.analysisVersion || 1)) + 1 
      : 2;

    // Create new version
    const [created] = await db
      .insert(videoAnalyses)
      .values({
        ...newAnalysis,
        parentAnalysisId,
        analysisVersion: nextVersion,
        isDraft: true,
        isFinalized: false,
      })
      .returning();

    return created;
  }

  async getAnalysisVersions(parentAnalysisId: string): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.parentAnalysisId, parentAnalysisId))
      .orderBy(desc(videoAnalyses.analysisVersion));
  }

  async finalizeAnalysis(analysisId: string): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({
        isDraft: false,
        isFinalized: true,
        finalizedAt: new Date(),
      })
      .where(eq(videoAnalyses.id, analysisId));
  }

  async createVersionComparison(data: InsertAnalysisVersionComparison): Promise<AnalysisVersionComparison> {
    const [comparison] = await db
      .insert(analysisVersionComparisons)
      .values(data)
      .returning();
    return comparison;
  }

  async getVersionComparison(olderVersionId: string, newerVersionId: string): Promise<AnalysisVersionComparison | undefined> {
    const [comparison] = await db
      .select()
      .from(analysisVersionComparisons)
      .where(
        and(
          eq(analysisVersionComparisons.olderVersionId, olderVersionId),
          eq(analysisVersionComparisons.newerVersionId, newerVersionId)
        )
      );
    return comparison;
  }

  // Helper method to get vehicles with plates in bulk
  private async getBulkVehiclesWithPlates(analysisIds: string[]): Promise<Record<string, VehicleWithPlates[]>> {
    if (analysisIds.length === 0) return {};

    const vehicles = await db
      .select()
      .from(detectedVehicles)
      .where(inArray(detectedVehicles.analysisId, analysisIds));

    const vehicleIds = vehicles.map(v => v.id);
    const plates = vehicleIds.length > 0
      ? await db.select().from(licensePlates).where(inArray(licensePlates.vehicleId, vehicleIds))
      : [];

    const result: Record<string, VehicleWithPlates[]> = {};
    for (const analysisId of analysisIds) {
      result[analysisId] = [];
    }

    for (const vehicle of vehicles) {
      const vehiclePlates = plates.filter(p => p.vehicleId === vehicle.id);
      result[vehicle.analysisId].push({
        ...vehicle,
        plates: vehiclePlates,
      });
    }

    return result;
  }

  // ============================================================================
  // COMMUNITY PORTAL STORAGE METHODS
  // ============================================================================

  // Category Methods
  async getCommunityCategories(): Promise<any[]> {
    try {
      return await db
        .select()
        .from(communityCategories)
        .where(eq(communityCategories.isActive, true))
        .orderBy(asc(communityCategories.sortOrder));
    } catch (error) {
      console.error('Error getting community categories:', error);
      throw error;
    }
  }

  async getCommunityCategoryById(id: string): Promise<any | null> {
    try {
      const [category] = await db
        .select()
        .from(communityCategories)
        .where(eq(communityCategories.id, id));
      return category || null;
    } catch (error) {
      console.error('Error getting community category by id:', error);
      throw error;
    }
  }

  async createCommunityCategory(data: any): Promise<any> {
    try {
      const slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const [category] = await db
        .insert(communityCategories)
        .values({ ...data, slug })
        .returning();
      return category;
    } catch (error) {
      console.error('Error creating community category:', error);
      throw error;
    }
  }

  async updateCommunityCategory(id: string, data: any): Promise<void> {
    try {
      await db
        .update(communityCategories)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(communityCategories.id, id));
    } catch (error) {
      console.error('Error updating community category:', error);
      throw error;
    }
  }

  async deleteCommunityCategory(id: string): Promise<void> {
    try {
      await db.delete(communityCategories).where(eq(communityCategories.id, id));
    } catch (error) {
      console.error('Error deleting community category:', error);
      throw error;
    }
  }

  // Post Methods
  async getCommunityPosts(filters: {
    categoryId?: string;
    postType?: string;
    visibility?: string;
    status?: string;
    userId?: string;
    search?: string;
    sortBy?: string;
    limit?: number;
    offset?: number;
  }): Promise<any[]> {
    try {
      let query = db
        .select({
          post: communityPosts,
          author: users,
          category: communityCategories,
        })
        .from(communityPosts)
        .leftJoin(users, eq(communityPosts.authorId, users.id))
        .leftJoin(communityCategories, eq(communityPosts.categoryId, communityCategories.id));

      const conditions: any[] = [];

      if (filters.categoryId) {
        conditions.push(eq(communityPosts.categoryId, filters.categoryId));
      }
      if (filters.postType) {
        conditions.push(eq(communityPosts.postType, filters.postType));
      }
      if (filters.visibility) {
        conditions.push(eq(communityPosts.visibility, filters.visibility));
      }
      if (filters.status) {
        conditions.push(eq(communityPosts.status, filters.status));
      }
      if (filters.userId) {
        conditions.push(eq(communityPosts.authorId, filters.userId));
      }
      if (filters.search) {
        conditions.push(
          or(
            like(communityPosts.title, `%${filters.search}%`),
            like(communityPosts.content, `%${filters.search}%`)
          )
        );
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as typeof query;
      }

      if (filters.sortBy === 'newest') {
        query = query.orderBy(desc(communityPosts.createdAt)) as typeof query;
      } else if (filters.sortBy === 'oldest') {
        query = query.orderBy(asc(communityPosts.createdAt)) as typeof query;
      } else if (filters.sortBy === 'mostViewed') {
        query = query.orderBy(desc(communityPosts.viewCount)) as typeof query;
      } else if (filters.sortBy === 'mostUpvoted') {
        query = query.orderBy(desc(communityPosts.upvoteCount)) as typeof query;
      } else {
        query = query.orderBy(desc(communityPosts.lastActivityAt)) as typeof query;
      }

      if (filters.limit) {
        query = query.limit(filters.limit) as typeof query;
      }
      if (filters.offset) {
        query = query.offset(filters.offset) as typeof query;
      }

      const results = await query;
      return results.map(r => ({
        ...r.post,
        author: r.author,
        category: r.category,
      }));
    } catch (error) {
      console.error('Error getting community posts:', error);
      throw error;
    }
  }

  async getCommunityPostByIdOrSlug(idOrSlug: string, userId?: string): Promise<any | null> {
    try {
      const [result] = await db
        .select({
          post: communityPosts,
          author: users,
          category: communityCategories,
        })
        .from(communityPosts)
        .leftJoin(users, eq(communityPosts.authorId, users.id))
        .leftJoin(communityCategories, eq(communityPosts.categoryId, communityCategories.id))
        .where(or(eq(communityPosts.id, idOrSlug), eq(communityPosts.slug, idOrSlug)));

      if (!result) return null;

      const tags = await this.getPostTags(result.post.id);
      let userReaction = null;
      if (userId) {
        userReaction = await this.getUserPostReaction(userId, result.post.id);
      }

      return {
        ...result.post,
        author: result.author,
        category: result.category,
        tags,
        userReaction,
      };
    } catch (error) {
      console.error('Error getting community post by id or slug:', error);
      throw error;
    }
  }

  async createCommunityPost(data: any): Promise<any> {
    try {
      const slug = data.title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const [post] = await db
        .insert(communityPosts)
        .values({ ...data, slug })
        .returning();

      await db
        .update(communityCategories)
        .set({ postCount: drizzleSql`${communityCategories.postCount} + 1` })
        .where(eq(communityCategories.id, data.categoryId));

      return post;
    } catch (error) {
      console.error('Error creating community post:', error);
      throw error;
    }
  }

  async updateCommunityPost(id: string, data: any): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error updating community post:', error);
      throw error;
    }
  }

  async deleteCommunityPost(id: string): Promise<void> {
    try {
      const [post] = await db
        .select()
        .from(communityPosts)
        .where(eq(communityPosts.id, id));

      if (post) {
        await db.delete(communityPosts).where(eq(communityPosts.id, id));
        await db
          .update(communityCategories)
          .set({ postCount: drizzleSql`${communityCategories.postCount} - 1` })
          .where(eq(communityCategories.id, post.categoryId));
      }
    } catch (error) {
      console.error('Error deleting community post:', error);
      throw error;
    }
  }

  async incrementPostViewCount(id: string): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({ viewCount: drizzleSql`${communityPosts.viewCount} + 1` })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error incrementing post view count:', error);
      throw error;
    }
  }

  async togglePostPin(id: string, isPinned: boolean): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({ isPinned, updatedAt: new Date() })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error toggling post pin:', error);
      throw error;
    }
  }

  async togglePostLock(id: string, isLocked: boolean): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({ isLocked, updatedAt: new Date() })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error toggling post lock:', error);
      throw error;
    }
  }

  async togglePostFeature(id: string, isFeatured: boolean): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({ isFeatured, updatedAt: new Date() })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error toggling post feature:', error);
      throw error;
    }
  }

  async updatePostStatus(id: string, status: string, moderatorId?: string, notes?: string): Promise<void> {
    try {
      await db
        .update(communityPosts)
        .set({
          status,
          moderatedBy: moderatorId || null,
          moderatedAt: moderatorId ? new Date() : null,
          moderationNotes: notes || null,
          updatedAt: new Date(),
        })
        .where(eq(communityPosts.id, id));
    } catch (error) {
      console.error('Error updating post status:', error);
      throw error;
    }
  }

  // Comment Methods
  async getPostComments(postId: string, userId?: string): Promise<any[]> {
    try {
      const comments = await db
        .select({
          comment: communityComments,
          author: users,
        })
        .from(communityComments)
        .leftJoin(users, eq(communityComments.authorId, users.id))
        .where(eq(communityComments.postId, postId))
        .orderBy(asc(communityComments.createdAt));

      const commentsWithReactions = await Promise.all(
        comments.map(async (c) => {
          let userReaction = null;
          if (userId) {
            userReaction = await this.getUserCommentReaction(userId, c.comment.id);
          }
          return {
            ...c.comment,
            author: c.author,
            userReaction,
          };
        })
      );

      return commentsWithReactions;
    } catch (error) {
      console.error('Error getting post comments:', error);
      throw error;
    }
  }

  async getCommunityCommentById(id: string): Promise<any | null> {
    try {
      const [comment] = await db
        .select()
        .from(communityComments)
        .where(eq(communityComments.id, id));
      return comment || null;
    } catch (error) {
      console.error('Error getting community comment by id:', error);
      throw error;
    }
  }

  async createCommunityComment(data: any): Promise<any> {
    try {
      return await db.transaction(async (tx) => {
        const [comment] = await tx
          .insert(communityComments)
          .values(data)
          .returning();

        await tx
          .update(communityPosts)
          .set({
            commentCount: drizzleSql`${communityPosts.commentCount} + 1`,
            lastActivityAt: new Date(),
          })
          .where(eq(communityPosts.id, data.postId));

        if (data.parentCommentId) {
          await tx
            .update(communityComments)
            .set({ replyCount: drizzleSql`${communityComments.replyCount} + 1` })
            .where(eq(communityComments.id, data.parentCommentId));
        }

        return comment;
      });
    } catch (error) {
      console.error('Error creating community comment:', error);
      throw error;
    }
  }

  async updateCommunityComment(id: string, data: any): Promise<void> {
    try {
      await db
        .update(communityComments)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(communityComments.id, id));
    } catch (error) {
      console.error('Error updating community comment:', error);
      throw error;
    }
  }

  async deleteCommunityComment(id: string): Promise<void> {
    try {
      const [comment] = await db
        .select()
        .from(communityComments)
        .where(eq(communityComments.id, id));

      if (comment) {
        await db.transaction(async (tx) => {
          await tx.delete(communityComments).where(eq(communityComments.id, id));

          await tx
            .update(communityPosts)
            .set({ commentCount: drizzleSql`${communityPosts.commentCount} - 1` })
            .where(eq(communityPosts.id, comment.postId));

          if (comment.parentCommentId) {
            await tx
              .update(communityComments)
              .set({ replyCount: drizzleSql`${communityComments.replyCount} - 1` })
              .where(eq(communityComments.id, comment.parentCommentId));
          }
        });
      }
    } catch (error) {
      console.error('Error deleting community comment:', error);
      throw error;
    }
  }

  // Reaction Methods
  async toggleCommunityReaction(userId: string, postId: string | null, commentId: string | null, reactionType: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        const conditions = [eq(communityReactions.userId, userId)];
        if (postId) {
          conditions.push(eq(communityReactions.postId, postId));
        }
        if (commentId) {
          conditions.push(eq(communityReactions.commentId, commentId));
        }
        
        const [existing] = await tx
          .select()
          .from(communityReactions)
          .where(and(...conditions));

        if (existing) {
          if (existing.reactionType === reactionType) {
            await tx.delete(communityReactions).where(eq(communityReactions.id, existing.id));

            if (postId) {
              const field = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              await tx
                .update(communityPosts)
                .set({ [field]: drizzleSql`${communityPosts[field]} - 1` })
                .where(eq(communityPosts.id, postId));
            } else if (commentId) {
              const field = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              await tx
                .update(communityComments)
                .set({ [field]: drizzleSql`${communityComments[field]} - 1` })
                .where(eq(communityComments.id, commentId));
            }
          } else {
            await tx
              .update(communityReactions)
              .set({ reactionType })
              .where(eq(communityReactions.id, existing.id));

            if (postId) {
              const oldField = existing.reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              const newField = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              await tx
                .update(communityPosts)
                .set({
                  [oldField]: drizzleSql`${communityPosts[oldField]} - 1`,
                  [newField]: drizzleSql`${communityPosts[newField]} + 1`,
                })
                .where(eq(communityPosts.id, postId));
            } else if (commentId) {
              const oldField = existing.reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              const newField = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
              await tx
                .update(communityComments)
                .set({
                  [oldField]: drizzleSql`${communityComments[oldField]} - 1`,
                  [newField]: drizzleSql`${communityComments[newField]} + 1`,
                })
                .where(eq(communityComments.id, commentId));
            }
          }
        } else {
          await tx
            .insert(communityReactions)
            .values({ userId, postId, commentId, reactionType });

          if (postId) {
            const field = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
            await tx
              .update(communityPosts)
              .set({ [field]: drizzleSql`${communityPosts[field]} + 1` })
              .where(eq(communityPosts.id, postId));
          } else if (commentId) {
            const field = reactionType === 'upvote' ? 'upvoteCount' : 'downvoteCount';
            await tx
              .update(communityComments)
              .set({ [field]: drizzleSql`${communityComments[field]} + 1` })
              .where(eq(communityComments.id, commentId));
          }
        }
      });
    } catch (error) {
      console.error('Error toggling community reaction:', error);
      throw error;
    }
  }

  async getUserPostReaction(userId: string, postId: string): Promise<any | null> {
    try {
      const [reaction] = await db
        .select()
        .from(communityReactions)
        .where(and(eq(communityReactions.userId, userId), eq(communityReactions.postId, postId)));
      return reaction || null;
    } catch (error) {
      console.error('Error getting user post reaction:', error);
      throw error;
    }
  }

  async getUserCommentReaction(userId: string, commentId: string): Promise<any | null> {
    try {
      const [reaction] = await db
        .select()
        .from(communityReactions)
        .where(and(eq(communityReactions.userId, userId), eq(communityReactions.commentId, commentId)));
      return reaction || null;
    } catch (error) {
      console.error('Error getting user comment reaction:', error);
      throw error;
    }
  }

  // Tag Methods
  async getCommunityTags(): Promise<any[]> {
    try {
      return await db
        .select()
        .from(communityTags)
        .orderBy(desc(communityTags.usageCount));
    } catch (error) {
      console.error('Error getting community tags:', error);
      throw error;
    }
  }

  async createCommunityTag(data: any): Promise<any> {
    try {
      const slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const [tag] = await db
        .insert(communityTags)
        .values({ ...data, slug })
        .returning();
      return tag;
    } catch (error) {
      console.error('Error creating community tag:', error);
      throw error;
    }
  }

  async getPostTags(postId: string): Promise<any[]> {
    try {
      const results = await db
        .select({
          tag: communityTags,
        })
        .from(postTags)
        .leftJoin(communityTags, eq(postTags.tagId, communityTags.id))
        .where(eq(postTags.postId, postId));

      return results.map(r => r.tag);
    } catch (error) {
      console.error('Error getting post tags:', error);
      throw error;
    }
  }

  async addTagToPost(postId: string, tagId: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx.insert(postTags).values({ postId, tagId });
        await tx
          .update(communityTags)
          .set({ usageCount: drizzleSql`${communityTags.usageCount} + 1` })
          .where(eq(communityTags.id, tagId));
      });
    } catch (error) {
      console.error('Error adding tag to post:', error);
      throw error;
    }
  }

  async removeTagFromPost(postId: string, tagId: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx
          .delete(postTags)
          .where(and(eq(postTags.postId, postId), eq(postTags.tagId, tagId)));
        await tx
          .update(communityTags)
          .set({ usageCount: drizzleSql`${communityTags.usageCount} - 1` })
          .where(eq(communityTags.id, tagId));
      });
    } catch (error) {
      console.error('Error removing tag from post:', error);
      throw error;
    }
  }

  // Moderation Methods
  async getCommunityFlags(filters: { status?: string; postId?: string; commentId?: string; limit?: number; offset?: number }): Promise<any[]> {
    try {
      let query = db
        .select({
          flag: communityFlags,
          reporter: users,
        })
        .from(communityFlags)
        .leftJoin(users, eq(communityFlags.reporterId, users.id));

      const conditions: any[] = [];
      if (filters.status) {
        conditions.push(eq(communityFlags.status, filters.status));
      }
      if (filters.postId) {
        conditions.push(eq(communityFlags.postId, filters.postId));
      }
      if (filters.commentId) {
        conditions.push(eq(communityFlags.commentId, filters.commentId));
      }

      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as typeof query;
      }

      query = query.orderBy(desc(communityFlags.createdAt)) as typeof query;

      if (filters.limit) {
        query = query.limit(filters.limit) as typeof query;
      }
      if (filters.offset) {
        query = query.offset(filters.offset) as typeof query;
      }

      const results = await query;
      return results.map(r => ({
        ...r.flag,
        reporter: r.reporter,
      }));
    } catch (error) {
      console.error('Error getting community flags:', error);
      throw error;
    }
  }

  async getCommunityFlagById(id: string): Promise<any | null> {
    try {
      const [flag] = await db
        .select()
        .from(communityFlags)
        .where(eq(communityFlags.id, id));
      return flag || null;
    } catch (error) {
      console.error('Error getting community flag by id:', error);
      throw error;
    }
  }

  async createCommunityFlag(data: any): Promise<any> {
    try {
      return await db.transaction(async (tx) => {
        const [flag] = await tx
          .insert(communityFlags)
          .values(data)
          .returning();

        if (data.postId) {
          await tx
            .update(communityPosts)
            .set({ flagCount: drizzleSql`${communityPosts.flagCount} + 1` })
            .where(eq(communityPosts.id, data.postId));
        } else if (data.commentId) {
          await tx
            .update(communityComments)
            .set({ flagCount: drizzleSql`${communityComments.flagCount} + 1` })
            .where(eq(communityComments.id, data.commentId));
        }

        return flag;
      });
    } catch (error) {
      console.error('Error creating community flag:', error);
      throw error;
    }
  }

  async reviewCommunityFlag(id: string, reviewerId: string, status: string, notes: string, action?: string): Promise<void> {
    try {
      await db
        .update(communityFlags)
        .set({
          status,
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          reviewNotes: notes,
          actionTaken: action || null,
        })
        .where(eq(communityFlags.id, id));
    } catch (error) {
      console.error('Error reviewing community flag:', error);
      throw error;
    }
  }

  async getModerationLogs(filters: { limit?: number; offset?: number }): Promise<any[]> {
    try {
      let query = db
        .select({
          log: moderationLogs,
          moderator: users,
        })
        .from(moderationLogs)
        .leftJoin(users, eq(moderationLogs.moderatorId, users.id))
        .orderBy(desc(moderationLogs.createdAt));

      if (filters.limit) {
        query = query.limit(filters.limit) as typeof query;
      }
      if (filters.offset) {
        query = query.offset(filters.offset) as typeof query;
      }

      const results = await query;
      return results.map(r => ({
        ...r.log,
        moderator: r.moderator,
      }));
    } catch (error) {
      console.error('Error getting moderation logs:', error);
      throw error;
    }
  }

  async createModerationLog(data: any): Promise<any> {
    try {
      const [log] = await db
        .insert(moderationLogs)
        .values(data)
        .returning();
      return log;
    } catch (error) {
      console.error('Error creating moderation log:', error);
      throw error;
    }
  }

  // Reputation Methods
  async getUserCommunityReputation(userId: string): Promise<any | null> {
    try {
      let [reputation] = await db
        .select()
        .from(userCommunityReputation)
        .where(eq(userCommunityReputation.userId, userId));

      if (!reputation) {
        [reputation] = await db
          .insert(userCommunityReputation)
          .values({ userId })
          .returning();
      }

      return reputation;
    } catch (error) {
      console.error('Error getting user community reputation:', error);
      throw error;
    }
  }

  async updateUserCommunityReputation(userId: string, updates: any): Promise<void> {
    try {
      await db
        .update(userCommunityReputation)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(userCommunityReputation.userId, userId));
    } catch (error) {
      console.error('Error updating user community reputation:', error);
      throw error;
    }
  }

  async muteCommunityUser(userId: string, mutedUntil: Date, moderatorId: string, reason: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(userCommunityReputation)
          .set({
            isMuted: true,
            mutedUntil,
            updatedAt: new Date(),
          })
          .where(eq(userCommunityReputation.userId, userId));

        await tx.insert(moderationLogs).values({
          moderatorId,
          action: 'mute_user',
          targetType: 'user',
          targetId: userId,
          reason,
          metadata: { mutedUntil },
        });
      });
    } catch (error) {
      console.error('Error muting community user:', error);
      throw error;
    }
  }

  async banCommunityUser(userId: string, moderatorId: string, reason: string): Promise<void> {
    try {
      await db.transaction(async (tx) => {
        await tx
          .update(userCommunityReputation)
          .set({
            isBanned: true,
            bannedAt: new Date(),
            bannedBy: moderatorId,
            banReason: reason,
            updatedAt: new Date(),
          })
          .where(eq(userCommunityReputation.userId, userId));

        await tx.insert(moderationLogs).values({
          moderatorId,
          action: 'ban_user',
          targetType: 'user',
          targetId: userId,
          reason,
        });
      });
    } catch (error) {
      console.error('Error banning community user:', error);
      throw error;
    }
  }

  // Community stats methods
  async getCommunityMemberCount(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql<number>`count(*)` })
        .from(communityMemberships)
        .where(eq(communityMemberships.isActive, true));
      return Number(result[0]?.count) || 0;
    } catch (error) {
      console.error('Error getting community member count:', error);
      return 0;
    }
  }

  async getSharedAnalysesCount(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql<number>`count(*)` })
        .from(communityAnalysisShares);
      return Number(result[0]?.count) || 0;
    } catch (error) {
      console.error('Error getting shared analyses count:', error);
      return 0;
    }
  }

  async getCommunityAnalysisStats(): Promise<{ totalVehicles: number; totalThreats: number }> {
    try {
      // Get all shared analysis IDs
      const sharedAnalyses = await db
        .select({ analysisId: communityAnalysisShares.analysisId })
        .from(communityAnalysisShares);
      
      if (sharedAnalyses.length === 0) {
        return { totalVehicles: 0, totalThreats: 0 };
      }

      const analysisIds = sharedAnalyses.map(s => s.analysisId);

      // Count total vehicles from shared analyses using inArray
      const vehiclesResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(detectedVehicles)
        .where(inArray(detectedVehicles.analysisId, analysisIds));
      
      // Count threats (vehicles with validation status indicating threats)
      const threatsResult = await db
        .select({ count: sql<number>`count(*)` })
        .from(detectedVehicles)
        .where(
          and(
            inArray(detectedVehicles.analysisId, analysisIds),
            inArray(detectedVehicles.userValidationStatus, ['confirmed_threat', 'likely_threat'])
          )
        );

      return {
        totalVehicles: Number(vehiclesResult[0]?.count) || 0,
        totalThreats: Number(threatsResult[0]?.count) || 0,
      };
    } catch (error) {
      console.error('Error getting community analysis stats:', error);
      return { totalVehicles: 0, totalThreats: 0 };
    }
  }

  // Community Membership Management
  async requestCommunityMembership(userId: string): Promise<any> {
    // Check if membership already exists
    const existing = await this.getCommunityMembership(userId);
    if (existing) {
      // If already approved, return existing
      if (existing.status === 'approved') {
        return existing;
      }
      // If denied or pending, update to pending and reset request timestamp
      const [updated] = await db
        .update(communityMemberships)
        .set({
          status: 'pending',
          requestedAt: new Date(),
          reviewedAt: null,
          reviewedBy: null,
          reviewNotes: null,
          updatedAt: new Date(),
        })
        .where(eq(communityMemberships.userId, userId))
        .returning();
      return updated;
    }

    // Create new membership request
    const [membership] = await db
      .insert(communityMemberships)
      .values({
        userId,
        status: 'pending',
        role: 'observer',
      })
      .returning();
    
    return membership;
  }

  async getCommunityMembership(userId: string): Promise<any> {
    const [membership] = await db
      .select()
      .from(communityMemberships)
      .where(eq(communityMemberships.userId, userId));
    return membership;
  }

  async getPendingMembershipRequests(): Promise<any[]> {
    const requests = await db
      .select()
      .from(communityMemberships)
      .leftJoin(users, eq(communityMemberships.userId, users.id))
      .where(eq(communityMemberships.status, 'pending'))
      .orderBy(communityMemberships.requestedAt);
    
    return requests.map(r => ({
      ...r.community_memberships!,
      user: r.users,
    }));
  }

  async reviewMembershipRequest(membershipId: string, reviewedBy: string, status: 'approved' | 'denied', notes?: string): Promise<any> {
    const updateData: any = {
      status,
      reviewedAt: new Date(),
      reviewedBy,
      reviewNotes: notes,
      updatedAt: new Date(),
    };

    // If approved, set joinedAt
    if (status === 'approved') {
      updateData.joinedAt = new Date();
    }

    const [updated] = await db
      .update(communityMemberships)
      .set(updateData)
      .where(eq(communityMemberships.id, membershipId))
      .returning();
    
    return updated;
  }

  // ============================================================================
  // ACTIVITY LOGGING / AUDIT LOGS
  // ============================================================================

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const [auditLog] = await db
      .insert(auditLogs)
      .values(log)
      .returning();
    return auditLog;
  }

  async getAuditLogs(filters?: {
    userId?: string;
    action?: string;
    entityType?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const conditions = [];

    if (filters?.userId) {
      conditions.push(eq(auditLogs.userId, filters.userId));
    }
    if (filters?.action) {
      conditions.push(eq(auditLogs.action, filters.action));
    }
    if (filters?.entityType) {
      conditions.push(eq(auditLogs.entityType, filters.entityType));
    }
    if (filters?.startDate) {
      conditions.push(gte(auditLogs.timestamp, filters.startDate));
    }
    if (filters?.endDate) {
      conditions.push(lte(auditLogs.timestamp, filters.endDate));
    }

    let query = db.select().from(auditLogs);

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const logs = await query
      .orderBy(desc(auditLogs.timestamp))
      .limit(filters?.limit || 100)
      .offset(filters?.offset || 0);

    return logs;
  }

  async getAuditLogsByUser(userId: string, limit: number = 50): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.userId, userId))
      .orderBy(desc(auditLogs.timestamp))
      .limit(limit);
  }

  async getAuditLogsByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    return await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityType, entityType),
          eq(auditLogs.entityId, entityId)
        )
      )
      .orderBy(desc(auditLogs.timestamp));
  }

  // Password Reset Token methods
  async createPasswordResetToken(data: InsertPasswordResetToken): Promise<PasswordResetToken> {
    const [token] = await db
      .insert(passwordResetTokens)
      .values(data)
      .returning();
    return token;
  }

  async getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined> {
    const [result] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);
    return result;
  }

  async markPasswordResetTokenAsUsed(token: string): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ used: true, usedAt: new Date() })
      .where(eq(passwordResetTokens.token, token));
  }

  async deletePasswordResetTokensForUser(userId: string): Promise<void> {
    await db
      .delete(passwordResetTokens)
      .where(eq(passwordResetTokens.userId, userId));
  }

  async cleanupExpiredPasswordResetTokens(): Promise<void> {
    await db
      .delete(passwordResetTokens)
      .where(lt(passwordResetTokens.expiresAt, new Date()));
  }
}

export const storage = new DatabaseStorage();
