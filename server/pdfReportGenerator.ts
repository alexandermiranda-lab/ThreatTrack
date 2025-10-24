import PDFDocument from 'pdfkit';
import { AnalysisWithVehicles, VehicleWithPlates } from '@shared/schema';
import { ObjectStorageService } from './objectStorage';

interface FrequencyData {
  plate: string;
  count: number;
  threatLevel: 'High' | 'Medium' | 'Low';
  state?: string;
  timestamps: number[];
}

interface VehicleTypeStats {
  type: string;
  count: number;
}

interface TimelineData {
  timestamp: number;
  count: number;
}

export class PDFReportGenerator {
  private doc: PDFKit.PDFDocument;
  private pageNumber: number = 0;

  constructor() {
    this.doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      bufferPages: true
    });
  }

  async generateReport(analysis: AnalysisWithVehicles): Promise<PDFKit.PDFDocument> {
    // Initialize first page and add page number
    this.pageNumber = 1;
    this.addPageNumber(1);

    // Title Page
    this.addHeader();
    this.addTitle('Vehicle Threat Analysis Report');
    this.doc.moveDown(2);

    // Analysis Summary
    this.addSection('Analysis Summary');
    this.addAnalysisSummary(analysis);
    this.doc.moveDown(2);

    // Video Metadata (if available)
    if (this.hasMetadata(analysis)) {
      this.addSection('Video Metadata');
      this.addVideoMetadata(analysis);
      this.doc.moveDown(2);
    }

    // AI Analysis Report (if available)
    if (analysis.aiAnalysisReport) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
      this.addSection('AI Threat Analysis Report');
      this.addAIAnalysisReport(analysis.aiAnalysisReport);
      this.doc.moveDown(2);
    }

    // Threat Assessment Overview
    this.addSection('Threat Assessment Overview');
    const frequencyData = this.calculateFrequencyData(analysis.vehicles);
    this.addThreatOverview(frequencyData);
    this.doc.moveDown(2);

    // Temporal Analysis
    if (frequencyData.length > 0) {
      this.addSection('Temporal Pattern Analysis');
      this.addTemporalAnalysis(frequencyData, analysis.duration || 0);
      this.doc.moveDown(2);
    }

    // Vehicle Statistics
    this.addSection('Vehicle Detection Statistics');
    this.addVehicleStats(analysis.vehicles);
    this.doc.addPage();
    this.pageNumber++;
    this.addPageNumber(this.pageNumber);

    // Timeline Visualization
    if (analysis.vehicles.length > 0) {
      this.addSection('Detection Timeline');
      this.addTimelineChart(analysis.vehicles, analysis.duration || 0);
      this.doc.moveDown(2);
    }

    // License Plate Analysis
    this.addSection('License Plate Analysis');
    this.addLicensePlateTable(frequencyData);
    this.doc.moveDown(2);

    // Detected Vehicles Detail with Images
    if (analysis.vehicles.length > 0) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
      this.addSection('Detected Vehicles Detail');
      await this.addVehicleDetailsWithImages(analysis.vehicles);
    }

    // Recommendations
    this.doc.addPage();
    this.pageNumber++;
    this.addPageNumber(this.pageNumber);
    this.addSection('Threat Assessment & Recommendations');
    this.addRecommendations(frequencyData);

    // Don't call doc.end() here - let the caller do it after piping
    return this.doc;
  }

  private hasMetadata(analysis: AnalysisWithVehicles): boolean {
    return !!(analysis.latitude || analysis.longitude || analysis.locationName || 
              analysis.recordedAt || analysis.cameraSource || analysis.weatherConditions || 
              (analysis.tags && Array.isArray(analysis.tags) && analysis.tags.length > 0) || analysis.notes);
  }

  private addHeader() {
    this.doc
      .fontSize(10)
      .fillColor('#6B7280')
      .text('Vehicle Threat Analysis System', 50, 30, { align: 'right' })
      .text(`Generated: ${new Date().toLocaleString()}`, 50, 30, { align: 'left' })
      .moveDown();
  }

  private addTitle(title: string) {
    this.doc
      .fontSize(24)
      .fillColor('#1F2937')
      .font('Helvetica-Bold')
      .text(title, { align: 'center' })
      .font('Helvetica');
  }

  private addSection(title: string) {
    this.doc
      .fontSize(16)
      .fillColor('#3B82F6')
      .font('Helvetica-Bold')
      .text(title)
      .moveDown(0.5)
      .font('Helvetica');
  }

  private addAnalysisSummary(analysis: AnalysisWithVehicles) {
    const duration = analysis.duration ? `${Math.round(analysis.duration)} seconds` : 'Unknown';
    const uploadDate = new Date(analysis.uploadedAt).toLocaleString();
    const completedDate = analysis.completedAt ? new Date(analysis.completedAt).toLocaleString() : 'In Progress';
    
    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .text(`Video File: ${analysis.filename}`, { continued: false })
      .text(`Upload Date: ${uploadDate}`)
      .text(`Completed: ${completedDate}`)
      .text(`Video Duration: ${duration}`)
      .text(`Frames Analyzed: ${analysis.frameCount || 'N/A'}`)
      .text(`Total Vehicles Detected: ${analysis.vehicles.length}`)
      .text(`Unique License Plates: ${this.countUniquePlates(analysis.vehicles)}`)
      .text(`Status: ${analysis.status.toUpperCase()}`);
  }

  private addVideoMetadata(analysis: AnalysisWithVehicles) {
    this.doc.fontSize(11).fillColor('#374151');

    if (analysis.locationName || analysis.latitude) {
      this.doc.font('Helvetica-Bold').text('Location:', { continued: false }).font('Helvetica');
      if (analysis.locationName) {
        this.doc.text(`  ${analysis.locationName}`);
      }
      if (analysis.latitude && analysis.longitude) {
        this.doc.text(`  Coordinates: ${analysis.latitude.toFixed(6)}, ${analysis.longitude.toFixed(6)}`);
      }
      this.doc.moveDown(0.5);
    }

    if (analysis.recordedAt) {
      this.doc.font('Helvetica-Bold').text('Recording Date:', { continued: false }).font('Helvetica');
      this.doc.text(`  ${new Date(analysis.recordedAt).toLocaleString()}`);
      this.doc.moveDown(0.5);
    }

    if (analysis.cameraSource) {
      this.doc.font('Helvetica-Bold').text('Camera Source:', { continued: false }).font('Helvetica');
      this.doc.text(`  ${analysis.cameraSource}`);
      this.doc.moveDown(0.5);
    }

    if (analysis.weatherConditions) {
      this.doc.font('Helvetica-Bold').text('Weather Conditions:', { continued: false }).font('Helvetica');
      this.doc.text(`  ${analysis.weatherConditions}`);
      this.doc.moveDown(0.5);
    }

    if (analysis.tags && Array.isArray(analysis.tags) && analysis.tags.length > 0) {
      this.doc.font('Helvetica-Bold').text('Tags:', { continued: false }).font('Helvetica');
      this.doc.text(`  ${analysis.tags.join(', ')}`);
      this.doc.moveDown(0.5);
    }

    if (analysis.notes) {
      this.doc.font('Helvetica-Bold').text('Notes:', { continued: false }).font('Helvetica');
      this.doc.text(`  ${analysis.notes}`);
    }
  }

  private addAIAnalysisReport(report: string) {
    // Parse the AI report and format it nicely
    const lines = report.split('\n');
    let currentSection = '';
    
    this.doc.fontSize(10).fillColor('#374151');
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty lines but add spacing
      if (!trimmedLine) {
        this.doc.moveDown(0.3);
        continue;
      }
      
      // Check if we need a new page
      if (this.doc.y > 700) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
      }
      
      // Detect section headers (lines ending with colon or ALL CAPS headers)
      if (trimmedLine.match(/^[A-Z\s]{5,}:?$/) || trimmedLine.match(/^#{1,3}\s/)) {
        // Major section header
        const headerText = trimmedLine.replace(/^#+\s*/, '').replace(/:$/, '');
        this.doc
          .moveDown(0.5)
          .fontSize(12)
          .fillColor('#2563EB')
          .font('Helvetica-Bold')
          .text(headerText)
          .moveDown(0.3)
          .fontSize(10)
          .fillColor('#374151')
          .font('Helvetica');
        currentSection = headerText;
      } else if (trimmedLine.match(/^[A-Z][a-zA-Z\s]+:$/)) {
        // Sub-section header (Title Case with colon)
        this.doc
          .moveDown(0.3)
          .fontSize(11)
          .fillColor('#1F2937')
          .font('Helvetica-Bold')
          .text(trimmedLine.replace(/:$/, ''))
          .moveDown(0.2)
          .fontSize(10)
          .fillColor('#374151')
          .font('Helvetica');
      } else if (trimmedLine.match(/^[-•*]\s/)) {
        // Bullet point
        const bulletText = trimmedLine.replace(/^[-•*]\s/, '');
        this.doc
          .fillColor('#374151')
          .text('• ' + bulletText, { indent: 15 });
      } else if (trimmedLine.match(/^\d+\.\s/)) {
        // Numbered list
        this.doc
          .fillColor('#374151')
          .text(trimmedLine, { indent: 15 });
      } else {
        // Regular paragraph text
        this.doc
          .fillColor('#374151')
          .text(trimmedLine, { align: 'left' });
      }
    }
  }

  private addThreatOverview(frequencyData: FrequencyData[]) {
    const highThreat = frequencyData.filter(d => d.threatLevel === 'High').length;
    const mediumThreat = frequencyData.filter(d => d.threatLevel === 'Medium').length;
    const lowThreat = frequencyData.filter(d => d.threatLevel === 'Low').length;
    const totalThreats = highThreat + mediumThreat;

    this.doc
      .fontSize(11)
      .fillColor('#374151');

    if (totalThreats > 0) {
      this.doc
        .font('Helvetica-Bold')
        .fillColor('#DC2626')
        .text(`⚠ ${totalThreats} Potential Threat${totalThreats > 1 ? 's' : ''} Detected`, { continued: false })
        .font('Helvetica')
        .fillColor('#374151')
        .moveDown(0.5);
    }

    this.doc
      .text(`High Threat Vehicles: ${highThreat} (5+ appearances)`, { continued: false })
      .fillColor('#DC2626')
      .text('   • Requires immediate attention and investigation', { indent: 20 })
      .fillColor('#374151')
      .text(`Medium Threat Vehicles: ${mediumThreat} (3-4 appearances)`)
      .fillColor('#F59E0B')
      .text('   • Monitor for suspicious activity patterns', { indent: 20 })
      .fillColor('#374151')
      .text(`Low Threat Vehicles: ${lowThreat} (1-2 appearances)`)
      .fillColor('#10B981')
      .text('   • Standard traffic patterns - normal activity', { indent: 20 });
  }

  private addTemporalAnalysis(frequencyData: FrequencyData[], duration: number) {
    this.doc.fontSize(11).fillColor('#374151');

    const highThreats = frequencyData.filter(d => d.threatLevel === 'High');
    
    if (highThreats.length > 0) {
      this.doc.font('Helvetica-Bold').text('High Priority Vehicles:', { underline: true }).font('Helvetica');
      
      highThreats.slice(0, 5).forEach(threat => {
        const timeSpan = Math.max(...threat.timestamps) - Math.min(...threat.timestamps);
        const avgInterval = timeSpan / (threat.count - 1);
        
        this.doc.text(`\n${threat.plate} (${threat.state || 'Unknown State'}):`);
        this.doc.text(`  • Appearances: ${threat.count} times`);
        this.doc.text(`  • Time Span: ${Math.round(timeSpan)}s over ${Math.round(duration)}s video`);
        if (threat.count > 1) {
          this.doc.text(`  • Average Interval: ${Math.round(avgInterval)}s between detections`);
        }
        this.doc.text(`  • Pattern: ${this.analyzePattern(threat.timestamps, duration)}`);
      });
    } else {
      this.doc.text('No high-priority temporal patterns detected. All vehicles show normal traffic behavior.');
    }
  }

  private analyzePattern(timestamps: number[], duration: number): string {
    if (timestamps.length < 2) return 'Single detection';
    
    const intervals = [];
    for (let i = 1; i < timestamps.length; i++) {
      intervals.push(timestamps[i] - timestamps[i - 1]);
    }
    
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, val) => sum + Math.pow(val - avgInterval, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    
    if (stdDev < avgInterval * 0.3) {
      return 'Regular pattern - possible surveillance';
    } else if (timestamps[timestamps.length - 1] - timestamps[0] < duration * 0.3) {
      return 'Clustered appearances - loitering behavior';
    } else {
      return 'Irregular pattern - monitoring recommended';
    }
  }

  private addVehicleStats(vehicles: VehicleWithPlates[]) {
    const typeStats = this.calculateVehicleTypeStats(vehicles);
    const colorStats = this.calculateColorStats(vehicles);

    this.doc.fontSize(11).fillColor('#374151');
    
    // Vehicle Types
    this.doc.font('Helvetica-Bold').text('Vehicle Types:', { underline: true }).font('Helvetica');
    typeStats.forEach(stat => {
      this.doc.text(`  ${stat.type}: ${stat.count} (${Math.round((stat.count / vehicles.length) * 100)}%)`);
    });

    this.doc.moveDown();

    // Colors
    this.doc.font('Helvetica-Bold').text('Vehicle Colors:', { underline: true }).font('Helvetica');
    colorStats.forEach(stat => {
      this.doc.text(`  ${stat.type}: ${stat.count} (${Math.round((stat.count / vehicles.length) * 100)}%)`);
    });

    this.doc.moveDown();

    // Average Confidence
    const avgConfidence = vehicles.reduce((sum, v) => sum + (v.confidence || 0), 0) / vehicles.length;
    this.doc.font('Helvetica-Bold').text('Detection Quality:', { underline: true }).font('Helvetica');
    this.doc.text(`  Average Confidence: ${Math.round(avgConfidence * 100)}%`);
    this.doc.text(`  High Confidence Detections: ${vehicles.filter(v => (v.confidence || 0) > 0.8).length} (${Math.round((vehicles.filter(v => (v.confidence || 0) > 0.8).length / vehicles.length) * 100)}%)`);
  }

  private addTimelineChart(vehicles: VehicleWithPlates[], duration: number) {
    const chartWidth = 500;
    const chartHeight = 150;
    const startX = 50;
    const startY = this.doc.y;

    // Check if we need a new page
    if (startY + chartHeight + 50 > this.doc.page.height - 100) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
    }

    const chartStartY = this.doc.y;

    // Create timeline data (30-second buckets)
    const bucketSize = Math.max(1, Math.ceil(duration / 30));
    const buckets = Math.ceil(duration / bucketSize);
    const timelineData: TimelineData[] = [];

    for (let i = 0; i < buckets; i++) {
      const bucketStart = i * bucketSize;
      const bucketEnd = (i + 1) * bucketSize;
      const count = vehicles.filter(v => v.timestamp >= bucketStart && v.timestamp < bucketEnd).length;
      timelineData.push({ timestamp: bucketStart, count });
    }

    const maxCount = Math.max(...timelineData.map(d => d.count), 1);

    // Draw axes
    this.doc
      .strokeColor('#9CA3AF')
      .lineWidth(1)
      .moveTo(startX, chartStartY)
      .lineTo(startX, chartStartY + chartHeight)
      .lineTo(startX + chartWidth, chartStartY + chartHeight)
      .stroke();

    // Draw bars
    const barWidth = chartWidth / buckets;
    timelineData.forEach((data, i) => {
      const barHeight = (data.count / maxCount) * (chartHeight - 20);
      const x = startX + (i * barWidth);
      const y = chartStartY + chartHeight - barHeight;

      this.doc
        .fillColor('#3B82F6')
        .rect(x + 1, y, barWidth - 2, barHeight)
        .fill();
    });

    // Add labels
    this.doc
      .fontSize(9)
      .fillColor('#6B7280')
      .text('0s', startX - 10, chartStartY + chartHeight + 5)
      .text(`${Math.round(duration)}s`, startX + chartWidth - 20, chartStartY + chartHeight + 5)
      .text('Detections', startX - 45, chartStartY + chartHeight / 2, { width: 40, align: 'right' });

    this.doc.y = chartStartY + chartHeight + 30;
  }

  private addLicensePlateTable(frequencyData: FrequencyData[]) {
    if (frequencyData.length === 0) {
      this.doc.fontSize(11).fillColor('#6B7280').text('No license plates detected.');
      return;
    }

    this.doc.fontSize(10).fillColor('#374151');
    
    // Table Header
    const startY = this.doc.y;
    this.doc
      .font('Helvetica-Bold')
      .text('Plate Number', 50, startY, { width: 120, continued: true })
      .text('State', 170, startY, { width: 60, continued: true })
      .text('Count', 230, startY, { width: 60, continued: true })
      .text('Threat', 290, startY, { width: 80, continued: true })
      .text('Pattern', 370, startY, { width: 180 })
      .font('Helvetica');

    this.doc.moveDown(0.5);
    this.doc.moveTo(50, this.doc.y).lineTo(550, this.doc.y).stroke();
    this.doc.moveDown(0.5);

    // Table Rows
    frequencyData.forEach((data, idx) => {
      // Check if we need a new page
      if (this.doc.y > 700) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
        this.doc.y = 50;
      }

      const threatColor = data.threatLevel === 'High' ? '#DC2626' : 
                         data.threatLevel === 'Medium' ? '#F59E0B' : '#10B981';
      
      const pattern = this.analyzePattern(data.timestamps, Math.max(...data.timestamps));

      this.doc
        .fillColor('#374151')
        .text(data.plate, 50, this.doc.y, { width: 120, continued: true })
        .text(data.state || 'N/A', 170, this.doc.y, { width: 60, continued: true })
        .text(data.count.toString(), 230, this.doc.y, { width: 60, continued: true })
        .fillColor(threatColor)
        .text(data.threatLevel, 290, this.doc.y, { width: 80, continued: true })
        .fillColor('#6B7280')
        .fontSize(8)
        .text(pattern, 370, this.doc.y, { width: 180 })
        .fontSize(10);

      this.doc.moveDown(0.4);
    });
  }

  private async addVehicleDetailsWithImages(vehicles: VehicleWithPlates[]) {
    this.doc.fontSize(10).fillColor('#374151');

    const vehiclesToShow = vehicles.slice(0, 30);
    const objectStorageService = new ObjectStorageService();
    
    for (let idx = 0; idx < vehiclesToShow.length; idx++) {
      const vehicle = vehiclesToShow[idx];
      
      // Check if we need a new page
      if (this.doc.y > 600) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
      }

      this.doc.moveDown(0.5);
      const vehicleStartY = this.doc.y;

      // Vehicle header
      this.doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(`Vehicle #${idx + 1}`, { underline: true })
        .font('Helvetica')
        .fontSize(10);

      // Try to add thumbnail if available
      let imageAdded = false;
      if (vehicle.thumbnailUrl) {
        try {
          const file = await objectStorageService.getObjectEntityFile(vehicle.thumbnailUrl);
          const [buffer] = await file.download();
          
          if (buffer) {
            const imageX = 400;
            const imageY = vehicleStartY;
            const imageWidth = 140;
            const imageHeight = 105;

            this.doc.image(buffer, imageX, imageY, {
              width: imageWidth,
              height: imageHeight,
              align: 'right'
            });
            imageAdded = true;
          }
        } catch (error) {
          console.error(`Failed to load thumbnail for vehicle ${vehicle.id}:`, error);
        }
      }

      // Vehicle details
      this.doc
        .text(`Type: ${vehicle.vehicleType || 'Unknown'}`)
        .text(`Model: ${vehicle.vehicleModel || 'Unknown'}`)
        .text(`Color: ${vehicle.color || 'Unknown'}`)
        .text(`Confidence: ${Math.round((vehicle.confidence || 0) * 100)}%`)
        .text(`Timestamp: ${Math.round(vehicle.timestamp)}s (Frame ${vehicle.frameNumber})`);

      if (vehicle.plates && vehicle.plates.length > 0) {
        this.doc.text(`License Plates:`);
        vehicle.plates.forEach(plate => {
          this.doc.text(`  • ${plate.plateNumber} ${plate.state ? `(${plate.state})` : ''} - ${Math.round((plate.confidence || 0) * 100)}% confidence`);
        });
      }

      // Add some space after image if one was added
      if (imageAdded && this.doc.y < vehicleStartY + 110) {
        this.doc.y = vehicleStartY + 115;
      }

      this.doc.moveDown(0.5);
    }

    if (vehicles.length > 30) {
      this.doc.fontSize(9).fillColor('#6B7280')
        .text(`... and ${vehicles.length - 30} more vehicles (see full data in online dashboard)`);
    }
  }

  private addRecommendations(frequencyData: FrequencyData[]) {
    const highThreats = frequencyData.filter(d => d.threatLevel === 'High');
    const mediumThreats = frequencyData.filter(d => d.threatLevel === 'Medium');

    this.doc.fontSize(11).fillColor('#374151');

    if (highThreats.length > 0) {
      this.doc
        .font('Helvetica-Bold')
        .fillColor('#DC2626')
        .text('⚠ IMMEDIATE ACTIONS REQUIRED:', { underline: true })
        .font('Helvetica')
        .fillColor('#374151')
        .moveDown(0.3);

      this.doc.text('1. Review high-threat vehicles for known suspects or persons of interest');
      this.doc.text('2. Cross-reference license plates with law enforcement databases');
      this.doc.text('3. Examine surveillance footage for suspicious behavior patterns');
      this.doc.text('4. Consider enhancing security measures in the monitored area');
      this.doc.text('5. Document all findings for potential investigation');
      this.doc.moveDown();
    }

    if (mediumThreats.length > 0) {
      this.doc
        .font('Helvetica-Bold')
        .fillColor('#F59E0B')
        .text('⚡ RECOMMENDED MONITORING:', { underline: true })
        .font('Helvetica')
        .fillColor('#374151')
        .moveDown(0.3);

      this.doc.text('1. Continue monitoring medium-threat vehicles in future footage');
      this.doc.text('2. Compare with historical data for pattern recognition');
      this.doc.text('3. Note any correlation with specific times or events');
      this.doc.moveDown();
    }

    this.doc
      .font('Helvetica-Bold')
      .fillColor('#3B82F6')
      .text('GENERAL RECOMMENDATIONS:', { underline: true })
      .font('Helvetica')
      .fillColor('#374151')
      .moveDown(0.3);

    this.doc.text('• Maintain regular surveillance analysis schedule');
    this.doc.text('• Archive this report for future reference and comparison');
    this.doc.text('• Update vehicle labeling system with new classifications');
    this.doc.text('• Share relevant findings with authorized personnel');
    this.doc.text('• Consider upgrading camera systems for better plate recognition');
  }

  private addPageNumber(pageNum: number) {
    // Save current position and state
    const currentY = this.doc.y;
    
    // Add page number at bottom without triggering new page
    const bottom = this.doc.page.height - 50;
    this.doc
      .save()
      .fontSize(9)
      .fillColor('#6B7280')
      .text(
        `Page ${pageNum}`,
        50,
        bottom,
        { align: 'center', width: this.doc.page.width - 100, lineBreak: false }
      )
      .restore();
    
    // Restore Y position
    this.doc.y = currentY;
  }

  private calculateFrequencyData(vehicles: VehicleWithPlates[]): FrequencyData[] {
    const plateMap = new Map<string, { count: number; state?: string; timestamps: number[] }>();

    vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        const existing = plateMap.get(plate.plateNumber);
        if (existing) {
          existing.count++;
          existing.timestamps.push(vehicle.timestamp);
        } else {
          plateMap.set(plate.plateNumber, { 
            count: 1, 
            state: plate.state || undefined,
            timestamps: [vehicle.timestamp]
          });
        }
      });
    });

    return Array.from(plateMap.entries())
      .map(([plate, data]) => ({
        plate,
        count: data.count,
        state: data.state,
        timestamps: data.timestamps.sort((a, b) => a - b),
        threatLevel: this.calculateThreatLevel(data.count)
      }))
      .sort((a, b) => b.count - a.count);
  }

  private calculateThreatLevel(count: number): 'High' | 'Medium' | 'Low' {
    if (count >= 5) return 'High';
    if (count >= 3) return 'Medium';
    return 'Low';
  }

  private calculateVehicleTypeStats(vehicles: VehicleWithPlates[]): VehicleTypeStats[] {
    const typeMap = new Map<string, number>();

    vehicles.forEach(vehicle => {
      const type = vehicle.vehicleType || 'Unknown';
      typeMap.set(type, (typeMap.get(type) || 0) + 1);
    });

    return Array.from(typeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  }

  private calculateColorStats(vehicles: VehicleWithPlates[]): VehicleTypeStats[] {
    const colorMap = new Map<string, number>();

    vehicles.forEach(vehicle => {
      const color = vehicle.color || 'Unknown';
      colorMap.set(color, (colorMap.get(color) || 0) + 1);
    });

    return Array.from(colorMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  }

  private countUniquePlates(vehicles: VehicleWithPlates[]): number {
    const uniquePlates = new Set<string>();
    vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        uniquePlates.add(plate.plateNumber);
      });
    });
    return uniquePlates.size;
  }
}
