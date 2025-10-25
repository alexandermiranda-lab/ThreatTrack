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
