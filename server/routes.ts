// Reference: javascript_object_storage integration - public file uploading
import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { storage } from "./storage";
import { insertVideoAnalysisSchema } from "@shared/schema";
import { processVideo } from "./videoProcessor";
import { randomUUID } from "crypto";

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
});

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

  // Upload video file directly and create analysis
  app.post("/api/video-upload", upload.single('video'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Upload file to object storage
      const objectPath = await objectStorageService.uploadFile(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      // Create video analysis
      const analysis = await storage.createVideoAnalysis({
        filename: req.file.originalname,
        videoUrl: objectPath,
        status: "processing",
        progress: 0,
      });

      // Start video processing in background
      processVideo(analysis.id, objectPath).catch(error => {
        console.error("Background processing error:", error);
      });

      res.status(201).json(analysis);
    } catch (error) {
      console.error("Error uploading video:", error);
      res.status(500).json({ error: "Failed to upload video" });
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
