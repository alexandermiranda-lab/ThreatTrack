import { db } from "./db";
import { systemSettings } from "@shared/schema";
import { eq } from "drizzle-orm";

/**
 * Default video processing optimization settings
 */
export const DEFAULT_VIDEO_SETTINGS = {
  frameExtractionInterval: 2, // seconds between frames (default: 2)
  maxFrames: 30, // maximum frames to extract (default: 30)
  frameSamplingRate: 1, // analyze every Nth frame (1 = all frames, 2 = every other frame)
  enableBatchAnalysis: false, // batch multiple frames per AI call (future feature)
  batchSize: 3, // frames per batch when batching enabled
  priorityProcessingEnabled: false, // priority queue for premium users
};

/**
 * Seed default video processing settings
 */
export async function seedVideoProcessingSettings() {
  console.log('[VideoSettings] Seeding video processing optimization settings...');
  
  try {
    // Check if settings already exist
    const existing = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.settingKey, 'video_processing_optimization'));
    
    if (existing.length > 0) {
      console.log('[VideoSettings] Settings already exist, skipping seed');
      return;
    }

    // Insert default settings
    await db.insert(systemSettings).values({
      settingKey: 'video_processing_optimization',
      settingValue: DEFAULT_VIDEO_SETTINGS,
      description: 'Video processing optimization configuration (frame sampling, batch analysis, etc.)',
      category: 'video_processing',
    });

    console.log('[VideoSettings] Video processing settings seeded successfully');
  } catch (error) {
    console.error('[VideoSettings] Error seeding settings:', error);
    throw error;
  }
}

/**
 * Get current video processing settings from database
 */
export async function getVideoProcessingSettings() {
  try {
    const result = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.settingKey, 'video_processing_optimization'))
      .limit(1);
    
    if (result.length === 0) {
      console.warn('[VideoSettings] No settings found, using defaults');
      return DEFAULT_VIDEO_SETTINGS;
    }

    return result[0].settingValue as typeof DEFAULT_VIDEO_SETTINGS;
  } catch (error) {
    console.error('[VideoSettings] Error loading settings:', error);
    return DEFAULT_VIDEO_SETTINGS;
  }
}

/**
 * Update video processing settings
 */
export async function updateVideoProcessingSettings(
  settings: Partial<typeof DEFAULT_VIDEO_SETTINGS>,
  updatedBy?: string
) {
  try {
    const current = await getVideoProcessingSettings();
    const updated = { ...current, ...settings };

    const result = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.settingKey, 'video_processing_optimization'))
      .limit(1);

    if (result.length === 0) {
      // Create if doesn't exist
      await db.insert(systemSettings).values({
        settingKey: 'video_processing_optimization',
        settingValue: updated,
        description: 'Video processing optimization configuration (frame sampling, batch analysis, etc.)',
        category: 'video_processing',
        updatedBy,
      });
    } else {
      // Update existing
      await db
        .update(systemSettings)
        .set({
          settingValue: updated,
          updatedBy,
          updatedAt: new Date(),
        })
        .where(eq(systemSettings.settingKey, 'video_processing_optimization'));
    }

    console.log('[VideoSettings] Settings updated successfully:', updated);
    return updated;
  } catch (error) {
    console.error('[VideoSettings] Error updating settings:', error);
    throw error;
  }
}
