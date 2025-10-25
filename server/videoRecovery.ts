import { storage } from "./storage";

/**
 * Check for stuck videos on server startup and mark them as failed
 * Videos stuck in "processing" state mean the server crashed/restarted during processing
 */
export async function recoverStuckVideos() {
  try {
    console.log("[VideoRecovery] Checking for stuck video analyses...");
    
    // Get all analyses stuck in processing state
    const stuckAnalyses = await storage.getStuckVideoAnalyses();
    
    if (stuckAnalyses.length === 0) {
      console.log("[VideoRecovery] No stuck videos found");
      return;
    }
    
    console.log(`[VideoRecovery] Found ${stuckAnalyses.length} stuck video(s), marking as failed`);
    
    // Mark all stuck videos as failed
    for (const analysis of stuckAnalyses) {
      await storage.updateVideoAnalysisStatus(analysis.id, "failed", analysis.progress);
      console.log(`[VideoRecovery] Marked analysis ${analysis.id} as failed (was stuck at ${analysis.progress}%)`);
    }
    
    console.log("[VideoRecovery] Recovery complete");
  } catch (error) {
    console.error("[VideoRecovery] Failed to recover stuck videos:", error);
  }
}
