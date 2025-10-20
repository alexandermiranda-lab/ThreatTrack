import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq } from "drizzle-orm";
import type { Express } from "express";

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
  app.post("/api/auth/local/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ error: "Authentication error" });
      }
      if (!user) {
        return res.status(401).json({ error: info?.message || "Invalid credentials" });
      }

      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ error: "Login failed" });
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

  // Local logout endpoint
  app.post("/api/auth/local/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ error: "Logout failed" });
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
