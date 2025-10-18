import {
  videoAnalyses,
  detectedVehicles,
  licensePlates,
  type VideoAnalysis,
  type InsertVideoAnalysis,
  type DetectedVehicle,
  type InsertDetectedVehicle,
  type LicensePlate,
  type InsertLicensePlate,
  type AnalysisWithVehicles,
  type VehicleWithPlates,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Video Analysis
  createVideoAnalysis(analysis: InsertVideoAnalysis): Promise<VideoAnalysis>;
  getVideoAnalysis(id: string): Promise<VideoAnalysis | undefined>;
  getAllVideoAnalyses(): Promise<VideoAnalysis[]>;
  getVideoAnalysisWithVehicles(id: string): Promise<AnalysisWithVehicles | undefined>;
  updateVideoAnalysisStatus(id: string, status: string, progress: number): Promise<void>;
  completeVideoAnalysis(id: string, frameCount: number, duration: number): Promise<void>;

  // Detected Vehicles
  createDetectedVehicle(vehicle: InsertDetectedVehicle): Promise<DetectedVehicle>;
  getVehiclesByAnalysisId(analysisId: string): Promise<VehicleWithPlates[]>;

  // License Plates
  createLicensePlate(plate: InsertLicensePlate): Promise<LicensePlate>;
}

export class DatabaseStorage implements IStorage {
  // Video Analysis
  async createVideoAnalysis(insertAnalysis: InsertVideoAnalysis): Promise<VideoAnalysis> {
    const [analysis] = await db
      .insert(videoAnalyses)
      .values(insertAnalysis)
      .returning();
    return analysis;
  }

  async getVideoAnalysis(id: string): Promise<VideoAnalysis | undefined> {
    const [analysis] = await db
      .select()
      .from(videoAnalyses)
      .where(eq(videoAnalyses.id, id));
    return analysis || undefined;
  }

  async getAllVideoAnalyses(): Promise<VideoAnalysis[]> {
    return await db
      .select()
      .from(videoAnalyses)
      .orderBy(desc(videoAnalyses.uploadedAt));
  }

  async getVideoAnalysisWithVehicles(id: string): Promise<AnalysisWithVehicles | undefined> {
    const analysis = await this.getVideoAnalysis(id);
    if (!analysis) return undefined;

    const vehicles = await this.getVehiclesByAnalysisId(id);

    return {
      ...analysis,
      vehicles,
    };
  }

  async updateVideoAnalysisStatus(id: string, status: string, progress: number): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({ status, progress })
      .where(eq(videoAnalyses.id, id));
  }

  async completeVideoAnalysis(id: string, frameCount: number, duration: number): Promise<void> {
    await db
      .update(videoAnalyses)
      .set({
        status: "completed",
        progress: 100,
        frameCount,
        duration,
        completedAt: new Date(),
      })
      .where(eq(videoAnalyses.id, id));
  }

  // Detected Vehicles
  async createDetectedVehicle(insertVehicle: InsertDetectedVehicle): Promise<DetectedVehicle> {
    const [vehicle] = await db
      .insert(detectedVehicles)
      .values(insertVehicle)
      .returning();
    return vehicle;
  }

  async getVehiclesByAnalysisId(analysisId: string): Promise<VehicleWithPlates[]> {
    const vehicles = await db
      .select()
      .from(detectedVehicles)
      .where(eq(detectedVehicles.analysisId, analysisId));

    const vehiclesWithPlates: VehicleWithPlates[] = await Promise.all(
      vehicles.map(async (vehicle) => {
        const plates = await db
          .select()
          .from(licensePlates)
          .where(eq(licensePlates.vehicleId, vehicle.id));

        return {
          ...vehicle,
          plates,
        };
      })
    );

    return vehiclesWithPlates;
  }

  // License Plates
  async createLicensePlate(insertPlate: InsertLicensePlate): Promise<LicensePlate> {
    const [plate] = await db
      .insert(licensePlates)
      .values(insertPlate)
      .returning();
    return plate;
  }
}

export const storage = new DatabaseStorage();
