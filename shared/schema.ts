import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, real, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User roles enum
export const userRoleEnum = ["super_admin", "admin", "moderator", "threat_analyst", "user"] as const;
export type UserRole = typeof userRoleEnum[number];

// Account types enum
export const accountTypeEnum = ["community", "full"] as const;
export type AccountType = typeof accountTypeEnum[number];

// User storage table (supports both Replit Auth and local authentication)
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  email: varchar("email").unique(),
  passwordHash: varchar("password_hash"), // for local authentication, null for OAuth users
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: text("role").notNull().default("user"), // 'super_admin', 'administrator', 'threat_analyst', 'user'
  isAdmin: boolean("is_admin").notNull().default(false), // kept for backward compatibility
  accountType: varchar("account_type", { length: 20 }).notNull().default("full"), // 'community' or 'full' - determines feature access
  twoFactorSecret: varchar("two_factor_secret"), // TOTP secret for 2FA, null if not enabled
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false), // whether 2FA is active
  twoFactorBackupCodes: jsonb("two_factor_backup_codes"), // array of backup codes for 2FA recovery
  // Dual-community support
  accountOrigin: varchar("account_origin", { length: 30 }).notNull().default("platform"), // 'platform' or 'public_community'
  platformUserId: varchar("platform_user_id"), // If upgraded from public community, references original platform account
  publicAccountLinked: boolean("public_account_linked").notNull().default(false), // Has linked public community account
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Public Community Accounts (separate credentials for public portal users)
export const publicCommunityAccounts = pgTable("public_community_accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  displayName: varchar("display_name", { length: 100 }),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  // Account status
  isVerified: boolean("is_verified").notNull().default(false),
  verificationToken: varchar("verification_token", { length: 255 }),
  verificationTokenExpiry: timestamp("verification_token_expiry"),
  // Password reset
  resetToken: varchar("reset_token", { length: 255 }),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  // Reputation and engagement
  reputationScore: integer("reputation_score").notNull().default(0),
  postCount: integer("post_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  // Upgrade tracking
  hasUpgradedToPlatform: boolean("has_upgraded_to_platform").notNull().default(false),
  platformAccountId: varchar("platform_account_id").references(() => users.id, { onDelete: 'set null' }), // If upgraded
  upgradeInviteToken: varchar("upgrade_invite_token", { length: 255 }),
  upgradeInviteExpiry: timestamp("upgrade_invite_expiry"),
  // Security
  lastLoginAt: timestamp("last_login_at"),
  lastLoginIp: varchar("last_login_ip", { length: 45 }),
  loginAttempts: integer("login_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until"),
  // Timestamps
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertPublicCommunityAccountSchema = createInsertSchema(publicCommunityAccounts).omit({
  id: true,
  reputationScore: true,
  postCount: true,
  commentCount: true,
  hasUpgradedToPlatform: true,
  loginAttempts: true,
  createdAt: true,
  updatedAt: true,
});
export const updatePublicCommunityAccountSchema = insertPublicCommunityAccountSchema.partial();

// Subscription plans (pricing tiers)
export const subscriptionPlans = pgTable("subscription_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(), // "Starter", "Professional", "Enterprise"
  displayName: text("display_name").notNull(),
  description: text("description").notNull(),
  priceMonthly: integer("price_monthly").notNull(), // in cents
  priceYearly: integer("price_yearly"), // in cents, null if not available
  videoLimit: integer("video_limit").notNull(), // max videos per month, -1 for unlimited
  features: jsonb("features").notNull(), // array of base subscription feature descriptions
  trialFeatures: jsonb("trial_features"), // array of trial-specific feature descriptions (null if no trial)
  // Premium features
  allowCustomThreatSettings: boolean("allow_custom_threat_settings").notNull().default(false), // can customize threat detection (PREMIUM)
  allowAdvancedAnalytics: boolean("allow_advanced_analytics").notNull().default(false), // access to advanced analytics
  allowApiAccess: boolean("allow_api_access").notNull().default(false), // API access for integrations
  priorityProcessing: boolean("priority_processing").notNull().default(false), // faster video processing
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  trialDays: integer("trial_days"), // null = no trial, 7/15/30 = trial period in days
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// User subscriptions
export const userSubscriptions = pgTable("user_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  planId: varchar("plan_id").notNull().references(() => subscriptionPlans.id),
  status: text("status").notNull(), // 'active', 'canceled', 'expired', 'past_due'
  billingCycle: text("billing_cycle").notNull(), // 'monthly', 'yearly'
  currentPeriodStart: timestamp("current_period_start").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
  squareSubscriptionId: varchar("square_subscription_id"),
  squareCustomerId: varchar("square_customer_id"),
  // Trial tracking
  trialEndsAt: timestamp("trial_ends_at"), // null if no trial or trial has ended
  isTrialActive: boolean("is_trial_active").notNull().default(false), // whether user is currently in trial period
  trialFeaturesApplied: jsonb("trial_features_applied"), // snapshot of trial features that were applied
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Video upload usage tracking
export const videoUsage = pgTable("video_usage", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  videoCount: integer("video_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// User plan overrides - custom limits per user that override subscription plan defaults
export const userPlanOverrides = pgTable("user_plan_overrides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  videoLimitOverride: integer("video_limit_override"), // null = use plan default, -1 = unlimited
  featuresOverride: jsonb("features_override"), // null = use plan features, array = custom features
  reportingFeaturesOverride: jsonb("reporting_features_override"), // null = use plan default, array = custom reporting features
  notes: text("notes"), // admin notes about why override was applied
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }), // admin who created the override
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Video analysis records (updated to include user reference and metadata)
export const videoAnalyses = pgTable("video_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }), // null for guest/demo uploads
  filename: text("filename").notNull(),
  videoUrl: text("video_url").notNull(),
  fileHash: varchar("file_hash", { length: 64 }), // SHA-256 hash of video file for duplicate detection
  fileSizeBytes: integer("file_size_bytes"), // file size in bytes
  status: text("status").notNull(), // 'processing', 'completed', 'failed'
  progress: integer("progress").notNull().default(0), // 0-100
  duration: real("duration"), // video duration in seconds
  frameCount: integer("frame_count"),
  processingMetrics: jsonb("processing_metrics"), // performance metrics: {totalDuration, framesAnalyzed, framesExtracted, samplingRate, stepTimings: {stepName: durationMs}}
  // Analysis configuration tracking
  configurationId: varchar("configuration_id").references(() => analysisConfigurations.id), // which configuration was used
  parentAnalysisId: varchar("parent_analysis_id"), // if re-analysis, reference to original
  analysisVersion: integer("analysis_version").notNull().default(1), // version number for same video
  // Metadata fields (available to all users)
  latitude: real("latitude"), // GPS latitude
  longitude: real("longitude"), // GPS longitude
  locationName: text("location_name"), // friendly location name
  recordedAt: timestamp("recorded_at"), // when video was actually recorded (vs uploaded)
  cameraSource: text("camera_source"), // camera identifier/name
  weatherConditions: text("weather_conditions"), // weather during recording
  tags: jsonb("tags").default(sql`'[]'::jsonb`), // custom user tags
  notes: text("notes"), // user notes about the video
  // Pre-analysis route context (user-provided before analysis)
  routeStartLocation: text("route_start_location"), // where the route/surveillance started
  routeEndLocation: text("route_end_location"), // where the route/surveillance ended
  routeStartTime: timestamp("route_start_time"), // when the route started
  routeDuration: text("route_duration"), // how long the route took (user's estimate)
  vehicleOccupants: text("vehicle_occupants"), // who was in the vehicle
  finalDestination: text("final_destination"), // final destination of the route
  userThreatConfidence: text("user_threat_confidence"), // user's confidence in threat assessment: 'very_low', 'low', 'moderate', 'high', 'very_high'
  aiAnalysisReport: text("ai_analysis_report"), // AI-generated comprehensive analysis report
  // Community and versioning fields
  isDraft: boolean("is_draft").notNull().default(true), // draft until user finalizes
  isFinalized: boolean("is_finalized").notNull().default(false), // locked after finalization
  finalizedAt: timestamp("finalized_at"), // when analysis was finalized
  sharedToCommunity: boolean("shared_to_community").notNull().default(false), // shared to in-app community
  communityShareTitle: text("community_share_title"), // custom title when shared
  communityShareDescription: text("community_share_description"), // description for community
  // Public portal sharing (separate from in-app community)
  sharedToPublicPortal: boolean("shared_to_public_portal").notNull().default(false), // shared to public community portal
  publicPortalShareTitle: text("public_portal_share_title"), // custom title for public portal
  publicPortalShareDescription: text("public_portal_share_description"), // description for public portal
  publicPortalShareScope: varchar("public_portal_share_scope", { length: 20 }).default("summary"), // 'summary' (default), 'detailed' (with threat data)
  publicPortalPublishStatus: varchar("public_portal_publish_status", { length: 20 }).default("unpublished"), // 'unpublished', 'pending_moderation', 'published', 'rejected'
  publicPortalPublishedAt: timestamp("public_portal_published_at"),
  publicPortalModeratedBy: varchar("public_portal_moderated_by").references(() => users.id, { onDelete: 'set null' }),
  publicPortalModeratedAt: timestamp("public_portal_moderated_at"),
  publicPortalModerationNotes: text("public_portal_moderation_notes"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  errorMessage: text("error_message"), // error details if status is 'failed'
  // Upload and analysis timing tracking
  uploadStartedAt: timestamp("upload_started_at"), // when upload began
  uploadCompletedAt: timestamp("upload_completed_at"), // when upload finished
  analysisStartedAt: timestamp("analysis_started_at"), // when AI analysis began
});

// Detected vehicles
export const detectedVehicles = pgTable("detected_vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  frameNumber: integer("frame_number").notNull(),
  timestamp: real("timestamp").notNull(), // timestamp in video
  thumbnailUrl: text("thumbnail_url"),
  vehicleType: text("vehicle_type"), // 'sedan', 'suv', 'truck', 'van', etc.
  vehicleModel: text("vehicle_model"),
  color: text("color"),
  confidence: real("confidence").notNull(), // 0.0 - 1.0
  boundingBox: jsonb("bounding_box"), // {x, y, width, height}
  // User validation fields for AI training
  userValidationStatus: text("user_validation_status"), // 'confirmed_threat', 'likely_threat', 'uncertain', 'likely_safe', 'confirmed_safe'
  validatedAt: timestamp("validated_at"), // when user validated this detection
  validationNotes: text("validation_notes"), // user notes about validation
});

// License plate detections
export const licensePlates = pgTable("license_plates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => detectedVehicles.id, { onDelete: 'cascade' }),
  plateNumber: text("plate_number").notNull(),
  confidence: real("confidence").notNull(), // 0.0 - 1.0
  state: text("state"),
});

// User-defined status tags for vehicle workflow management
export const statusTags = pgTable("status_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text("name").notNull(), // e.g., "Authorized", "Investigating", "Cleared", "Monitoring"
  color: text("color").notNull(), // hex color for UI display
  description: text("description"), // optional description
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Vehicle labels - combines AI threat assessment with user workflow status
export const vehicleLabels = pgTable("vehicle_labels", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => detectedVehicles.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  statusTagId: varchar("status_tag_id").references(() => statusTags.id, { onDelete: 'set null' }), // user's workflow status
  aiThreatLevel: text("ai_threat_level"), // AI assessment: 'critical', 'high', 'medium', 'low', 'none'
  notes: text("notes"), // optional notes about the classification
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Threat types for counter-intelligence analysis
export const threatTypes = pgTable("threat_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(), // 'surveillance', 'following', 'high_frequency', 'suspicious_pattern'
  displayName: text("display_name").notNull(),
  description: text("description").notNull(),
  severity: text("severity").notNull(), // 'low', 'medium', 'high', 'critical'
  color: text("color").notNull(), // hex color for UI display
  icon: text("icon"), // icon name from lucide-react
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Threat type tuning configurations - allows customization while maintaining severity constraints
export const threatTypeTuningConfigs = pgTable("threat_type_tuning_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threatTypeId: varchar("threat_type_id").notNull().unique().references(() => threatTypes.id, { onDelete: 'cascade' }),
  // Tunable parameters (with constraints based on severity)
  minAppearances: integer("min_appearances").notNull(), // minimum detections to trigger this threat level
  maxAppearances: integer("max_appearances"), // maximum detections for this level (null = unlimited)
  temporalWindowHours: integer("temporal_window_hours").notNull().default(24), // time window for counting appearances
  patternSensitivity: real("pattern_sensitivity").notNull().default(0.5), // 0.0-1.0, how sensitive pattern detection is
  customDescription: text("custom_description"), // optional custom description override
  detectionKeywords: jsonb("detection_keywords").default(sql`'[]'::jsonb`), // array of keywords to look for in AI analysis
  // Advanced tuning
  requireFollowingPattern: boolean("require_following_pattern").notNull().default(false), // must show following behavior
  requireSurveillancePattern: boolean("require_surveillance_pattern").notNull().default(false), // must show surveillance behavior
  minConfidenceScore: real("min_confidence_score").notNull().default(0.5), // minimum AI confidence (0.0-1.0)
  geofenceEnabled: boolean("geofence_enabled").notNull().default(false), // whether to use geofence
  geofenceRadius: real("geofence_radius"), // radius in meters for geofence
  // Metadata
  isActive: boolean("is_active").notNull().default(true),
  notes: text("notes"), // admin notes about tuning rationale
  lastModifiedBy: varchar("last_modified_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Intelligence features for analysis capabilities
export const intelligenceFeatures = pgTable("intelligence_features", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(), // 'license_plate_recognition', 'vehicle_detection', 'pattern_analysis'
  displayName: text("display_name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(), // 'detection', 'analysis', 'reporting', 'automation'
  isActive: boolean("is_active").notNull().default(true),
  requiresSubscription: text("requires_subscription"), // null for free, or plan name
  settings: jsonb("settings").default(sql`'{}'::jsonb`), // feature-specific configuration
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Analysis configurations for fine-tuning threat detection
export const analysisConfigurations = pgTable("analysis_configurations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  config: jsonb("config").notNull(), // JSON config: thresholds, algorithms, parameters
  isDefault: boolean("is_default").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// System audit logs for admin actions
export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'set null' }),
  action: text("action").notNull(), // 'create', 'update', 'delete', 'configure'
  entityType: text("entity_type").notNull(), // 'threat_type', 'feature', 'configuration', 'user'
  entityId: varchar("entity_id"),
  changes: jsonb("changes"), // before/after snapshot
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

// Secure file shares - one-time password protected file sharing
export const secureFileShares = pgTable("secure_file_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  analysisId: varchar("analysis_id").references(() => videoAnalyses.id, { onDelete: 'cascade' }), // if sharing an analysis/report
  fileUrl: text("file_url").notNull(), // encrypted file location in object storage
  fileName: text("file_name").notNull(), // original file name
  fileType: text("file_type").notNull(), // 'report', 'video', 'analysis'
  encryptionKey: text("encryption_key").notNull(), // encrypted with system master key
  oneTimePassword: text("one_time_password").notNull(), // hashed OTP for access
  recipientEmail: text("recipient_email"), // optional - who this was shared with
  accessCount: integer("access_count").notNull().default(0), // how many times accessed
  maxAccess: integer("max_access").notNull().default(1), // max allowed accesses (default 1 = one-time)
  expiresAt: timestamp("expires_at").notNull(), // when the share expires
  lastAccessedAt: timestamp("last_accessed_at"),
  lastAccessedIp: text("last_accessed_ip"),
  isActive: boolean("is_active").notNull().default(true), // can be manually deactivated
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// User preferences - UI and feature preferences
export const userPreferences = pgTable("user_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  // Analysis display preferences
  analysisGroupBy: text("analysis_group_by").notNull().default('none'), // 'none', 'date', 'month', 'year', 'status'
  analysisSortBy: text("analysis_sort_by").notNull().default('date_desc'), // 'date_desc', 'date_asc', 'name_asc', 'name_desc'
  analysisViewMode: text("analysis_view_mode").notNull().default('grid'), // 'grid', 'list'
  // Analysis configuration preferences
  defaultConfigurationId: varchar("default_configuration_id").references(() => analysisConfigurations.id), // preferred analysis configuration
  autoArchiveAfterDays: integer("auto_archive_after_days"), // auto-archive analyses after N days, null = never
  notifyOnCompletion: boolean("notify_on_completion").notNull().default(true), // notify when analysis completes
  // User timezone preference (IANA timezone, e.g., 'America/New_York', 'Europe/London', 'Asia/Tokyo')
  timezone: text("timezone").notNull().default('America/New_York'), // default to Eastern Time
  // Session tracking
  sessionStartedAt: timestamp("session_started_at"), // when user logged in
  sessionLocation: text("session_location"), // city and country from IP (e.g., "New York, United States")
  sessionIp: varchar("session_ip", { length: 45 }), // IPv4 or IPv6 address
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Analysis refinements - tracks user manual assessments for re-analysis
export const analysisRefinements = pgTable("analysis_refinements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceAnalysisId: varchar("source_analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }), // original analysis being refined
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  refinementType: text("refinement_type").notNull(), // 'exclude_vehicle', 'adjust_threat', 'custom_parameters'
  excludedVehicleIds: jsonb("excluded_vehicle_ids").default(sql`'[]'::jsonb`), // array of vehicle IDs to exclude from re-analysis
  customParameters: jsonb("custom_parameters").default(sql`'{}'::jsonb`), // user-defined analysis parameters
  refinementNotes: text("refinement_notes"), // user notes about why refinement was made
  status: text("status").notNull().default('pending'), // 'pending', 'applied', 'cancelled'
  appliedToAnalysisId: varchar("applied_to_analysis_id").references(() => videoAnalyses.id, { onDelete: 'set null' }), // resulting re-analysis
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Community analysis shares - tracks community engagement and analytics
export const communityAnalysisShares = pgTable("community_analysis_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  analysisId: varchar("analysis_id").notNull().unique().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  sharedBy: varchar("shared_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  // Granular sharing options - what parts of the analysis to share
  shareOptions: jsonb("share_options").default(sql`'{
    "shareVehicleDetections": true,
    "shareThreatAssessment": true,
    "shareLicensePlates": true,
    "shareRouteContext": true,
    "shareAIAnalysis": true,
    "shareMetadataTags": true,
    "shareAnalystReviews": false,
    "shareVideoPreview": false
  }'::jsonb`),
  title: text("title"), // optional custom title for community share
  description: text("description"), // optional description for community share
  viewCount: integer("view_count").notNull().default(0),
  referenceCount: integer("reference_count").notNull().default(0), // how many times data was pulled
  upvotes: integer("upvotes").notNull().default(0), // community upvotes
  downvotes: integer("downvotes").notNull().default(0), // community downvotes
  isFeatured: boolean("is_featured").notNull().default(false), // highlighted by admins
  featuredAt: timestamp("featured_at"),
  sharedAt: timestamp("shared_at").notNull().defaultNow(),
  lastViewedAt: timestamp("last_viewed_at"),
});

// Analysis references - track when users pull/reference community data
export const analysisReferences = pgTable("analysis_references", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sourceAnalysisId: varchar("source_analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }), // user's analysis
  referencedAnalysisId: varchar("referenced_analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }), // community analysis they're referencing
  referencedBy: varchar("referenced_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  referenceType: text("reference_type").notNull(), // 'threat_pattern', 'vehicle_profile', 'behavior_analysis', 'full_analysis'
  extractedData: jsonb("extracted_data"), // specific data pulled from referenced analysis
  referenceNotes: text("reference_notes"), // user notes about why they referenced this
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Threat validation history - tracks all user validations for AI training
export const threatValidations = pgTable("threat_validations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => detectedVehicles.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  validationStatus: text("validation_status").notNull(), // 'confirmed_threat', 'likely_threat', 'uncertain', 'likely_safe', 'confirmed_safe'
  confidenceLevel: integer("confidence_level").notNull(), // 1-5 scale
  validationNotes: text("validation_notes"),
  previousStatus: text("previous_status"), // for tracking changes
  aiConfidenceBefore: real("ai_confidence_before"), // AI confidence score before validation
  validatedAt: timestamp("validated_at").notNull().defaultNow(),
});

// Analysis version comparison metadata
export const analysisVersionComparisons = pgTable("analysis_version_comparisons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  olderVersionId: varchar("older_version_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  newerVersionId: varchar("newer_version_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  comparedBy: varchar("compared_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  addedVehicles: integer("added_vehicles").notNull().default(0), // count of new detections
  removedVehicles: integer("removed_vehicles").notNull().default(0), // count of removed detections
  changedThreatLevels: integer("changed_threat_levels").notNull().default(0), // count of threat level changes
  averageConfidenceChange: real("average_confidence_change"), // avg change in AI confidence
  comparisonData: jsonb("comparison_data"), // detailed comparison results
  comparedAt: timestamp("compared_at").notNull().defaultNow(),
});

// Threat Registry - persistent tracking of identified threats
export const threatRegistry = pgTable("threat_registry", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  plateNumber: text("plate_number").notNull().unique(), // unique identifier - license plate
  plateState: text("plate_state"), // state/region of the plate
  vehicleType: text("vehicle_type"), // car, truck, van, suv, etc.
  vehicleColor: text("vehicle_color"),
  vehicleMake: text("vehicle_make"),
  vehicleModel: text("vehicle_model"),
  highestThreatLevel: text("highest_threat_level").notNull(), // 'critical', 'high', 'medium'
  currentThreatLevel: text("current_threat_level").notNull(), // current threat assessment
  firstSeenAt: timestamp("first_seen_at").notNull(), // when first detected
  lastSeenAt: timestamp("last_seen_at").notNull(), // most recent detection
  totalSightings: integer("total_sightings").notNull().default(1), // total across all analyses
  totalAnalyses: integer("total_analyses").notNull().default(1), // how many different analyses
  registryStatus: text("registry_status").notNull().default('active'), // 'active', 'monitoring', 'resolved', 'archived'
  investigationStatus: text("investigation_status").notNull().default('unassigned'), // 'unassigned', 'in_progress', 'escalated', 'closed'
  priority: text("priority").notNull().default('medium'), // 'low', 'medium', 'high', 'critical'
  assignedTo: varchar("assigned_to").references(() => users.id, { onDelete: 'set null' }), // analyst assigned to investigate
  registeredBy: varchar("registered_by").notNull().references(() => users.id, { onDelete: 'cascade' }), // who added to registry
  registrationSource: text("registration_source").notNull().default('manual'), // 'manual', 'analysis_auto', 'correlation'
  notes: text("notes"), // investigation notes
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`), // additional structured data
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Threat Registry Appearances - links registry entries to specific analysis instances
export const threatRegistryAppearances = pgTable("threat_registry_appearances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  registryId: varchar("registry_id").notNull().references(() => threatRegistry.id, { onDelete: 'cascade' }),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  vehicleId: varchar("vehicle_id").references(() => detectedVehicles.id, { onDelete: 'set null' }), // specific vehicle instance
  detectionTimestamp: timestamp("detection_timestamp").notNull(), // when detected in video
  appearanceCount: integer("appearance_count").notNull().default(1), // times in this specific analysis
  threatLevelSnapshot: text("threat_level_snapshot").notNull(), // threat level at time of detection
  confidenceScore: real("confidence_score"), // detection confidence
  videoUrl: text("video_url"), // link to source video
  thumbnailUrl: text("thumbnail_url"), // vehicle thumbnail
  videoFilename: text("video_filename"),
  locationName: text("location_name"), // location metadata from analysis
  latitude: real("latitude"),
  longitude: real("longitude"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Analyst Review Requests - users can request Threat Analyst help with their video analysis
export const analystReviewRequests = pgTable("analyst_review_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  requestedBy: varchar("requested_by").notNull().references(() => users.id, { onDelete: 'cascade' }), // user requesting help
  assignedTo: varchar("assigned_to").references(() => users.id, { onDelete: 'set null' }), // threat analyst assigned
  status: text("status").notNull().default('pending'), // 'pending', 'assigned', 'in_review', 'completed', 'cancelled'
  priority: text("priority").notNull().default('normal'), // 'low', 'normal', 'high', 'urgent'
  requestReason: text("request_reason"), // why user is requesting help
  userQuestions: text("user_questions"), // specific questions from the user
  analystNotes: text("analyst_notes"), // notes from the threat analyst
  analystAssessment: text("analyst_assessment"), // analyst's professional assessment
  recommendations: text("recommendations"), // analyst's recommendations
  reviewStartedAt: timestamp("review_started_at"),
  reviewCompletedAt: timestamp("review_completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// User Analysis Shares - users can share their analyses with other app users
export const analysisAccessLevelEnum = ["view_basic", "view_vehicles", "view_full"] as const;
export type AnalysisAccessLevel = typeof analysisAccessLevelEnum[number];

export const userAnalysisShares = pgTable("user_analysis_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: 'cascade' }), // user who owns the analysis
  sharedWithId: varchar("shared_with_id").notNull().references(() => users.id, { onDelete: 'cascade' }), // user receiving access
  accessLevel: text("access_level").notNull().default('view_basic'), // 'view_basic', 'view_vehicles', 'view_full'
  expiresAt: timestamp("expires_at"), // null = never expires
  revokedAt: timestamp("revoked_at"), // null = still active, set when manually revoked
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Investigations - custom multi-video analysis for tracking specific threats
export const investigationStatusEnum = ["active", "monitoring", "closed", "archived"] as const;
export type InvestigationStatus = typeof investigationStatusEnum[number];

export const investigations = pgTable("investigations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").notNull().default('active'), // 'active', 'monitoring', 'closed', 'archived'
  
  // Target information (what we're investigating)
  targetType: text("target_type"), // 'license_plate', 'vehicle_description', 'threat_registry', 'custom'
  targetLicensePlate: text("target_license_plate"),
  targetVehicleMake: text("target_vehicle_make"),
  targetVehicleModel: text("target_vehicle_model"),
  targetVehicleColor: text("target_vehicle_color"),
  targetDescription: text("target_description"), // free-form description of target
  threatRegistryId: varchar("threat_registry_id").references(() => threatRegistry.id, { onDelete: 'set null' }),
  
  // Filtering criteria for multi-video analysis
  dateRangeStart: timestamp("date_range_start"),
  dateRangeEnd: timestamp("date_range_end"),
  timeOfDayStart: text("time_of_day_start"), // HH:MM format
  timeOfDayEnd: text("time_of_day_end"), // HH:MM format
  locationFilters: jsonb("location_filters").default(sql`'[]'::jsonb`), // array of location names/patterns
  routeFilters: jsonb("route_filters").default(sql`'[]'::jsonb`), // array of route patterns
  
  // Investigation findings and notes
  findings: text("findings"),
  notes: text("notes"),
  priority: text("priority").notNull().default('normal'), // 'low', 'normal', 'high', 'urgent'
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  closedAt: timestamp("closed_at"),
});

// Community investigation shares - tracks community engagement for shared investigations
export const communityInvestigationShares = pgTable("community_investigation_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull().unique().references(() => investigations.id, { onDelete: 'cascade' }),
  sharedBy: varchar("shared_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  // Granular sharing options - what parts of the investigation to share
  shareOptions: jsonb("share_options").default(sql`'{
    "shareInvestigationDetails": true,
    "shareAssociatedAnalyses": true,
    "shareCorrelations": true,
    "shareCustomThreats": true,
    "shareTimeline": true,
    "shareEvidence": false,
    "shareFindings": false,
    "shareNotes": false
  }'::jsonb`),
  title: text("title"), // optional custom title for community share
  description: text("description"), // optional description for community share
  viewCount: integer("view_count").notNull().default(0),
  referenceCount: integer("reference_count").notNull().default(0),
  upvotes: integer("upvotes").notNull().default(0),
  downvotes: integer("downvotes").notNull().default(0),
  isFeatured: boolean("is_featured").notNull().default(false),
  featuredAt: timestamp("featured_at"),
  sharedAt: timestamp("shared_at").notNull().defaultNow(),
  lastViewedAt: timestamp("last_viewed_at"),
});

// Investigation Analyses - many-to-many relationship between investigations and video analyses
export const investigationAnalyses = pgTable("investigation_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull().references(() => investigations.id, { onDelete: 'cascade' }),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  relevanceScore: real("relevance_score"), // 0.0 - 1.0, how relevant this analysis is to the investigation
  matchedCriteria: jsonb("matched_criteria").default(sql`'[]'::jsonb`), // which criteria matched
  notes: text("notes"), // investigation-specific notes about this analysis
  addedAt: timestamp("added_at").notNull().defaultNow(),
});

// Analysis Groups - for multi-video uploads that form a single scenario/route
export const analysisGroupTypeEnum = ["multi_camera", "route_sequence", "time_series", "custom"] as const;
export type AnalysisGroupType = typeof analysisGroupTypeEnum[number];

export const analysisGroups = pgTable("analysis_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text("name").notNull(), // e.g., "Route Home - Jan 15", "Multi-Camera Surveillance"
  description: text("description"),
  groupType: text("group_type").notNull(), // 'multi_camera', 'route_sequence', 'time_series', 'custom'
  
  // Metadata for the entire group
  routeStartLocation: text("route_start_location"),
  routeEndLocation: text("route_end_location"),
  routeStartTime: timestamp("route_start_time"),
  routeEndTime: timestamp("route_end_time"),
  totalDuration: integer("total_duration"), // total duration in seconds across all videos
  
  // Processing status
  status: text("status").notNull().default('pending'), // 'pending', 'processing', 'completed', 'failed'
  processingProgress: integer("processing_progress").notNull().default(0), // 0-100
  errorMessage: text("error_message"),
  
  // Correlation results
  correlationReport: text("correlation_report"), // AI-generated correlation analysis across all videos
  sharedVehicleCount: integer("shared_vehicle_count").notNull().default(0), // vehicles appearing in multiple videos
  uniqueVehicleCount: integer("unique_vehicle_count").notNull().default(0), // total unique vehicles across all videos
  correlationMetadata: jsonb("correlation_metadata").default(sql`'{}'::jsonb`), // detailed correlation data
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Analysis Group Members - links individual analyses to their parent group
export const analysisGroupMembers = pgTable("analysis_group_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  groupId: varchar("group_id").notNull().references(() => analysisGroups.id, { onDelete: 'cascade' }),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  sequenceOrder: integer("sequence_order").notNull(), // order in the group (1, 2, 3, etc.)
  cameraPosition: text("camera_position"), // 'front', 'rear', 'left', 'right', 'overhead', etc.
  timeOffset: integer("time_offset"), // time offset in seconds from group start
  notes: text("notes"),
  addedAt: timestamp("added_at").notNull().defaultNow(),
});

// Cross-Analysis Correlations - tracks vehicle matches across different analyses
export const crossAnalysisCorrelations = pgTable("cross_analysis_correlations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").references(() => investigations.id, { onDelete: 'cascade' }), // optional: link to investigation
  groupId: varchar("group_id").references(() => analysisGroups.id, { onDelete: 'cascade' }), // optional: link to analysis group
  
  // Vehicle match information
  licensePlate: text("license_plate"), // the matched license plate (if available)
  vehicleDescription: text("vehicle_description"), // vehicle characteristics
  confidenceScore: real("confidence_score").notNull(), // 0.0 - 1.0, confidence in the match
  
  // Correlation details
  matchType: text("match_type").notNull(), // 'exact_plate', 'similar_vehicle', 'pattern_match', 'temporal_correlation'
  analysisIds: jsonb("analysis_ids").notNull(), // array of analysis IDs where this vehicle appears
  vehicleIds: jsonb("vehicle_ids").notNull(), // array of detected vehicle IDs
  appearances: integer("appearances").notNull(), // how many times vehicle appears across analyses
  
  // Temporal correlation
  firstSeenAt: timestamp("first_seen_at"),
  lastSeenAt: timestamp("last_seen_at"),
  timeSpan: integer("time_span"), // seconds between first and last sighting
  
  // Spatial correlation
  locations: jsonb("locations").default(sql`'[]'::jsonb`), // array of location strings
  estimatedRoute: text("estimated_route"), // AI-generated route description
  
  // Threat correlation
  threatEscalation: boolean("threat_escalation").notNull().default(false), // did threat level increase?
  maxThreatLevel: text("max_threat_level"), // highest threat level across all sightings
  threatPattern: text("threat_pattern"), // 'increasing', 'stable', 'decreasing', 'sporadic'
  
  // Notes and metadata
  correlationNotes: text("correlation_notes"), // AI or user notes about this correlation
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Investigation Evidence - documents, notes, images, links supporting an investigation
export const evidenceTypeEnum = ["video_analysis", "document", "note", "image", "link", "community_analysis"] as const;
export type EvidenceType = typeof evidenceTypeEnum[number];

export const investigationEvidence = pgTable("investigation_evidence", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull().references(() => investigations.id, { onDelete: 'cascade' }),
  type: text("type").notNull(), // 'video_analysis', 'document', 'note', 'image', 'link', 'community_analysis'
  
  // References to different evidence types
  analysisId: varchar("analysis_id").references(() => videoAnalyses.id, { onDelete: 'set null' }), // for video_analysis type
  communityAnalysisId: varchar("community_analysis_id").references(() => communityAnalysisShares.id, { onDelete: 'set null' }), // for community_analysis type
  
  // For documents/images
  fileUrl: text("file_url"), // object storage URL
  fileName: text("file_name"),
  fileSize: integer("file_size"), // in bytes
  mimeType: text("mime_type"),
  
  // For notes
  content: text("content"), // note content or link URL or description
  
  // Metadata
  title: text("title").notNull(),
  description: text("description"),
  tags: jsonb("tags").default(sql`'[]'::jsonb`),
  
  addedBy: varchar("added_by").notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Investigation Templates - pre-defined investigation methodologies
export const investigationTemplates = pgTable("investigation_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(), // 'surveillance_detection', 'pattern_analysis', 'network_mapping', 'threat_assessment', 'custom'
  
  // Template configuration
  defaultPhases: jsonb("default_phases").notNull(), // array of phase definitions with tasks
  defaultTactics: jsonb("default_tactics").notNull(), // array of counter-intelligence tactics to apply
  requiredEvidence: jsonb("required_evidence").default(sql`'[]'::jsonb`), // types of evidence typically needed
  
  // Metadata
  icon: text("icon"), // icon identifier for UI
  isPublic: boolean("is_public").notNull().default(true), // available to all users
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Investigation Phases - workflow tracking for investigations
export const phaseStatusEnum = ["pending", "in_progress", "completed", "skipped"] as const;
export type PhaseStatus = typeof phaseStatusEnum[number];

export const investigationPhases = pgTable("investigation_phases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull().references(() => investigations.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  description: text("description"),
  order: integer("order").notNull(), // phase sequence number
  status: text("status").notNull().default('pending'), // 'pending', 'in_progress', 'completed', 'skipped'
  
  // Phase tasks/checklist
  tasks: jsonb("tasks").default(sql`'[]'::jsonb`), // array of {id, description, completed, notes}
  
  // Phase results
  findings: text("findings"),
  notes: text("notes"),
  
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Investigation Tactics - specific counter-intelligence tactics applied
export const investigationTactics = pgTable("investigation_tactics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  investigationId: varchar("investigation_id").notNull().references(() => investigations.id, { onDelete: 'cascade' }),
  name: text("name").notNull(),
  category: text("category").notNull(), // 'surveillance_detection', 'pattern_analysis', 'network_mapping', 'behavioral_analysis', 'custom'
  description: text("description"),
  
  // Tactic application details
  methodology: text("methodology"), // how the tactic was/will be applied
  findings: text("findings"), // results from applying the tactic
  effectiveness: text("effectiveness"), // 'very_effective', 'effective', 'somewhat_effective', 'not_effective'
  
  appliedAt: timestamp("applied_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Community Memberships - user opt-in for community participation
export const communityRoleEnum = ["observer", "contributor", "validator"] as const;
export type CommunityRole = typeof communityRoleEnum[number];

export const membershipStatusEnum = ["pending", "approved", "denied"] as const;
export type MembershipStatus = typeof membershipStatusEnum[number];

export const communityMemberships = pgTable("community_memberships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  role: text("role").notNull().default('observer'), // 'observer', 'contributor', 'validator'
  
  // Join request status
  status: text("status").notNull().default('pending'), // 'pending', 'approved', 'denied'
  requestedAt: timestamp("requested_at").notNull().defaultNow(), // when user requested to join
  reviewedAt: timestamp("reviewed_at"), // when admin reviewed the request
  reviewedBy: varchar("reviewed_by").references(() => users.id, { onDelete: 'set null' }), // admin who reviewed
  reviewNotes: text("review_notes"), // admin notes on approval/denial
  
  // Opt-in status
  isActive: boolean("is_active").notNull().default(true),
  joinedAt: timestamp("joined_at"), // set when approved, null for pending/denied
  leftAt: timestamp("left_at"), // null if active, set when user opts out
  
  // Contribution stats (denormalized for performance)
  analysesShared: integer("analyses_shared").notNull().default(0),
  threatsValidated: integer("threats_validated").notNull().default(0),
  investigationsShared: integer("investigations_shared").notNull().default(0),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Community Preferences - granular privacy controls for data sharing
export const communityPreferences = pgTable("community_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  
  // Sharing preferences
  shareAnalysesAutomatically: boolean("share_analyses_automatically").notNull().default(false), // auto-share finalized analyses
  shareThreats: boolean("share_threats").notNull().default(true), // contribute to threat registry
  shareValidations: boolean("share_validations").notNull().default(true), // share threat validations
  shareInvestigations: boolean("share_investigations").notNull().default(false), // share investigations
  
  // Privacy controls
  anonymizeContributions: boolean("anonymize_contributions").notNull().default(false), // hide user identity on public contributions
  allowReferences: boolean("allow_references").notNull().default(true), // allow others to reference your analyses
  requireAttribution: boolean("require_attribution").notNull().default(true), // require attribution when referenced
  
  // Notification preferences
  notifyOnReference: boolean("notify_on_reference").notNull().default(true), // notify when someone references your analysis
  notifyOnValidation: boolean("notify_on_validation").notNull().default(false), // notify on threat validation activities
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Consent Audits - GDPR-style tracking of consent changes
export const consentAudits = pgTable("consent_audits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  action: text("action").notNull(), // 'joined_community', 'left_community', 'updated_preferences', 'revoked_consent', 'granted_consent'
  
  // What changed
  previousState: jsonb("previous_state"), // previous preference values
  newState: jsonb("new_state"), // new preference values
  
  // Metadata
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Community Metrics - aggregate statistics for community dashboard
export const communityMetrics = pgTable("community_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  
  // Member stats
  totalMembers: integer("total_members").notNull().default(0),
  activeMembers: integer("active_members").notNull().default(0), // members active in last 30 days
  observers: integer("observers").notNull().default(0),
  contributors: integer("contributors").notNull().default(0),
  validators: integer("validators").notNull().default(0),
  
  // Contribution stats
  totalAnalysesShared: integer("total_analyses_shared").notNull().default(0),
  totalThreatsValidated: integer("total_threats_validated").notNull().default(0),
  totalInvestigationsShared: integer("total_investigations_shared").notNull().default(0),
  
  // Engagement stats
  analysesViewedToday: integer("analyses_viewed_today").notNull().default(0),
  analysesViewedThisWeek: integer("analyses_viewed_this_week").notNull().default(0),
  analysesViewedThisMonth: integer("analyses_viewed_this_month").notNull().default(0),
  
  // Metadata
  periodStart: timestamp("period_start").notNull(),
  periodEnd: timestamp("period_end").notNull(),
  calculatedAt: timestamp("calculated_at").notNull().defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  subscriptions: many(userSubscriptions),
  videoUsages: many(videoUsage),
  planOverride: one(userPlanOverrides, {
    fields: [users.id],
    references: [userPlanOverrides.userId],
  }),
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId],
  }),
  videoAnalyses: many(videoAnalyses),
  auditLogs: many(auditLogs),
  fileShares: many(secureFileShares),
}));

export const subscriptionPlansRelations = relations(subscriptionPlans, ({ many }) => ({
  subscriptions: many(userSubscriptions),
}));

export const userSubscriptionsRelations = relations(userSubscriptions, ({ one }) => ({
  user: one(users, {
    fields: [userSubscriptions.userId],
    references: [users.id],
  }),
  plan: one(subscriptionPlans, {
    fields: [userSubscriptions.planId],
    references: [subscriptionPlans.id],
  }),
}));

export const videoUsageRelations = relations(videoUsage, ({ one }) => ({
  user: one(users, {
    fields: [videoUsage.userId],
    references: [users.id],
  }),
}));

export const userPlanOverridesRelations = relations(userPlanOverrides, ({ one }) => ({
  user: one(users, {
    fields: [userPlanOverrides.userId],
    references: [users.id],
  }),
  creator: one(users, {
    fields: [userPlanOverrides.createdBy],
    references: [users.id],
  }),
}));

export const videoAnalysesRelations = relations(videoAnalyses, ({ one, many }) => ({
  user: one(users, {
    fields: [videoAnalyses.userId],
    references: [users.id],
  }),
  vehicles: many(detectedVehicles),
}));

export const detectedVehiclesRelations = relations(detectedVehicles, ({ one, many }) => ({
  analysis: one(videoAnalyses, {
    fields: [detectedVehicles.analysisId],
    references: [videoAnalyses.id],
  }),
  plates: many(licensePlates),
  labels: many(vehicleLabels),
}));

export const licensePlatesRelations = relations(licensePlates, ({ one }) => ({
  vehicle: one(detectedVehicles, {
    fields: [licensePlates.vehicleId],
    references: [detectedVehicles.id],
  }),
}));

export const statusTagsRelations = relations(statusTags, ({ one, many }) => ({
  user: one(users, {
    fields: [statusTags.userId],
    references: [users.id],
  }),
  vehicleLabels: many(vehicleLabels),
}));

export const vehicleLabelsRelations = relations(vehicleLabels, ({ one }) => ({
  vehicle: one(detectedVehicles, {
    fields: [vehicleLabels.vehicleId],
    references: [detectedVehicles.id],
  }),
  user: one(users, {
    fields: [vehicleLabels.userId],
    references: [users.id],
  }),
  statusTag: one(statusTags, {
    fields: [vehicleLabels.statusTagId],
    references: [statusTags.id],
  }),
}));

export const threatRegistryRelations = relations(threatRegistry, ({ one, many }) => ({
  registeredByUser: one(users, {
    fields: [threatRegistry.registeredBy],
    references: [users.id],
  }),
  assignedToUser: one(users, {
    fields: [threatRegistry.assignedTo],
    references: [users.id],
  }),
  appearances: many(threatRegistryAppearances),
}));

export const threatRegistryAppearancesRelations = relations(threatRegistryAppearances, ({ one }) => ({
  registry: one(threatRegistry, {
    fields: [threatRegistryAppearances.registryId],
    references: [threatRegistry.id],
  }),
  analysis: one(videoAnalyses, {
    fields: [threatRegistryAppearances.analysisId],
    references: [videoAnalyses.id],
  }),
  vehicle: one(detectedVehicles, {
    fields: [threatRegistryAppearances.vehicleId],
    references: [detectedVehicles.id],
  }),
}));

export const analystReviewRequestsRelations = relations(analystReviewRequests, ({ one }) => ({
  analysis: one(videoAnalyses, {
    fields: [analystReviewRequests.analysisId],
    references: [videoAnalyses.id],
  }),
  requester: one(users, {
    fields: [analystReviewRequests.requestedBy],
    references: [users.id],
  }),
  analyst: one(users, {
    fields: [analystReviewRequests.assignedTo],
    references: [users.id],
  }),
}));

export const userAnalysisSharesRelations = relations(userAnalysisShares, ({ one }) => ({
  analysis: one(videoAnalyses, {
    fields: [userAnalysisShares.analysisId],
    references: [videoAnalyses.id],
  }),
  owner: one(users, {
    fields: [userAnalysisShares.ownerId],
    references: [users.id],
  }),
  sharedWith: one(users, {
    fields: [userAnalysisShares.sharedWithId],
    references: [users.id],
  }),
}));

export const investigationsRelations = relations(investigations, ({ one, many }) => ({
  user: one(users, {
    fields: [investigations.userId],
    references: [users.id],
  }),
  threatRegistry: one(threatRegistry, {
    fields: [investigations.threatRegistryId],
    references: [threatRegistry.id],
  }),
  analyses: many(investigationAnalyses),
}));

export const investigationAnalysesRelations = relations(investigationAnalyses, ({ one }) => ({
  investigation: one(investigations, {
    fields: [investigationAnalyses.investigationId],
    references: [investigations.id],
  }),
  analysis: one(videoAnalyses, {
    fields: [investigationAnalyses.analysisId],
    references: [videoAnalyses.id],
  }),
}));

export const analysisGroupsRelations = relations(analysisGroups, ({ one, many }) => ({
  user: one(users, {
    fields: [analysisGroups.userId],
    references: [users.id],
  }),
  members: many(analysisGroupMembers),
  correlations: many(crossAnalysisCorrelations),
}));

export const analysisGroupMembersRelations = relations(analysisGroupMembers, ({ one }) => ({
  group: one(analysisGroups, {
    fields: [analysisGroupMembers.groupId],
    references: [analysisGroups.id],
  }),
  analysis: one(videoAnalyses, {
    fields: [analysisGroupMembers.analysisId],
    references: [videoAnalyses.id],
  }),
}));

export const crossAnalysisCorrelationsRelations = relations(crossAnalysisCorrelations, ({ one }) => ({
  investigation: one(investigations, {
    fields: [crossAnalysisCorrelations.investigationId],
    references: [investigations.id],
  }),
  group: one(analysisGroups, {
    fields: [crossAnalysisCorrelations.groupId],
    references: [analysisGroups.id],
  }),
}));

// Zod schemas for inserts
export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
  isAdmin: true,
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans).omit({
  id: true,
  createdAt: true,
}).extend({
  trialDays: z.number().int().min(1).max(90).nullable().optional(),
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVideoUsageSchema = createInsertSchema(videoUsage).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserPlanOverrideSchema = createInsertSchema(userPlanOverrides).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVideoAnalysisSchema = createInsertSchema(videoAnalyses).omit({
  id: true,
  uploadedAt: true,
  completedAt: true,
});

export const insertDetectedVehicleSchema = createInsertSchema(detectedVehicles).omit({
  id: true,
});

export const insertLicensePlateSchema = createInsertSchema(licensePlates).omit({
  id: true,
});

export const insertStatusTagSchema = createInsertSchema(statusTags).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVehicleLabelSchema = createInsertSchema(vehicleLabels).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertThreatTypeSchema = createInsertSchema(threatTypes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertThreatTypeTuningConfigSchema = createInsertSchema(threatTypeTuningConfigs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  minAppearances: z.number().int().min(1).max(100),
  maxAppearances: z.number().int().min(1).max(100).nullable().optional(),
  temporalWindowHours: z.number().int().min(1).max(720).default(24), // 1 hour to 30 days
  patternSensitivity: z.number().min(0).max(1).default(0.5),
  minConfidenceScore: z.number().min(0).max(1).default(0.5),
  geofenceRadius: z.number().min(0).max(100000).nullable().optional(), // up to 100km
});

export const updateThreatTypeTuningConfigSchema = insertThreatTypeTuningConfigSchema.partial().omit({
  threatTypeId: true,
});

export const insertIntelligenceFeatureSchema = createInsertSchema(intelligenceFeatures).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAnalysisConfigurationSchema = createInsertSchema(analysisConfigurations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
});

export const insertSecureFileShareSchema = createInsertSchema(secureFileShares).omit({
  id: true,
  createdAt: true,
  lastAccessedAt: true,
  lastAccessedIp: true,
  accessCount: true,
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAnalysisRefinementSchema = createInsertSchema(analysisRefinements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCommunityAnalysisShareSchema = createInsertSchema(communityAnalysisShares).omit({
  id: true,
  sharedAt: true,
  lastViewedAt: true,
  viewCount: true,
  referenceCount: true,
  upvotes: true,
  downvotes: true,
  featuredAt: true,
});

export const insertAnalysisReferenceSchema = createInsertSchema(analysisReferences).omit({
  id: true,
  createdAt: true,
});

export const insertThreatValidationSchema = createInsertSchema(threatValidations).omit({
  id: true,
  validatedAt: true,
});

export const insertAnalysisVersionComparisonSchema = createInsertSchema(analysisVersionComparisons).omit({
  id: true,
  comparedAt: true,
});

export const updateVideoMetadataSchema = createInsertSchema(videoAnalyses).pick({
  latitude: true,
  longitude: true,
  locationName: true,
  recordedAt: true,
  cameraSource: true,
  weatherConditions: true,
  tags: true,
  notes: true,
});

export const insertThreatRegistrySchema = createInsertSchema(threatRegistry).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateThreatRegistrySchema = createInsertSchema(threatRegistry).pick({
  registryStatus: true,
  investigationStatus: true,
  priority: true,
  assignedTo: true,
  notes: true,
  currentThreatLevel: true,
}).partial();

export const insertThreatRegistryAppearanceSchema = createInsertSchema(threatRegistryAppearances).omit({
  id: true,
  createdAt: true,
});

export const insertAnalystReviewRequestSchema = createInsertSchema(analystReviewRequests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  reviewStartedAt: true,
  reviewCompletedAt: true,
});

export const updateAnalystReviewRequestSchema = createInsertSchema(analystReviewRequests).pick({
  assignedTo: true,
  status: true,
  priority: true,
  analystNotes: true,
  analystAssessment: true,
  recommendations: true,
}).partial();

export const insertUserAnalysisShareSchema = createInsertSchema(userAnalysisShares).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateUserAnalysisShareSchema = createInsertSchema(userAnalysisShares).pick({
  accessLevel: true,
  expiresAt: true,
  revokedAt: true,
}).partial();

export const insertInvestigationSchema = createInsertSchema(investigations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  closedAt: true,
});

export const updateInvestigationSchema = createInsertSchema(investigations).pick({
  name: true,
  description: true,
  status: true,
  findings: true,
  notes: true,
  priority: true,
}).partial();

export const insertInvestigationAnalysisSchema = createInsertSchema(investigationAnalyses).omit({
  id: true,
  addedAt: true,
});

export const insertAnalysisGroupSchema = createInsertSchema(analysisGroups).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const updateAnalysisGroupSchema = createInsertSchema(analysisGroups).pick({
  name: true,
  description: true,
  status: true,
  processingProgress: true,
  errorMessage: true,
  correlationReport: true,
  sharedVehicleCount: true,
  uniqueVehicleCount: true,
  correlationMetadata: true,
}).partial();

export const insertAnalysisGroupMemberSchema = createInsertSchema(analysisGroupMembers).omit({
  id: true,
  addedAt: true,
});

export const insertCrossAnalysisCorrelationSchema = createInsertSchema(crossAnalysisCorrelations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateCrossAnalysisCorrelationSchema = createInsertSchema(crossAnalysisCorrelations).pick({
  confidenceScore: true,
  correlationNotes: true,
  metadata: true,
}).partial();

export const insertInvestigationEvidenceSchema = createInsertSchema(investigationEvidence).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateInvestigationEvidenceSchema = createInsertSchema(investigationEvidence).pick({
  title: true,
  description: true,
  content: true,
  tags: true,
}).partial();

export const insertInvestigationTemplateSchema = createInsertSchema(investigationTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInvestigationPhaseSchema = createInsertSchema(investigationPhases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  startedAt: true,
  completedAt: true,
});

export const updateInvestigationPhaseSchema = createInsertSchema(investigationPhases).pick({
  status: true,
  tasks: true,
  findings: true,
  notes: true,
}).partial();

export const insertInvestigationTacticSchema = createInsertSchema(investigationTactics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  appliedAt: true,
});

export const insertCommunityMembershipSchema = createInsertSchema(communityMemberships).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  joinedAt: true,
  leftAt: true,
  analysesShared: true,
  threatsValidated: true,
  investigationsShared: true,
});

export const updateCommunityMembershipSchema = createInsertSchema(communityMemberships).pick({
  role: true,
  isActive: true,
}).partial();

export const insertCommunityPreferencesSchema = createInsertSchema(communityPreferences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateCommunityPreferencesSchema = createInsertSchema(communityPreferences).pick({
  shareAnalysesAutomatically: true,
  shareThreats: true,
  shareValidations: true,
  shareInvestigations: true,
  anonymizeContributions: true,
  allowReferences: true,
  requireAttribution: true,
  notifyOnReference: true,
  notifyOnValidation: true,
}).partial();

export const insertConsentAuditSchema = createInsertSchema(consentAudits).omit({
  id: true,
  createdAt: true,
});

export const insertCommunityMetricsSchema = createInsertSchema(communityMetrics).omit({
  id: true,
  calculatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type UpsertUser = z.infer<typeof upsertUserSchema>;

export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;

export type VideoUsage = typeof videoUsage.$inferSelect;
export type InsertVideoUsage = z.infer<typeof insertVideoUsageSchema>;

export type UserPlanOverride = typeof userPlanOverrides.$inferSelect;
export type InsertUserPlanOverride = z.infer<typeof insertUserPlanOverrideSchema>;

export type VideoAnalysis = typeof videoAnalyses.$inferSelect;
export type InsertVideoAnalysis = z.infer<typeof insertVideoAnalysisSchema>;

export type DetectedVehicle = typeof detectedVehicles.$inferSelect;
export type InsertDetectedVehicle = z.infer<typeof insertDetectedVehicleSchema>;

export type LicensePlate = typeof licensePlates.$inferSelect;
export type InsertLicensePlate = z.infer<typeof insertLicensePlateSchema>;

export type StatusTag = typeof statusTags.$inferSelect;
export type InsertStatusTag = z.infer<typeof insertStatusTagSchema>;

export type VehicleLabel = typeof vehicleLabels.$inferSelect;
export type InsertVehicleLabel = z.infer<typeof insertVehicleLabelSchema>;

export type ThreatType = typeof threatTypes.$inferSelect;
export type InsertThreatType = z.infer<typeof insertThreatTypeSchema>;

export type ThreatTypeTuningConfig = typeof threatTypeTuningConfigs.$inferSelect;
export type InsertThreatTypeTuningConfig = z.infer<typeof insertThreatTypeTuningConfigSchema>;
export type UpdateThreatTypeTuningConfig = z.infer<typeof updateThreatTypeTuningConfigSchema>;

export type IntelligenceFeature = typeof intelligenceFeatures.$inferSelect;
export type InsertIntelligenceFeature = z.infer<typeof insertIntelligenceFeatureSchema>;

export type AnalysisConfiguration = typeof analysisConfigurations.$inferSelect;
export type InsertAnalysisConfiguration = z.infer<typeof insertAnalysisConfigurationSchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type SecureFileShare = typeof secureFileShares.$inferSelect;
export type InsertSecureFileShare = z.infer<typeof insertSecureFileShareSchema>;

export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;

export type AnalysisRefinement = typeof analysisRefinements.$inferSelect;
export type InsertAnalysisRefinement = z.infer<typeof insertAnalysisRefinementSchema>;

export type CommunityAnalysisShare = typeof communityAnalysisShares.$inferSelect;
export type InsertCommunityAnalysisShare = z.infer<typeof insertCommunityAnalysisShareSchema>;

export type AnalysisReference = typeof analysisReferences.$inferSelect;
export type InsertAnalysisReference = z.infer<typeof insertAnalysisReferenceSchema>;

export type ThreatValidation = typeof threatValidations.$inferSelect;
export type InsertThreatValidation = z.infer<typeof insertThreatValidationSchema>;

export type AnalysisVersionComparison = typeof analysisVersionComparisons.$inferSelect;
export type InsertAnalysisVersionComparison = z.infer<typeof insertAnalysisVersionComparisonSchema>;

export type VideoMetadata = z.infer<typeof updateVideoMetadataSchema>;

export type ThreatRegistry = typeof threatRegistry.$inferSelect;
export type InsertThreatRegistry = z.infer<typeof insertThreatRegistrySchema>;
export type UpdateThreatRegistry = z.infer<typeof updateThreatRegistrySchema>;

export type ThreatRegistryAppearance = typeof threatRegistryAppearances.$inferSelect;
export type InsertThreatRegistryAppearance = z.infer<typeof insertThreatRegistryAppearanceSchema>;

export type AnalystReviewRequest = typeof analystReviewRequests.$inferSelect;
export type InsertAnalystReviewRequest = z.infer<typeof insertAnalystReviewRequestSchema>;
export type UpdateAnalystReviewRequest = z.infer<typeof updateAnalystReviewRequestSchema>;

export type UserAnalysisShare = typeof userAnalysisShares.$inferSelect;
export type InsertUserAnalysisShare = z.infer<typeof insertUserAnalysisShareSchema>;
export type UpdateUserAnalysisShare = z.infer<typeof updateUserAnalysisShareSchema>;

export type Investigation = typeof investigations.$inferSelect;
export type InsertInvestigation = z.infer<typeof insertInvestigationSchema>;
export type UpdateInvestigation = z.infer<typeof updateInvestigationSchema>;

export type InvestigationAnalysis = typeof investigationAnalyses.$inferSelect;
export type InsertInvestigationAnalysis = z.infer<typeof insertInvestigationAnalysisSchema>;

export type AnalysisGroup = typeof analysisGroups.$inferSelect;
export type InsertAnalysisGroup = z.infer<typeof insertAnalysisGroupSchema>;
export type UpdateAnalysisGroup = z.infer<typeof updateAnalysisGroupSchema>;

export type AnalysisGroupMember = typeof analysisGroupMembers.$inferSelect;
export type InsertAnalysisGroupMember = z.infer<typeof insertAnalysisGroupMemberSchema>;

export type CrossAnalysisCorrelation = typeof crossAnalysisCorrelations.$inferSelect;
export type InsertCrossAnalysisCorrelation = z.infer<typeof insertCrossAnalysisCorrelationSchema>;
export type UpdateCrossAnalysisCorrelation = z.infer<typeof updateCrossAnalysisCorrelationSchema>;

export type InvestigationEvidence = typeof investigationEvidence.$inferSelect;
export type InsertInvestigationEvidence = z.infer<typeof insertInvestigationEvidenceSchema>;
export type UpdateInvestigationEvidence = z.infer<typeof updateInvestigationEvidenceSchema>;

export type InvestigationTemplate = typeof investigationTemplates.$inferSelect;
export type InsertInvestigationTemplate = z.infer<typeof insertInvestigationTemplateSchema>;

export type InvestigationPhase = typeof investigationPhases.$inferSelect;
export type InsertInvestigationPhase = z.infer<typeof insertInvestigationPhaseSchema>;
export type UpdateInvestigationPhase = z.infer<typeof updateInvestigationPhaseSchema>;

export type InvestigationTactic = typeof investigationTactics.$inferSelect;
export type InsertInvestigationTactic = z.infer<typeof insertInvestigationTacticSchema>;

export type CommunityMembership = typeof communityMemberships.$inferSelect;
export type InsertCommunityMembership = z.infer<typeof insertCommunityMembershipSchema>;
export type UpdateCommunityMembership = z.infer<typeof updateCommunityMembershipSchema>;

export type CommunityPreferences = typeof communityPreferences.$inferSelect;
export type InsertCommunityPreferences = z.infer<typeof insertCommunityPreferencesSchema>;
export type UpdateCommunityPreferences = z.infer<typeof updateCommunityPreferencesSchema>;

export type ConsentAudit = typeof consentAudits.$inferSelect;
export type InsertConsentAudit = z.infer<typeof insertConsentAuditSchema>;

export type CommunityMetrics = typeof communityMetrics.$inferSelect;
export type InsertCommunityMetrics = z.infer<typeof insertCommunityMetricsSchema>;

export type PublicCommunityAccount = typeof publicCommunityAccounts.$inferSelect;
export type InsertPublicCommunityAccount = z.infer<typeof insertPublicCommunityAccountSchema>;
export type UpdatePublicCommunityAccount = z.infer<typeof updatePublicCommunityAccountSchema>;

// ============================================================================
// COMMUNITY PORTAL SCHEMA
// ============================================================================

// Community post categories (for organizing discussions)
export const communityCategories = pgTable("community_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description").notNull(),
  icon: varchar("icon", { length: 50 }), // lucide icon name
  color: varchar("color", { length: 20 }), // hex color or tailwind class
  sortOrder: integer("sort_order").notNull().default(0),
  isPublic: boolean("is_public").notNull().default(true), // true = visible to public, false = members only
  postCount: integer("post_count").notNull().default(0), // denormalized count for performance
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCommunityCategorySchema = createInsertSchema(communityCategories).omit({
  id: true,
  postCount: true,
  createdAt: true,
  updatedAt: true,
});
export const updateCommunityCategorySchema = insertCommunityCategorySchema.partial();

// Community posts (main discussion threads)
export const communityPosts = pgTable("community_posts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull().references(() => communityCategories.id, { onDelete: 'cascade' }),
  authorId: varchar("author_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(), // rich text content
  slug: varchar("slug", { length: 550 }).notNull().unique(), // URL-friendly slug
  visibility: varchar("visibility", { length: 20 }).notNull().default("public"), // 'public', 'members_only', 'private'
  postType: varchar("post_type", { length: 50 }).notNull().default("discussion"), // 'discussion', 'threat_alert', 'guide', 'question', 'announcement'
  isPinned: boolean("is_pinned").notNull().default(false), // pinned to top of category
  isFeatured: boolean("is_featured").notNull().default(false), // featured on portal homepage
  isLocked: boolean("is_locked").notNull().default(false), // no new comments allowed
  status: varchar("status", { length: 20 }).notNull().default("published"), // 'draft', 'published', 'pending_moderation', 'flagged', 'removed'
  // Engagement metrics
  viewCount: integer("view_count").notNull().default(0),
  upvoteCount: integer("upvote_count").notNull().default(0),
  downvoteCount: integer("downvote_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  // Threat alert specific fields
  threatLevel: varchar("threat_level", { length: 20 }), // 'critical', 'high', 'medium', 'low' - for threat_alert type
  threatLocation: text("threat_location"), // location description for threat alerts
  threatTimestamp: timestamp("threat_timestamp"), // when threat was observed
  // Metadata
  metadata: jsonb("metadata"), // flexible metadata for different post types
  lastActivityAt: timestamp("last_activity_at").notNull().defaultNow(), // for sorting by activity
  publishedAt: timestamp("published_at"), // when post was published (null if draft)
  // Moderation
  flagCount: integer("flag_count").notNull().default(0),
  moderatedBy: varchar("moderated_by").references(() => users.id, { onDelete: 'set null' }),
  moderatedAt: timestamp("moderated_at"),
  moderationNotes: text("moderation_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts).omit({
  id: true,
  slug: true,
  viewCount: true,
  upvoteCount: true,
  downvoteCount: true,
  commentCount: true,
  flagCount: true,
  lastActivityAt: true,
  createdAt: true,
  updatedAt: true,
});
export const updateCommunityPostSchema = insertCommunityPostSchema.partial();

// Community comments (replies to posts and nested comments)
export const communityComments = pgTable("community_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  postId: varchar("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  parentCommentId: varchar("parent_comment_id"), // for nested replies, references another comment
  authorId: varchar("author_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text("content").notNull(),
  // Engagement metrics
  upvoteCount: integer("upvote_count").notNull().default(0),
  downvoteCount: integer("downvote_count").notNull().default(0),
  replyCount: integer("reply_count").notNull().default(0), // count of direct replies
  // Status
  status: varchar("status", { length: 20 }).notNull().default("published"), // 'published', 'pending_moderation', 'flagged', 'removed'
  isAuthorPost: boolean("is_author_post").notNull().default(false), // highlight if comment author is post author
  isModerator: boolean("is_moderator").notNull().default(false), // highlight if commenter is moderator
  // Moderation
  flagCount: integer("flag_count").notNull().default(0),
  moderatedBy: varchar("moderated_by").references(() => users.id, { onDelete: 'set null' }),
  moderatedAt: timestamp("moderated_at"),
  moderationNotes: text("moderation_notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCommunityCommentSchema = createInsertSchema(communityComments).omit({
  id: true,
  upvoteCount: true,
  downvoteCount: true,
  replyCount: true,
  flagCount: true,
  createdAt: true,
  updatedAt: true,
});
export const updateCommunityCommentSchema = insertCommunityCommentSchema.partial();

// Community reactions (upvotes/downvotes on posts and comments)
export const communityReactions = pgTable("community_reactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  postId: varchar("post_id").references(() => communityPosts.id, { onDelete: 'cascade' }), // null if reacting to comment
  commentId: varchar("comment_id").references(() => communityComments.id, { onDelete: 'cascade' }), // null if reacting to post
  reactionType: varchar("reaction_type", { length: 20 }).notNull(), // 'upvote', 'downvote'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCommunityReactionSchema = createInsertSchema(communityReactions).omit({
  id: true,
  createdAt: true,
});

// Community tags (for categorizing posts beyond categories)
export const communityTags = pgTable("community_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 50 }).notNull().unique(),
  slug: varchar("slug", { length: 50 }).notNull().unique(),
  description: text("description"),
  color: varchar("color", { length: 20 }), // for visual distinction
  usageCount: integer("usage_count").notNull().default(0), // how many posts use this tag
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCommunityTagSchema = createInsertSchema(communityTags).omit({
  id: true,
  usageCount: true,
  createdAt: true,
});

// Post-Tag relationship (many-to-many)
export const postTags = pgTable("post_tags", {
  postId: varchar("post_id").notNull().references(() => communityPosts.id, { onDelete: 'cascade' }),
  tagId: varchar("tag_id").notNull().references(() => communityTags.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPostTagSchema = createInsertSchema(postTags).omit({
  createdAt: true,
});

// Community flags (content moderation)
export const communityFlags = pgTable("community_flags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reporterId: varchar("reporter_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  postId: varchar("post_id").references(() => communityPosts.id, { onDelete: 'cascade' }), // null if flagging comment
  commentId: varchar("comment_id").references(() => communityComments.id, { onDelete: 'cascade' }), // null if flagging post
  reason: varchar("reason", { length: 50 }).notNull(), // 'spam', 'harassment', 'misinformation', 'off_topic', 'inappropriate', 'other'
  description: text("description"), // additional details from reporter
  status: varchar("status", { length: 20 }).notNull().default("pending"), // 'pending', 'reviewed', 'actioned', 'dismissed'
  // Moderation
  reviewedBy: varchar("reviewed_by").references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp("reviewed_at"),
  reviewNotes: text("review_notes"),
  actionTaken: varchar("action_taken", { length: 50 }), // 'removed', 'warned', 'none', etc.
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCommunityFlagSchema = createInsertSchema(communityFlags).omit({
  id: true,
  createdAt: true,
});
export const updateCommunityFlagSchema = insertCommunityFlagSchema.partial();

// Moderation logs (track all moderation actions)
export const moderationLogs = pgTable("moderation_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  moderatorId: varchar("moderator_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  action: varchar("action", { length: 50 }).notNull(), // 'pin_post', 'lock_post', 'remove_post', 'remove_comment', 'ban_user', 'warn_user', etc.
  targetType: varchar("target_type", { length: 20 }).notNull(), // 'post', 'comment', 'user'
  targetId: varchar("target_id").notNull(), // ID of the target (post/comment/user)
  reason: text("reason"), // why action was taken
  metadata: jsonb("metadata"), // additional action details
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertModerationLogSchema = createInsertSchema(moderationLogs).omit({
  id: true,
  createdAt: true,
});

// User community reputation (track user engagement and quality)
export const userCommunityReputation = pgTable("user_community_reputation", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  postCount: integer("post_count").notNull().default(0),
  commentCount: integer("comment_count").notNull().default(0),
  upvotesReceived: integer("upvotes_received").notNull().default(0),
  downvotesReceived: integer("downvotes_received").notNull().default(0),
  helpfulCount: integer("helpful_count").notNull().default(0), // marked as helpful by moderators
  warningCount: integer("warning_count").notNull().default(0),
  reputationScore: integer("reputation_score").notNull().default(0), // calculated score
  badges: jsonb("badges").default(sql`'[]'::jsonb`), // array of earned badges
  isMuted: boolean("is_muted").notNull().default(false), // temporarily silenced
  mutedUntil: timestamp("muted_until"), // when mute expires
  isBanned: boolean("is_banned").notNull().default(false), // permanently banned from community
  bannedAt: timestamp("banned_at"),
  bannedBy: varchar("banned_by").references(() => users.id, { onDelete: 'set null' }),
  banReason: text("ban_reason"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserCommunityReputationSchema = createInsertSchema(userCommunityReputation).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const updateUserCommunityReputationSchema = insertUserCommunityReputationSchema.partial();

// Export all community portal type inferences
export type CommunityCategory = typeof communityCategories.$inferSelect;
export type InsertCommunityCategory = z.infer<typeof insertCommunityCategorySchema>;
export type UpdateCommunityCategory = z.infer<typeof updateCommunityCategorySchema>;

export type CommunityPost = typeof communityPosts.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;
export type UpdateCommunityPost = z.infer<typeof updateCommunityPostSchema>;

export type CommunityComment = typeof communityComments.$inferSelect;
export type InsertCommunityComment = z.infer<typeof insertCommunityCommentSchema>;
export type UpdateCommunityComment = z.infer<typeof updateCommunityCommentSchema>;

export type CommunityReaction = typeof communityReactions.$inferSelect;
export type InsertCommunityReaction = z.infer<typeof insertCommunityReactionSchema>;

export type CommunityTag = typeof communityTags.$inferSelect;
export type InsertCommunityTag = z.infer<typeof insertCommunityTagSchema>;

export type PostTag = typeof postTags.$inferSelect;
export type InsertPostTag = z.infer<typeof insertPostTagSchema>;

export type CommunityFlag = typeof communityFlags.$inferSelect;
export type InsertCommunityFlag = z.infer<typeof insertCommunityFlagSchema>;
export type UpdateCommunityFlag = z.infer<typeof updateCommunityFlagSchema>;

export type ModerationLog = typeof moderationLogs.$inferSelect;
export type InsertModerationLog = z.infer<typeof insertModerationLogSchema>;

export type UserCommunityReputation = typeof userCommunityReputation.$inferSelect;
export type InsertUserCommunityReputation = z.infer<typeof insertUserCommunityReputationSchema>;
export type UpdateUserCommunityReputation = z.infer<typeof updateUserCommunityReputationSchema>;

// Password Reset Tokens table (for all user types)
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: varchar("token", { length: 255 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").notNull().default(false),
  usedAt: timestamp("used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({
  id: true,
  createdAt: true,
});

export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;

// Complex types for API responses
export type InvestigationWithAnalyses = Investigation & {
  analyses: (InvestigationAnalysis & { analysis: AnalysisWithVehicles })[];
  threatRegistry?: ThreatRegistry;
};

export type VehicleWithPlates = DetectedVehicle & {
  plates: LicensePlate[];
  labels?: VehicleLabel[];
};

export type AnalysisWithVehicles = VideoAnalysis & {
  vehicles: VehicleWithPlates[];
};

export type UserWithSubscription = Omit<User, 'passwordHash'> & {
  subscription: (UserSubscription & { plan: SubscriptionPlan }) | null;
  videoUsage: VideoUsage | null;
  planOverride: UserPlanOverride | null;
  hasPassword?: boolean; // Whether user has a password set (for local auth)
  passwordHash?: never; // Explicitly exclude passwordHash for security
};

export type SubscriptionWithPlan = UserSubscription & {
  plan: SubscriptionPlan;
};

export type ThreatRegistryWithAppearances = ThreatRegistry & {
  appearances: ThreatRegistryAppearance[];
  registeredByUser?: User;
  assignedToUser?: User;
};

// System Settings (video processing optimization configuration)
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  settingKey: varchar("setting_key", { length: 100 }).notNull().unique(),
  settingValue: jsonb("setting_value").notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull().default("general"), // 'general', 'video_processing', 'security', etc.
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  updatedBy: varchar("updated_by").references(() => users.id, { onDelete: 'set null' }),
});

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  updatedAt: true,
});
export const updateSystemSettingSchema = insertSystemSettingSchema.partial();

export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type UpdateSystemSetting = z.infer<typeof updateSystemSettingSchema>;
