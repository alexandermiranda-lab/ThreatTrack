import { storage } from './storage';
import type { InsertAuditLog } from '@shared/schema';

/**
 * Comprehensive activity logging utility for tracking user actions throughout the application.
 * Captures: Who (userId), When (timestamp), Where (IP/userAgent), What (action/entity/changes)
 */

export interface LogActivityParams {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  changes?: any;
  req?: any; // Express request object to extract IP and user agent
}

/**
 * Centralized logging function to capture all user activities
 * @param params - Activity details including user, action, entity, and changes
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const { userId, action, entityType, entityId, changes, req } = params;

    // Extract IP address and user agent from request
    const ipAddress = req ? getClientIpAddress(req) : null;
    const userAgent = req?.headers?.['user-agent'] || null;

    const logData: InsertAuditLog = {
      userId,
      action,
      entityType,
      entityId: entityId || null,
      changes: changes || null,
      ipAddress,
      userAgent,
    };

    await storage.createAuditLog(logData);
  } catch (error) {
    // Log errors but don't throw - activity logging should not break application flow
    console.error('Failed to create audit log:', error);
  }
}

/**
 * Extract client IP address from Express request
 * Handles proxies and load balancers correctly
 */
function getClientIpAddress(req: any): string | null {
  // Check for forwarded IP (proxy/load balancer)
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    // x-forwarded-for can contain multiple IPs, take the first one
    return typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null;
  }

  // Check for real IP header
  const realIp = req.headers['x-real-ip'];
  if (realIp) {
    return typeof realIp === 'string' ? realIp : null;
  }

  // Fall back to connection remote address
  return req.connection?.remoteAddress || req.socket?.remoteAddress || null;
}

/**
 * Helper function to create before/after change snapshots
 */
export function createChangeSnapshot(before: any, after: any): any {
  return {
    before,
    after,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Activity types for consistent logging across the application
 */
export const ActivityActions = {
  // Authentication
  LOGIN: 'login',
  LOGOUT: 'logout',
  REGISTER: 'register',
  LOGIN_FAILED: 'login_failed',
  
  // 2FA
  ENABLE_2FA: 'enable_2fa',
  DISABLE_2FA: 'disable_2fa',
  USE_2FA: 'use_2fa',
  USE_BACKUP_CODE: 'use_backup_code',
  
  // Password
  CHANGE_PASSWORD: 'change_password',
  RESET_PASSWORD: 'reset_password',
  
  // Video Analysis
  UPLOAD_VIDEO: 'upload_video',
  ANALYZE_VIDEO: 'analyze_video',
  REGENERATE_AI_REPORT: 'regenerate_ai_report',
  DELETE_ANALYSIS: 'delete_analysis',
  SHARE_ANALYSIS_USER: 'share_analysis_user',
  SHARE_ANALYSIS_COMMUNITY: 'share_analysis_community',
  UNSHARE_ANALYSIS: 'unshare_analysis',
  UPDATE_ANALYSIS_METADATA: 'update_analysis_metadata',
  FINALIZE_ANALYSIS: 'finalize_analysis',
  
  // Vehicle Labeling
  ADD_VEHICLE_LABEL: 'add_vehicle_label',
  REMOVE_VEHICLE_LABEL: 'remove_vehicle_label',
  UPDATE_VEHICLE_STATUS: 'update_vehicle_status',
  
  // Investigations
  CREATE_INVESTIGATION: 'create_investigation',
  UPDATE_INVESTIGATION: 'update_investigation',
  CLOSE_INVESTIGATION: 'close_investigation',
  DELETE_INVESTIGATION: 'delete_investigation',
  ADD_EVIDENCE: 'add_evidence',
  REMOVE_EVIDENCE: 'remove_evidence',
  SHARE_INVESTIGATION_COMMUNITY: 'share_investigation_community',
  RUN_CORRELATION: 'run_correlation',
  
  // Threat Registry
  ADD_THREAT: 'add_threat',
  UPDATE_THREAT: 'update_threat',
  DELETE_THREAT: 'delete_threat',
  
  // Community
  JOIN_COMMUNITY: 'join_community',
  REQUEST_COMMUNITY_MEMBERSHIP: 'request_community_membership',
  CREATE_POST: 'create_post',
  UPDATE_POST: 'update_post',
  DELETE_POST: 'delete_post',
  CREATE_COMMENT: 'create_comment',
  DELETE_COMMENT: 'delete_comment',
  VOTE_ANALYSIS: 'vote_analysis',
  VOTE_POST: 'vote_post',
  VALIDATE_THREAT: 'validate_threat',
  REFERENCE_ANALYSIS: 'reference_analysis',
  FLAG_CONTENT: 'flag_content',
  
  // Subscriptions
  SUBSCRIBE: 'subscribe',
  UPGRADE_PLAN: 'upgrade_plan',
  DOWNGRADE_PLAN: 'downgrade_plan',
  CANCEL_SUBSCRIPTION: 'cancel_subscription',
  UPGRADE_ACCOUNT: 'upgrade_account',
  
  // File Sharing
  CREATE_SECURE_SHARE: 'create_secure_share',
  ACCESS_SECURE_SHARE: 'access_secure_share',
  DEACTIVATE_SECURE_SHARE: 'deactivate_secure_share',
  
  // Admin Actions
  CREATE_USER: 'create_user',
  UPDATE_USER: 'update_user',
  DELETE_USER: 'delete_user',
  UPDATE_USER_ROLE: 'update_user_role',
  UPDATE_PLAN: 'update_plan',
  CREATE_PLAN_OVERRIDE: 'create_plan_override',
  UPDATE_THREAT_CONFIG: 'update_threat_config',
  UPDATE_THREAT_TUNING: 'update_threat_tuning',
  APPROVE_MEMBERSHIP: 'approve_membership',
  DENY_MEMBERSHIP: 'deny_membership',
  MODERATE_CONTENT: 'moderate_content',
  BAN_USER: 'ban_user',
  MUTE_USER: 'mute_user',
} as const;

/**
 * Entity types for consistent categorization
 */
export const EntityTypes = {
  USER: 'user',
  VIDEO_ANALYSIS: 'video_analysis',
  VEHICLE: 'vehicle',
  INVESTIGATION: 'investigation',
  THREAT: 'threat',
  SUBSCRIPTION: 'subscription',
  SUBSCRIPTION_PLAN: 'subscription_plan',
  COMMUNITY_POST: 'community_post',
  COMMUNITY_COMMENT: 'community_comment',
  COMMUNITY_MEMBERSHIP: 'community_membership',
  SECURE_FILE_SHARE: 'secure_file_share',
  THREAT_TYPE: 'threat_type',
  THREAT_TUNING: 'threat_tuning',
  INTELLIGENCE_FEATURE: 'intelligence_feature',
  USER_PLAN_OVERRIDE: 'user_plan_override',
  ANALYST_REVIEW: 'analyst_review',
  CORRELATION: 'correlation',
} as const;
