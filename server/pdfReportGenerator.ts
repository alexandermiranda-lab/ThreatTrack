import PDFDocument from 'pdfkit';
import { AnalysisWithVehicles, VehicleWithPlates } from '@shared/schema';

interface FrequencyData {
  plate: string;
  count: number;
  threatLevel: 'High' | 'Medium' | 'Low';
  state?: string;
}

interface VehicleTypeStats {
  type: string;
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

    // Threat Assessment Overview
    this.addSection('Threat Assessment Overview');
    const frequencyData = this.calculateFrequencyData(analysis.vehicles);
    this.addThreatOverview(frequencyData);
    this.doc.moveDown(2);

    // Vehicle Statistics
    this.addSection('Vehicle Detection Statistics');
    this.addVehicleStats(analysis.vehicles);
    this.doc.addPage();
    this.pageNumber++;
    this.addPageNumber(this.pageNumber);

    // License Plate Analysis
    this.addSection('License Plate Analysis');
    this.addLicensePlateTable(frequencyData);
    this.doc.moveDown(2);

    // Detected Vehicles Detail
    if (analysis.vehicles.length > 0) {
      this.addSection('Detected Vehicles Detail');
      this.addVehicleDetails(analysis.vehicles);
    }

    // Don't call doc.end() here - let the caller do it after piping
    return this.doc;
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
      .text(`Status: ${analysis.status.toUpperCase()}`);
  }

  private addThreatOverview(frequencyData: FrequencyData[]) {
    const highThreat = frequencyData.filter(d => d.threatLevel === 'High').length;
    const mediumThreat = frequencyData.filter(d => d.threatLevel === 'Medium').length;
    const lowThreat = frequencyData.filter(d => d.threatLevel === 'Low').length;

    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .text(`High Threat Vehicles: ${highThreat} (5+ appearances)`, { continued: false })
      .fillColor('#DC2626')
      .text('   • Requires immediate attention', { indent: 20 })
      .fillColor('#374151')
      .text(`Medium Threat Vehicles: ${mediumThreat} (3-4 appearances)`)
      .fillColor('#F59E0B')
      .text('   • Monitor for suspicious activity', { indent: 20 })
      .fillColor('#374151')
      .text(`Low Threat Vehicles: ${lowThreat} (1-2 appearances)`)
      .fillColor('#10B981')
      .text('   • Standard traffic patterns', { indent: 20 });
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
      .text('Plate Number', 50, startY, { width: 150, continued: true })
      .text('State', 200, startY, { width: 80, continued: true })
      .text('Appearances', 280, startY, { width: 100, continued: true })
      .text('Threat Level', 380, startY, { width: 150 })
      .font('Helvetica');

    this.doc.moveDown(0.5);
    this.doc.moveTo(50, this.doc.y).lineTo(550, this.doc.y).stroke();
    this.doc.moveDown(0.5);

    // Table Rows
    frequencyData.slice(0, 30).forEach((data, idx) => {
      const y = this.doc.y;
      
      // Check if we need a new page
      if (y > 700) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
        this.doc.y = 50;
      }

      const threatColor = data.threatLevel === 'High' ? '#DC2626' : 
                         data.threatLevel === 'Medium' ? '#F59E0B' : '#10B981';

      this.doc
        .fillColor('#374151')
        .text(data.plate, 50, this.doc.y, { width: 150, continued: true })
        .text(data.state || 'Unknown', 200, this.doc.y, { width: 80, continued: true })
        .text(data.count.toString(), 280, this.doc.y, { width: 100, continued: true })
        .fillColor(threatColor)
        .text(data.threatLevel, 380, this.doc.y, { width: 150 });

      this.doc.moveDown(0.3);
    });

    if (frequencyData.length > 30) {
      this.doc.moveDown().fontSize(9).fillColor('#6B7280')
        .text(`... and ${frequencyData.length - 30} more plates (see full data in dashboard)`);
    }
  }

  private addVehicleDetails(vehicles: VehicleWithPlates[]) {
    this.doc.fontSize(10).fillColor('#374151');

    const limitedVehicles = vehicles.slice(0, 20);
    
    limitedVehicles.forEach((vehicle, idx) => {
      if (this.doc.y > 650) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
      }

      this.doc.moveDown(0.5);
      this.doc
        .font('Helvetica-Bold')
        .text(`Vehicle #${idx + 1}`, { underline: true })
        .font('Helvetica')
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

      this.doc.moveDown(0.5);
    });

    if (vehicles.length > 20) {
      this.doc.fontSize(9).fillColor('#6B7280')
        .text(`... and ${vehicles.length - 20} more vehicles (see full data in dashboard)`);
    }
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
    const plateMap = new Map<string, { count: number; state?: string }>();

    vehicles.forEach(vehicle => {
      vehicle.plates?.forEach(plate => {
        const existing = plateMap.get(plate.plateNumber);
        if (existing) {
          existing.count++;
        } else {
          plateMap.set(plate.plateNumber, { count: 1, state: plate.state || undefined });
        }
      });
    });

    return Array.from(plateMap.entries())
      .map(([plate, data]) => ({
        plate,
        count: data.count,
        state: data.state,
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
}
