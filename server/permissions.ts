import type { UserRole } from "@shared/schema";

// Permission definitions for role-based access control
export const permissions = {
  // User Management
  viewUsers: ["super_admin", "admin"],
  createUser: ["super_admin", "admin"],
  updateUser: ["super_admin", "admin"],
  deleteUser: ["super_admin", "admin"], // Further restricted in code to prevent Admin from deleting Super Admin
  assignRoles: ["super_admin", "admin"],
  manage2FA: ["super_admin", "admin"],
  
  // Subscription Management
  viewSubscriptions: ["super_admin", "admin"],
  createSubscription: ["super_admin", "admin"],
  updateSubscription: ["super_admin", "admin"],
  deleteSubscription: ["super_admin"], // Admin cannot delete
  
  // Subscription Plans (Critical)
  viewSubscriptionPlans: ["super_admin", "admin"],
  createSubscriptionPlan: ["super_admin"], // Admin cannot create
  updateSubscriptionPlan: ["super_admin"], // Admin cannot update
  deleteSubscriptionPlan: ["super_admin"], // Admin cannot delete
  
  // Threat Management (Critical)
  viewThreatTypes: ["super_admin", "admin", "threat_analyst"],
  createThreatType: ["super_admin"], // Admin cannot create
  updateThreatType: ["super_admin"], // Admin cannot update
  deleteThreatType: ["super_admin"], // Admin cannot delete
  
  // Threat Tuning
  viewThreatTuning: ["super_admin", "admin"],
  updateThreatTuning: ["super_admin"], // Admin cannot update tuning configs
  
  // Intelligence Features (Critical)
  viewIntelligenceFeatures: ["super_admin", "admin"],
  createIntelligenceFeature: ["super_admin"], // Admin cannot create
  updateIntelligenceFeature: ["super_admin"], // Admin cannot update
  deleteIntelligenceFeature: ["super_admin"], // Admin cannot delete
  
  // Analysis Configuration (Critical)
  viewAnalysisConfig: ["super_admin", "admin"],
  createAnalysisConfig: ["super_admin"], // Admin cannot create
  updateAnalysisConfig: ["super_admin"], // Admin cannot update
  deleteAnalysisConfig: ["super_admin"], // Admin cannot delete
  
  // Video Analyses
  viewAllAnalyses: ["super_admin", "admin", "threat_analyst"],
  deleteAnalyses: ["super_admin", "admin"],
  
  // Plan Overrides
  viewPlanOverrides: ["super_admin", "admin"],
  createPlanOverride: ["super_admin", "admin"],
  updatePlanOverride: ["super_admin", "admin"],
  deletePlanOverride: ["super_admin", "admin"],
  
  // Activity Logs
  viewActivityLogs: ["super_admin", "admin"],
  
  // Reports
  viewReports: ["super_admin", "admin"],
  exportReports: ["super_admin", "admin"],
  
  // Database Monitoring
  viewDatabaseStats: ["super_admin", "admin"],
  
  // Analyst Review Requests
  viewAnalystRequests: ["super_admin", "admin", "threat_analyst"],
  createAnalystRequest: ["super_admin", "admin", "threat_analyst", "user"], // Any user can request help
  updateAnalystRequest: ["super_admin", "admin", "threat_analyst"], // Analysts can update their assigned requests
  deleteAnalystRequest: ["super_admin"], // Only super admin can delete
  assignAnalystRequest: ["super_admin", "admin"], // Admin can assign requests to analysts
  
  // Community Portal - Category Management
  viewCommunityCategories: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Everyone can view
  createCommunityCategory: ["super_admin", "admin"], // Only admins can create categories
  updateCommunityCategory: ["super_admin", "admin"], // Only admins can update categories
  deleteCommunityCategory: ["super_admin"], // Only super admin can delete categories
  
  // Community Portal - Post Management
  viewCommunityPosts: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Everyone can view
  createCommunityPost: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // All authenticated users can create
  updateOwnPost: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Users can update their own posts
  updateAnyPost: ["super_admin", "admin", "moderator"], // Moderators and admins can update any post
  deleteOwnPost: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Users can delete their own posts
  deleteAnyPost: ["super_admin", "admin", "moderator"], // Moderators and admins can delete any post
  pinPost: ["super_admin", "admin", "moderator"], // Moderators can pin posts
  lockPost: ["super_admin", "admin", "moderator"], // Moderators can lock posts
  featurePost: ["super_admin", "admin"], // Only admins can feature posts on homepage
  
  // Community Portal - Comment Management
  viewCommunityComments: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Everyone can view
  createCommunityComment: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // All authenticated users can comment
  updateOwnComment: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Users can update their own comments
  updateAnyComment: ["super_admin", "admin", "moderator"], // Moderators can update any comment
  deleteOwnComment: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Users can delete their own comments
  deleteAnyComment: ["super_admin", "admin", "moderator"], // Moderators can delete any comment
  
  // Community Portal - Reactions
  reactToContent: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // All authenticated users can react
  viewReactions: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Everyone can view reactions
  
  // Community Portal - Moderation
  viewFlags: ["super_admin", "admin", "moderator"], // Moderators can view flagged content
  createFlag: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // All users can flag content
  reviewFlags: ["super_admin", "admin", "moderator"], // Moderators can review flags
  actionFlags: ["super_admin", "admin", "moderator"], // Moderators can take action on flags
  viewModerationLogs: ["super_admin", "admin", "moderator"], // Moderators can view logs
  
  // Community Portal - User Management (Community-specific)
  viewCommunityReputation: ["super_admin", "admin", "moderator"], // Moderators can view reputation
  muteCommunityUser: ["super_admin", "admin", "moderator"], // Moderators can temporarily mute users
  banCommunityUser: ["super_admin", "admin"], // Only admins can permanently ban users
  
  // Community Portal - Tags
  viewCommunityTags: ["super_admin", "admin", "moderator", "threat_analyst", "user"], // Everyone can view tags
  createCommunityTag: ["super_admin", "admin", "moderator"], // Moderators can create tags
  updateCommunityTag: ["super_admin", "admin"], // Only admins can update tags
  deleteCommunityTag: ["super_admin"], // Only super admin can delete tags
};

// Helper function to check if a role has a specific permission
export function hasPermission(userRole: UserRole | undefined, permission: keyof typeof permissions): boolean {
  if (!userRole) return false;
  const allowedRoles = permissions[permission];
  return allowedRoles.includes(userRole);
}

// Helper function to check if user is Super Admin
export function isSuperAdmin(userRole: UserRole | undefined): boolean {
  return userRole === "super_admin";
}

// Helper function to check if user is Admin or higher
export function isAdmin(userRole: UserRole | undefined): boolean {
  return userRole === "super_admin" || userRole === "admin";
}

// Helper function to check if user is Threat Analyst
export function isThreatAnalyst(userRole: UserRole | undefined): boolean {
  return userRole === "threat_analyst";
}

// Helper function to check if user is Moderator
export function isModerator(userRole: UserRole | undefined): boolean {
  return userRole === "moderator";
}

// Helper function to check if user is Moderator or higher (can perform moderation actions)
export function canModerate(userRole: UserRole | undefined): boolean {
  return userRole === "super_admin" || userRole === "admin" || userRole === "moderator";
}

// Helper function to check if user can delete a specific user (prevents Admin from deleting Super Admin)
export function canDeleteUser(currentUserRole: UserRole | undefined, targetUserRole: UserRole): boolean {
  if (!currentUserRole) return false;
  
  // Super Admin can delete anyone
  if (currentUserRole === "super_admin") return true;
  
  // Admin can delete anyone EXCEPT Super Admin
  if (currentUserRole === "admin" && targetUserRole !== "super_admin") return true;
  
  return false;
}

// Helper function to check if user can assign roles
export function canAssignRole(currentUserRole: UserRole | undefined, targetRole: UserRole): boolean {
  if (!currentUserRole) return false;
  
  // Super Admin can assign any role
  if (currentUserRole === "super_admin") return true;
  
  // Admin can assign any role EXCEPT super_admin
  if (currentUserRole === "admin" && targetRole !== "super_admin") return true;
  
  return false;
}

// Helper functions that work with User objects
interface UserWithRole {
  role: UserRole;
  id: string;
}

// Check if current user can delete another user (prevents Admin from deleting Super Admin)
export function canDeleteUserObject(currentUser: UserWithRole, targetUser: UserWithRole): boolean {
  return canDeleteUser(currentUser.role, targetUser.role);
}

// Check if current user can delete subscription plans
export function canDeletePlan(currentUser: UserWithRole): boolean {
  return hasPermission(currentUser.role, "deleteSubscriptionPlan");
}

// Check if current user can delete threat types
export function canDeleteThreatType(currentUser: UserWithRole): boolean {
  return hasPermission(currentUser.role, "deleteThreatType");
}

// Check if current user can delete intelligence features
export function canDeleteIntelligenceFeature(currentUser: UserWithRole): boolean {
  return hasPermission(currentUser.role, "deleteIntelligenceFeature");
}
