// Reference: javascript_object_storage integration - public file uploading
import type { Express } from "express";
import { createServer, type Server } from "http";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { storage } from "./storage";
import { insertVideoAnalysisSchema } from "@shared/schema";
import { processVideo } from "./videoProcessor";

export async function registerRoutes(app: Express): Promise<Server> {
  const objectStorageService = new ObjectStorageService();

  // Serve uploaded video objects
  app.get("/objects/:objectPath(*)", async (req, res) => {
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error serving object:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Get upload URL for video
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Create new video analysis
  app.post("/api/video-analyses", async (req, res) => {
    try {
      const validatedData = insertVideoAnalysisSchema.parse({
        ...req.body,
        status: "processing",
        progress: 0,
      });

      // Normalize the video URL
      const videoUrl = objectStorageService.normalizeObjectEntityPath(validatedData.videoUrl);

      const analysis = await storage.createVideoAnalysis({
        ...validatedData,
        videoUrl,
      });

      // Start video processing in background
      processVideo(analysis.id, videoUrl).catch(error => {
        console.error("Background processing error:", error);
      });

      res.status(201).json(analysis);
    } catch (error) {
      console.error("Error creating video analysis:", error);
      res.status(400).json({ error: "Failed to create video analysis" });
    }
  });

  // Get all video analyses
  app.get("/api/video-analyses", async (req, res) => {
    try {
      const analyses = await storage.getAllVideoAnalyses();
      res.json(analyses);
    } catch (error) {
      console.error("Error fetching video analyses:", error);
      res.status(500).json({ error: "Failed to fetch video analyses" });
    }
  });

  // Get specific video analysis with vehicles
  app.get("/api/video-analyses/:id", async (req, res) => {
    try {
      const analysis = await storage.getVideoAnalysisWithVehicles(req.params.id);
      
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      res.json(analysis);
    } catch (error) {
      console.error("Error fetching video analysis:", error);
      res.status(500).json({ error: "Failed to fetch video analysis" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
