import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";

async function createSuperAdmin() {
  const email = "alexander.miranda@noxmon.com";
  const password = "Password123@";
  const role = "super_admin";

  try {
    // Check if user already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email),
    });

    if (existingUser) {
      console.log(`Super Admin account already exists for ${email}`);
      
      // Update to super_admin role if not already
      if (existingUser.role !== role) {
        await db.update(users)
          .set({ 
            role,
            isAdmin: true,
            updatedAt: new Date(),
          })
          .where(eq(users.email, email));
        console.log(`Updated ${email} to Super Admin role`);
      }
      return;
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create super admin user
    await db.insert(users).values({
      id: randomUUID(),
      email,
      passwordHash,
      firstName: "Alexander",
      lastName: "Miranda",
      role,
      isAdmin: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log(`✅ Super Admin account created successfully!`);
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log(`Role: ${role}`);
  } catch (error) {
    console.error("Error creating Super Admin account:", error);
    throw error;
  }
}

export { createSuperAdmin };

// Run if called directly (ES module)
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  createSuperAdmin()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
