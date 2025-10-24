import OpenAI from 'openai';
import type { AnalysisWithVehicles, VehicleWithPlates } from '@shared/schema';

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface ThreatAssessment {
  threatLevel: 'Critical' | 'High' | 'Medium' | 'Low' | 'None';
  confidence: number; // 0.0-1.0
  reasoning: string;
}

interface VehicleAnalysis {
  plateNumber: string;
  appearances: number;
  threatAssessment: ThreatAssessment;
  timelineAnalysis: string;
  specificFrames: string[];
  behaviorPattern: string;
}

interface ComprehensiveReport {
  executiveSummary: string;
  overallThreatLevel: 'Critical' | 'High' | 'Medium' | 'Low' | 'None';
  overallConfidence: number;
  vehicleAnalyses: VehicleAnalysis[];
  temporalPatterns: string;
  recommendations: string[];
  keyFindings: string[];
}

/**
 * AI Analysis Agent - Generates comprehensive threat analysis reports
 */
export class AIAnalysisAgent {
  /**
   * Generate a comprehensive analysis report for a completed video analysis
   */
  async generateComprehensiveReport(analysis: AnalysisWithVehicles): Promise<string> {
    try {
      // Prepare analysis data for the AI
      const analysisData = this.prepareAnalysisData(analysis);
      
      // Call OpenAI to generate the report
      const report = await this.callAnalysisAgent(analysis, analysisData);
      
      return report;
    } catch (error) {
      console.error('Error generating AI analysis report:', error);
      throw error;
    }
  }

  /**
   * Prepare analysis data in a structured format for the AI
   */
  private prepareAnalysisData(analysis: AnalysisWithVehicles) {
    // Group vehicles by license plate
    const plateMap = new Map<string, VehicleWithPlates[]>();
    
    analysis.vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        if (!plateMap.has(plate.plateNumber)) {
          plateMap.set(plate.plateNumber, []);
        }
        plateMap.get(plate.plateNumber)!.push(vehicle);
      });
    });

    // Calculate frequency and temporal data
    const vehicleFrequencies = Array.from(plateMap.entries()).map(([plate, vehicles]) => {
      const timestamps = vehicles.map(v => v.timestamp).sort((a, b) => a - b);
      const frames = vehicles.map(v => v.frameNumber).sort((a, b) => a - b);
      
      return {
        plateNumber: plate,
        state: vehicles[0].plates?.[0]?.state || 'Unknown',
        appearances: vehicles.length,
        vehicleType: vehicles[0].vehicleType || 'Unknown',
        vehicleModel: vehicles[0].vehicleModel || 'Unknown',
        color: vehicles[0].color || 'Unknown',
        avgConfidence: vehicles.reduce((sum, v) => sum + (v.confidence || 0), 0) / vehicles.length,
        timestamps,
        frames,
        timeSpan: timestamps.length > 1 ? timestamps[timestamps.length - 1] - timestamps[0] : 0,
        averageInterval: timestamps.length > 1 
          ? (timestamps[timestamps.length - 1] - timestamps[0]) / (timestamps.length - 1)
          : 0,
      };
    });

    return {
      filename: analysis.filename,
      duration: analysis.duration || 0,
      frameCount: analysis.frameCount || 0,
      totalVehicles: analysis.vehicles.length,
      uniquePlates: vehicleFrequencies.length,
      vehicleFrequencies: vehicleFrequencies.sort((a, b) => b.appearances - a.appearances),
      metadata: {
        location: analysis.locationName || 'Unknown location',
        recordedAt: analysis.recordedAt ? new Date(analysis.recordedAt).toLocaleString() : 'Unknown',
        cameraSource: analysis.cameraSource || 'Unknown camera',
        weatherConditions: analysis.weatherConditions || 'Unknown',
      },
    };
  }

  /**
   * Call OpenAI to generate the comprehensive analysis
   */
  private async callAnalysisAgent(analysis: AnalysisWithVehicles, data: any): Promise<string> {
    const systemPrompt = `You are an expert counter-surveillance analyst specializing in vehicle threat assessment. Your role is to analyze surveillance footage data and generate clear, actionable intelligence reports.

Your analysis should:
1. Assess threat levels with confidence scores (0.0-1.0)
2. Reference specific frames and timestamps
3. Identify behavioral patterns (surveillance, loitering, normal traffic)
4. Be concise yet comprehensive
5. Provide actionable recommendations
6. Use professional intelligence language

Threat Level Criteria:
- CRITICAL (5+ appearances): Sustained surveillance, immediate action required
- HIGH (3-4 appearances): Potential surveillance, enhanced monitoring recommended
- MEDIUM (2 appearances): Possible pattern, continued observation
- LOW (1 appearance): Normal traffic, no immediate concern

Confidence Levels:
- HIGH (0.8-1.0): Clear patterns, consistent detections
- MEDIUM (0.5-0.79): Some uncertainty, additional verification recommended
- LOW (0.0-0.49): Significant uncertainty, treat with caution`;

    const userPrompt = `Analyze the following surveillance video data and generate a comprehensive threat assessment report.

VIDEO INFORMATION:
- Filename: ${data.filename}
- Duration: ${Math.round(data.duration)}s
- Frames Analyzed: ${data.frameCount}
- Total Vehicles Detected: ${data.totalVehicles}
- Unique License Plates: ${data.uniquePlates}

METADATA:
- Location: ${data.metadata.location}
- Recorded: ${data.metadata.recordedAt}
- Camera: ${data.metadata.cameraSource}
- Weather: ${data.metadata.weatherConditions}

VEHICLE DETECTIONS:
${data.vehicleFrequencies.map((v: any, idx: number) => `
${idx + 1}. License Plate: ${v.plateNumber} (${v.state})
   - Appearances: ${v.appearances}
   - Vehicle: ${v.color} ${v.vehicleType}${v.vehicleModel !== 'Unknown' ? ` (${v.vehicleModel})` : ''}
   - Detection Confidence: ${Math.round(v.avgConfidence * 100)}%
   - Timeline: ${v.timestamps.map((t: number) => `${Math.round(t)}s (frame ${v.frames[v.timestamps.indexOf(t)]})`).join(', ')}
   - Time Span: ${Math.round(v.timeSpan)}s over ${Math.round(data.duration)}s video
   ${v.appearances > 1 ? `- Average Interval: ${Math.round(v.averageInterval)}s between detections` : ''}
`).join('\n')}

Generate a comprehensive report with the following structure:

# EXECUTIVE SUMMARY
[2-3 sentences summarizing the overall assessment and key findings]

# THREAT ASSESSMENT
Overall Threat Level: [Critical/High/Medium/Low/None]
Confidence: [0.0-1.0]

## HIGH-PRIORITY VEHICLES
[For each vehicle with 3+ appearances, provide:]
- **Plate ${v.plateNumber} (${v.state})**
  - Threat Level: [Critical/High/Medium/Low]
  - Confidence: [0.0-1.0]
  - Appearances: X times
  - Timeline: Detected at [specific times and frames]
  - Pattern: [surveillance/loitering/irregular/normal traffic]
  - Assessment: [1-2 sentences explaining why this vehicle is flagged]

# TEMPORAL ANALYSIS
[Analyze patterns across the video timeline - clusters, regular intervals, etc.]

# KEY FINDINGS
- [Bullet point 1]
- [Bullet point 2]
- [Bullet point 3]

# RECOMMENDATIONS
## IMMEDIATE ACTIONS
- [Action 1 for high-priority threats]
- [Action 2]

## MONITORING
- [Ongoing monitoring recommendations]

## GENERAL
- [General security recommendations]

Be specific with frame numbers and timestamps. Be clear and decisive in your assessments.`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3, // Lower temperature for more focused, consistent analysis
      max_tokens: 3000,
    });

    const report = response.choices[0]?.message?.content || '';
    
    if (!report) {
      throw new Error('Failed to generate AI analysis report');
    }

    return report;
  }

  /**
   * Generate a quick summary for preview (faster, less detailed)
   */
  async generateQuickSummary(analysis: AnalysisWithVehicles): Promise<string> {
    try {
      const data = this.prepareAnalysisData(analysis);
      
      const highFrequencyVehicles = data.vehicleFrequencies.filter((v: any) => v.appearances >= 3);
      const threatCount = highFrequencyVehicles.length;
      
      if (threatCount === 0) {
        return `Analysis Complete: ${data.totalVehicles} vehicles detected, ${data.uniquePlates} unique plates. No high-frequency threats identified. All vehicles show normal traffic patterns.`;
      }
      
      return `⚠ Threat Analysis: ${threatCount} potential threat vehicle${threatCount > 1 ? 's' : ''} detected with 3+ appearances. ${data.uniquePlates} unique plates total. Recommend immediate review of high-priority vehicles.`;
    } catch (error) {
      console.error('Error generating quick summary:', error);
      return `Analysis complete: ${analysis.vehicles.length} vehicles detected.`;
    }
  }
}

// Export singleton instance
export const aiAnalysisAgent = new AIAnalysisAgent();
