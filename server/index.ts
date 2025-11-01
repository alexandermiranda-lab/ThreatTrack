import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { seedSubscriptionPlans } from "./seedPlans";
import { seedThreatManagement } from "./seedThreatManagement";
import { seedThreatTuning } from "./seedThreatTuning";
import { seedInvestigationTemplates } from "./seedInvestigationTemplates";
import { seedCommunityCategories } from "./seedCommunityCategories";
import { seedVideoProcessingSettings } from "./seedVideoSettings";

const app = express();
// Increase payload size limits to support large video uploads (2GB max, files >2GB split into 1GB chunks)
app.use(express.json({ limit: '2gb' }));
app.use(express.urlencoded({ extended: false, limit: '2gb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Seed subscription plans and threat management data on startup
  await seedSubscriptionPlans();
  await seedThreatManagement();
  await seedThreatTuning();
  await seedInvestigationTemplates();
  await seedCommunityCategories();
  await seedVideoProcessingSettings();
  
  // Migrate existing full accounts to have community memberships
  const { migrateCommunityMemberships } = await import("./migrateCommunityMemberships");
  await migrateCommunityMemberships();
  
  // Import and run video recovery to handle stuck videos from server crashes
  const { recoverStuckVideos } = await import("./videoRecovery");
  await recoverStuckVideos();
  
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
