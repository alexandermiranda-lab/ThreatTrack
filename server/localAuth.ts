import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import type { Express } from "express";
import { logActivity, ActivityActions, EntityTypes } from "./activityLogger";
import { getLocationFromRequest } from "./ipLocation";
import { storage } from "./storage";

export function setupLocalAuth(app: Express) {
  // Configure passport local strategy
  passport.use(
    new LocalStrategy(
      {
        usernameField: "email",
        passwordField: "password",
      },
      async (email, password, done) => {
        try {
          // Find user by email
          const user = await db.query.users.findFirst({
            where: eq(users.email, email),
          });

          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }

          // Check if user has a password (local auth user)
          if (!user.passwordHash) {
            return done(null, false, { 
              message: "This account uses OAuth login. Please use the 'Sign in with Replit' option." 
            });
          }

          // Verify password
          const isValid = await bcrypt.compare(password, user.passwordHash);
          if (!isValid) {
            return done(null, false, { message: "Invalid email or password" });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  // Serialize user for session
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  // Deserialize user from session
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await db.query.users.findFirst({
        where: eq(users.id, id),
      });
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Initialize passport
  app.use(passport.initialize());
  app.use(passport.session());

  // Local login endpoint
  app.post("/api/auth/local/login", async (req, res, next) => {
    passport.authenticate("local", async (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ error: "Authentication error" });
      }
      if (!user) {
        // Log failed login attempt
        await logActivity({
          userId: null,
          action: ActivityActions.LOGIN_FAILED,
          entityType: EntityTypes.USER,
          changes: { email: req.body.email, reason: info?.message || "Invalid credentials" },
          req,
        });
        return res.status(401).json({ error: info?.message || "Invalid credentials" });
      }

      // Check and process expired trials for this user
      try {
        const { userSubscriptions } = await import("@shared/schema");
        const { and, lte } = await import("drizzle-orm");
        const now = new Date();
        
        const [expiredTrial] = await db
          .select()
          .from(userSubscriptions)
          .where(
            and(
              eq(userSubscriptions.userId, user.id),
              eq(userSubscriptions.isTrialActive, true),
              lte(userSubscriptions.trialEndsAt, now)
            )
          )
          .limit(1);

        if (expiredTrial) {
          // Trial has expired, transition to base subscription features
          await db
            .update(userSubscriptions)
            .set({
              isTrialActive: false,
              trialFeaturesApplied: null,
              currentPeriodStart: now,
              currentPeriodEnd: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days
              updatedAt: now,
            })
            .where(eq(userSubscriptions.id, expiredTrial.id));
        }
      } catch (trialCheckError) {
        // Log error but don't prevent login
        console.error("Error checking trial expiration:", trialCheckError);
      }

      req.logIn(user, async (err) => {
        if (err) {
          return res.status(500).json({ error: "Login failed" });
        }
        
        // Log successful login
        await logActivity({
          userId: user.id,
          action: ActivityActions.LOGIN,
          entityType: EntityTypes.USER,
          entityId: user.id,
          changes: { 
            email: user.email, 
            role: user.role,
            loginMethod: 'local',
          },
          req,
        });

        // Track session info after successful login
        try {
          const locationInfo = await getLocationFromRequest(req);
          await storage.upsertUserPreferences(user.id, {
            sessionStartedAt: new Date(),
            sessionLocation: locationInfo?.formatted || null,
            sessionIp: locationInfo?.ip || null,
          });
        } catch (error) {
          console.warn('Failed to track session info on login:', error);
          // Non-critical error, continue with login response
        }
        
        return res.json({ 
          message: "Login successful",
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            isAdmin: user.isAdmin,
          }
        });
      });
    })(req, res, next);
  });

  // Local registration endpoint
  app.post("/api/auth/local/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName, planId } = req.body;

      // Validate required fields
      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({ error: "All fields are required" });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      // Validate password strength
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      // Check if user already exists
      const existingUser = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (existingUser) {
        return res.status(400).json({ error: "An account with this email already exists" });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create user
      const [newUser] = await db
        .insert(users)
        .values({
          id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          email,
          passwordHash,
          firstName,
          lastName,
          role: "user",
          isAdmin: false,
        })
        .returning();

      // Auto-assign subscription to new users
      const { subscriptionPlans, userSubscriptions, videoUsage } = await import("@shared/schema");
      
      // Use provided planId or default to Starter plan
      let selectedPlan;
      if (planId) {
        [selectedPlan] = await db
          .select()
          .from(subscriptionPlans)
          .where(eq(subscriptionPlans.id, planId))
          .limit(1);
      }
      
      // If no planId provided or plan not found, fall back to Starter plan
      if (!selectedPlan) {
        [selectedPlan] = await db
          .select()
          .from(subscriptionPlans)
          .where(eq(subscriptionPlans.name, "starter"))
          .limit(1);
      }

      if (selectedPlan) {
        // Create subscription with trial period if configured
        const now = new Date();
        const periodEnd = new Date(now);
        
        // Trial tracking
        let trialEndsAt = null;
        let isTrialActive = false;
        let trialFeaturesApplied = null;
        
        // Only apply trial if the plan has a trial period configured (> 0)
        if (selectedPlan.trialDays && selectedPlan.trialDays > 0) {
          // Set trial end date
          trialEndsAt = new Date(now);
          trialEndsAt.setDate(trialEndsAt.getDate() + selectedPlan.trialDays);
          isTrialActive = true;
          
          // Store snapshot of trial features
          trialFeaturesApplied = selectedPlan.trialFeatures || null;
          
          // Current period ends with trial
          periodEnd.setDate(periodEnd.getDate() + selectedPlan.trialDays);
        } else {
          // No trial - set period end to 1 month for monthly billing
          periodEnd.setMonth(periodEnd.getMonth() + 1);
        }

        await db.insert(userSubscriptions).values({
          userId: newUser.id,
          planId: selectedPlan.id,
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
          userId: newUser.id,
          periodStart: now,
          periodEnd: periodEnd,
          videoCount: 0,
        });
      }

      // Auto-approve community membership for full accounts
      const { communityMemberships } = await import("@shared/schema");
      const membershipNow = new Date();
      
      await db.insert(communityMemberships).values({
        userId: newUser.id,
        status: "approved",
        role: "observer",
        joinedAt: membershipNow,
        isActive: true,
      });

      // Log the registration activity
      await logActivity({
        userId: newUser.id,
        action: ActivityActions.REGISTER,
        entityType: EntityTypes.USER,
        entityId: newUser.id,
        changes: {
          email: newUser.email,
          role: newUser.role,
          accountType: 'full',
          planId: selectedPlan?.id,
          planName: selectedPlan?.name,
          registrationMethod: 'local',
        },
        req,
      });

      // Log the user in immediately
      req.logIn(newUser, async (err) => {
        if (err) {
          return res.status(500).json({ error: "Registration successful but login failed" });
        }
        
        // Log successful auto-login after registration
        await logActivity({
          userId: newUser.id,
          action: ActivityActions.LOGIN,
          entityType: EntityTypes.USER,
          entityId: newUser.id,
          changes: { 
            email: newUser.email, 
            role: newUser.role,
            loginMethod: 'auto_after_registration',
          },
          req,
        });
        
        return res.status(201).json({
          message: "Registration successful",
          user: {
            id: newUser.id,
            email: newUser.email,
            firstName: newUser.firstName,
            lastName: newUser.lastName,
            role: newUser.role,
            isAdmin: newUser.isAdmin,
          },
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Community registration endpoint - creates community-only account
  app.post("/api/auth/community/register", async (req, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;

      // Validate required fields
      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({ error: "All fields are required" });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: "Invalid email format" });
      }

      // Validate password strength
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      // Check if user already exists
      const existingUser = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (existingUser) {
        return res.status(400).json({ error: "An account with this email already exists" });
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 10);

      // Create community user (no subscription)
      const [newUser] = await db
        .insert(users)
        .values({
          id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          email,
          passwordHash,
          firstName,
          lastName,
          role: "user",
          isAdmin: false,
          accountType: "community", // Community account
        })
        .returning();

      // Auto-approve community membership
      const { communityMemberships } = await import("@shared/schema");
      const now = new Date();
      
      await db.insert(communityMemberships).values({
        userId: newUser.id,
        status: "approved",
        role: "observer",
        joinedAt: now,
        isActive: true,
      });

      // Log the registration activity
      await logActivity({
        userId: newUser.id,
        action: ActivityActions.REGISTER,
        entityType: EntityTypes.USER,
        entityId: newUser.id,
        changes: {
          email: newUser.email,
          role: newUser.role,
          accountType: 'community',
          registrationMethod: 'local',
        },
        req,
      });

      // Log the user in immediately
      req.logIn(newUser, async (err) => {
        if (err) {
          return res.status(500).json({ error: "Registration successful but login failed" });
        }
        
        // Log successful auto-login after registration
        await logActivity({
          userId: newUser.id,
          action: ActivityActions.LOGIN,
          entityType: EntityTypes.USER,
          entityId: newUser.id,
          changes: { 
            email: newUser.email, 
            role: newUser.role,
            loginMethod: 'auto_after_community_registration',
            accountType: 'community',
          },
          req,
        });
        
        return res.status(201).json({
          message: "Community registration successful",
          user: {
            id: newUser.id,
            email: newUser.email,
            firstName: newUser.firstName,
            lastName: newUser.lastName,
            role: newUser.role,
            isAdmin: newUser.isAdmin,
            accountType: newUser.accountType,
          },
        });
      });
    } catch (error) {
      console.error("Community registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Local logout endpoint
  app.post("/api/auth/local/logout", async (req: any, res) => {
    const user = req.user as any;
    const userId = user?.id;
    
    req.logout(async (err: any) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
      }
      
      // Log the logout activity
      if (userId) {
        await logActivity({
          userId,
          action: ActivityActions.LOGOUT,
          entityType: EntityTypes.USER,
          entityId: userId,
          changes: {
            logoutMethod: 'local',
          },
          req,
        });
      }
      
      res.json({ message: "Logout successful" });
    });
  });

  // Check authentication status
  app.get("/api/auth/local/status", (req, res) => {
    if (req.isAuthenticated()) {
      const user = req.user as any;
      res.json({
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isAdmin: user.isAdmin,
        },
      });
    } else {
      res.json({ authenticated: false });
    }
  });
}

// Middleware to check if user is authenticated (local or Replit Auth)
export function isAuthenticatedLocal(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Unauthorized" });
}

// Middleware to check user role
export function hasRole(...roles: string[]) {
  return (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = req.user as any;
    if (roles.includes(user.role)) {
      return next();
    }

    res.status(403).json({ error: "Forbidden - Insufficient permissions" });
  };
}

// Middleware to check if user is Super Admin
export function isSuperAdmin(req: any, res: any, next: any) {
  return hasRole("super_admin")(req, res, next);
}

// Middleware to check if user is Administrator or higher
export function isAdministrator(req: any, res: any, next: any) {
  return hasRole("super_admin", "administrator")(req, res, next);
}

// Middleware to check if user is Threat Analyst or higher
export function isThreatAnalyst(req: any, res: any, next: any) {
  return hasRole("super_admin", "administrator", "threat_analyst")(req, res, next);
}
