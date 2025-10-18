import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Video analysis records
export const videoAnalyses = pgTable("video_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  videoUrl: text("video_url").notNull(),
  status: text("status").notNull(), // 'processing', 'completed', 'failed'
  progress: integer("progress").notNull().default(0), // 0-100
  duration: real("duration"), // video duration in seconds
  frameCount: integer("frame_count"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Detected vehicles
export const detectedVehicles = pgTable("detected_vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  analysisId: varchar("analysis_id").notNull().references(() => videoAnalyses.id, { onDelete: 'cascade' }),
  frameNumber: integer("frame_number").notNull(),
  timestamp: real("timestamp").notNull(), // timestamp in video
  thumbnailUrl: text("thumbnail_url"),
  vehicleType: text("vehicle_type"), // 'sedan', 'suv', 'truck', 'van', etc.
  vehicleModel: text("vehicle_model"),
  color: text("color"),
  confidence: real("confidence").notNull(), // 0.0 - 1.0
  boundingBox: jsonb("bounding_box"), // {x, y, width, height}
});

// License plate detections
export const licensePlates = pgTable("license_plates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => detectedVehicles.id, { onDelete: 'cascade' }),
  plateNumber: text("plate_number").notNull(),
  confidence: real("confidence").notNull(), // 0.0 - 1.0
  state: text("state"),
});

// Relations
export const videoAnalysesRelations = relations(videoAnalyses, ({ many }) => ({
  vehicles: many(detectedVehicles),
}));

export const detectedVehiclesRelations = relations(detectedVehicles, ({ one, many }) => ({
  analysis: one(videoAnalyses, {
    fields: [detectedVehicles.analysisId],
    references: [videoAnalyses.id],
  }),
  plates: many(licensePlates),
}));

export const licensePlatesRelations = relations(licensePlates, ({ one }) => ({
  vehicle: one(detectedVehicles, {
    fields: [licensePlates.vehicleId],
    references: [detectedVehicles.id],
  }),
}));

// Zod schemas for inserts
export const insertVideoAnalysisSchema = createInsertSchema(videoAnalyses).omit({
  id: true,
  uploadedAt: true,
  completedAt: true,
});

export const insertDetectedVehicleSchema = createInsertSchema(detectedVehicles).omit({
  id: true,
});

export const insertLicensePlateSchema = createInsertSchema(licensePlates).omit({
  id: true,
});

// Types
export type VideoAnalysis = typeof videoAnalyses.$inferSelect;
export type InsertVideoAnalysis = z.infer<typeof insertVideoAnalysisSchema>;

export type DetectedVehicle = typeof detectedVehicles.$inferSelect;
export type InsertDetectedVehicle = z.infer<typeof insertDetectedVehicleSchema>;

export type LicensePlate = typeof licensePlates.$inferSelect;
export type InsertLicensePlate = z.infer<typeof insertLicensePlateSchema>;

// Analysis result types for API responses
export type VehicleWithPlates = DetectedVehicle & {
  plates: LicensePlate[];
};

export type AnalysisWithVehicles = VideoAnalysis & {
  vehicles: VehicleWithPlates[];
};
