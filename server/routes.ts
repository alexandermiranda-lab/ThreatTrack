// Reference: javascript_object_storage integration - public file uploading
import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { storage } from "./storage";
import { insertVideoAnalysisSchema } from "@shared/schema";
import { processVideo } from "./videoProcessor";
import { processVideoWithAI } from "./realVideoProcessor";
import { randomUUID } from "crypto";
import { writeFile, unlink } from "fs/promises";
import path from "path";
import { PDFReportGenerator } from "./pdfReportGenerator";

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 750 * 1024 * 1024, // 750MB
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

      // Use AI-powered processing with real video analysis
      // Save video temporarily for ffmpeg processing
      const tmpVideoPath = path.join('/tmp', `video-${analysis.id}.mp4`);
      await writeFile(tmpVideoPath, req.file.buffer);

      // Start AI video processing in background
      processVideoWithAI(analysis.id, tmpVideoPath)
        .catch(error => {
          console.error("Background AI processing error:", error);
        })
        .finally(async () => {
          // Clean up temporary video file
          try {
            await unlink(tmpVideoPath);
          } catch (cleanupError) {
            console.warn("Failed to cleanup temp video:", cleanupError);
          }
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

  // Generate PDF report for a video analysis
  app.get("/api/video-analyses/:id/report", async (req, res) => {
    try {
      const analysis = await storage.getVideoAnalysisWithVehicles(req.params.id);
      
      if (!analysis) {
        return res.status(404).json({ error: "Analysis not found" });
      }

      const pdfGenerator = new PDFReportGenerator();
      const pdfDoc = await pdfGenerator.generateReport(analysis);

      // Set response headers for PDF download
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="threat-analysis-${analysis.id}.pdf"`);

      // Pipe the PDF document to the response
      pdfDoc.pipe(res);
    } catch (error) {
      console.error("Error generating PDF report:", error);
      res.status(500).json({ error: "Failed to generate PDF report" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
