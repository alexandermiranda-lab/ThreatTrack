import { db } from "./db";
import { users, communityMemberships } from "@shared/schema";
import { eq, and, isNull } from "drizzle-orm";

/**
 * Migration script to add community memberships to existing full account users
 * Run this once to give all existing full accounts access to community features
 */
export async function migrateCommunityMemberships() {
  try {
    console.log("[CommunityMigration] Starting migration...");
    
    // Get all full account users
    const fullAccountUsers = await db.query.users.findMany({
      where: eq(users.accountType, "full"),
    });
    
    console.log(`[CommunityMigration] Found ${fullAccountUsers.length} full account users`);
    
    // Check which users already have community memberships
    const existingMemberships = await db.query.communityMemberships.findMany();
    const existingUserIds = new Set(existingMemberships.map(m => m.userId));
    
    // Create memberships for users who don't have one
    const usersNeedingMembership = fullAccountUsers.filter(u => !existingUserIds.has(u.id));
    
    console.log(`[CommunityMigration] ${usersNeedingMembership.length} users need community membership`);
    
    if (usersNeedingMembership.length === 0) {
      console.log("[CommunityMigration] All full account users already have community membership");
      return;
    }
    
    // Create memberships in batches
    const now = new Date();
    for (const user of usersNeedingMembership) {
      await db.insert(communityMemberships).values({
        userId: user.id,
        status: "approved",
        role: "observer",
        joinedAt: now,
        isActive: true,
      });
      console.log(`[CommunityMigration] Created membership for user ${user.id}`);
    }
    
    console.log(`[CommunityMigration] Migration complete! Created ${usersNeedingMembership.length} memberships`);
  } catch (error) {
    console.error("[CommunityMigration] Migration failed:", error);
    throw error;
  }
}
