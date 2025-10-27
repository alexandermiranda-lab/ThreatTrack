import PDFDocument from 'pdfkit';
import { CrossAnalysisCorrelation, VideoAnalysis } from '@shared/schema';

interface CorrelationReportData {
  investigation: {
    id: string;
    title: string;
    description: string | null;
    createdAt: Date;
  };
  correlations: (CrossAnalysisCorrelation & {
    analyses: VideoAnalysis[];
  })[];
  totalAnalyses: number;
}

export class CorrelationPDFReportGenerator {
  private doc: PDFKit.PDFDocument;
  private pageNumber: number = 0;

  constructor() {
    this.doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      bufferPages: true,
      autoFirstPage: true
    });
  }

  generateReport(data: CorrelationReportData): PDFKit.PDFDocument {
    // Initialize first page
    this.pageNumber = 1;
    this.addPageNumber(1);

    // Title Page
    this.addHeader();
    this.addTitle('Multi-Video Correlation Analysis Report');
    this.doc.moveDown(2);

    // Investigation Summary
    this.addSection('Investigation Summary');
    this.addInvestigationSummary(data);
    this.doc.moveDown(2);

    // Correlation Overview
    this.addSection('Correlation Overview');
    this.addCorrelationOverview(data.correlations);
    this.doc.moveDown(2);

    // Detailed Correlations
    if (data.correlations.length > 0) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
      this.addSection('Detailed Correlation Analysis');
      this.addDetailedCorrelations(data.correlations);
    }

    // Timeline Analysis
    if (data.correlations.length > 0) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
      this.addSection('Timeline Analysis');
      this.addTimelineAnalysis(data.correlations);
    }

    // Location Analysis
    const hasLocations = data.correlations.some(c => c.locations && Array.isArray(c.locations) && c.locations.length > 0);
    if (hasLocations) {
      this.doc.addPage();
      this.pageNumber++;
      this.addPageNumber(this.pageNumber);
      this.addSection('Location Pattern Analysis');
      this.addLocationAnalysis(data.correlations);
    }

    // Threat Assessment Summary
    this.doc.addPage();
    this.pageNumber++;
    this.addPageNumber(this.pageNumber);
    this.addSection('Threat Assessment Summary');
    this.addThreatSummary(data.correlations);

    // Finalize the document to make it ready for streaming
    // Note: We don't call doc.end() here because the route needs to pipe it first
    
    return this.doc;
  }

  private addHeader() {
    this.doc
      .fontSize(10)
      .fillColor('#6B7280')
      .text('Counter-Intelligence Analysis System', 50, 30, { align: 'right' })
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

  private addInvestigationSummary(data: CorrelationReportData) {
    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .text(`Investigation: ${data.investigation.title}`, { continued: false });
    
    if (data.investigation.description) {
      this.doc.text(`Description: ${data.investigation.description}`);
    }
    
    this.doc
      .text(`Created: ${new Date(data.investigation.createdAt).toLocaleString()}`)
      .text(`Total Video Analyses: ${data.totalAnalyses}`)
      .text(`Correlations Found: ${data.correlations.length}`)
      .text(`Report Generated: ${new Date().toLocaleString()}`);
  }

  private addCorrelationOverview(correlations: any[]) {
    if (correlations.length === 0) {
      this.doc
        .fontSize(11)
        .fillColor('#6B7280')
        .text('No correlations found across the analyzed videos.');
      return;
    }

    const exactMatches = correlations.filter(c => c.matchType === 'exact_plate').length;
    const similarMatches = correlations.filter(c => c.matchType === 'similar_vehicle').length;
    const temporalMatches = correlations.filter(c => c.matchType === 'temporal_pattern').length;
    const spatialMatches = correlations.filter(c => c.matchType === 'spatial_cluster').length;

    const escalatingThreats = correlations.filter(c => c.threatEscalation).length;
    const uniquePlates = new Set(correlations.map(c => c.licensePlate).filter(Boolean)).size;

    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .font('Helvetica-Bold')
      .text('Match Type Distribution:', { continued: false })
      .font('Helvetica')
      .text(`  • Exact License Plate Matches: ${exactMatches}`)
      .text(`  • Similar Vehicle Matches: ${similarMatches}`)
      .text(`  • Temporal Pattern Matches: ${temporalMatches}`)
      .text(`  • Spatial Cluster Matches: ${spatialMatches}`)
      .moveDown(0.5)
      .font('Helvetica-Bold')
      .text('Threat Indicators:', { continued: false })
      .font('Helvetica')
      .text(`  • Escalating Threats: ${escalatingThreats}`)
      .text(`  • Unique License Plates Tracked: ${uniquePlates}`)
      .text(`  • Total Cross-Analysis Appearances: ${correlations.reduce((sum, c) => sum + c.appearances, 0)}`);
  }

  private addDetailedCorrelations(correlations: any[]) {
    correlations.forEach((correlation, index) => {
      // Check if we need a new page
      if (this.doc.y > 650) {
        this.doc.addPage();
        this.pageNumber++;
        this.addPageNumber(this.pageNumber);
      }

      this.doc
        .fontSize(13)
        .fillColor('#1F2937')
        .font('Helvetica-Bold')
        .text(`Correlation ${index + 1}${correlation.licensePlate ? `: ${correlation.licensePlate}` : ''}`)
        .moveDown(0.3)
        .font('Helvetica');

      // Vehicle Information
      this.doc
        .fontSize(11)
        .fillColor('#374151')
        .text(`Vehicle Description: ${correlation.vehicleDescription}`);

      if (correlation.licensePlate) {
        this.doc.text(`License Plate: ${correlation.licensePlate}`);
      }

      this.doc
        .text(`Match Type: ${correlation.matchType.replace('_', ' ').toUpperCase()}`)
        .text(`Appearances: ${correlation.appearances} times across ${(correlation.analysisIds as string[]).length} video analyses`)
        .text(`Confidence Score: ${(correlation.confidence * 100).toFixed(1)}%`);

      if (correlation.maxThreatLevel) {
        this.doc.text(`Maximum Threat Level: ${correlation.maxThreatLevel.toUpperCase()}`);
      }

      if (correlation.threatEscalation) {
        this.doc
          .fillColor('#DC2626')
          .text('⚠️ THREAT ESCALATION DETECTED', { continued: false })
          .fillColor('#374151');
      }

      // Temporal Information
      if (correlation.firstSeenAt || correlation.lastSeenAt) {
        this.doc.moveDown(0.3).font('Helvetica-Bold').text('Temporal Analysis:', { continued: false }).font('Helvetica');
        
        if (correlation.firstSeenAt) {
          this.doc.text(`  First Seen: ${new Date(correlation.firstSeenAt).toLocaleString()}`);
        }
        if (correlation.lastSeenAt) {
          this.doc.text(`  Last Seen: ${new Date(correlation.lastSeenAt).toLocaleString()}`);
        }
        if (correlation.timeSpan !== null && correlation.timeSpan !== undefined) {
          const hours = Math.floor(correlation.timeSpan / 3600);
          const minutes = Math.floor((correlation.timeSpan % 3600) / 60);
          this.doc.text(`  Time Span: ${hours}h ${minutes}m`);
        }
        if (correlation.threatPattern) {
          this.doc.text(`  Threat Pattern: ${correlation.threatPattern}`);
        }
      }

      // Location Information
      if (correlation.locations && Array.isArray(correlation.locations) && correlation.locations.length > 0) {
        this.doc.moveDown(0.3).font('Helvetica-Bold').text('Locations:', { continued: false }).font('Helvetica');
        (correlation.locations as string[]).forEach((location, idx) => {
          this.doc.text(`  ${idx + 1}. ${location}`);
        });
      }

      if (correlation.estimatedRoute) {
        this.doc.text(`Estimated Route: ${correlation.estimatedRoute}`);
      }

      // Video Analysis Details
      if (correlation.analyses && correlation.analyses.length > 0) {
        this.doc.moveDown(0.3).font('Helvetica-Bold').text('Associated Video Analyses:', { continued: false }).font('Helvetica');
        
        correlation.analyses.forEach((analysis: VideoAnalysis, idx: number) => {
          this.doc.text(`  ${idx + 1}. ${analysis.filename}`);
          
          if (analysis.recordedAt) {
            this.doc.text(`     Recorded: ${new Date(analysis.recordedAt).toLocaleString()}`);
          }
          
          if (analysis.locationName) {
            this.doc.text(`     Location: ${analysis.locationName}`);
          }
          
          if (analysis.cameraSource) {
            this.doc.text(`     Camera: ${analysis.cameraSource}`);
          }
          
          if (analysis.weatherConditions) {
            this.doc.text(`     Weather: ${analysis.weatherConditions}`);
          }
        });
      }

      if (correlation.notes) {
        this.doc.moveDown(0.3).font('Helvetica-Bold').text('Notes:', { continued: false }).font('Helvetica');
        this.doc.text(correlation.notes);
      }

      // Add separator
      this.doc.moveDown(0.5)
        .strokeColor('#E5E7EB')
        .lineWidth(1)
        .moveTo(50, this.doc.y)
        .lineTo(562, this.doc.y)
        .stroke()
        .moveDown(0.5);
    });
  }

  private addTimelineAnalysis(correlations: any[]) {
    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .font('Helvetica-Bold')
      .text('Timeline Summary:', { continued: false })
      .font('Helvetica');

    // Find earliest and latest sightings
    let earliest: Date | null = null;
    let latest: Date | null = null;

    correlations.forEach(c => {
      if (c.firstSeenAt) {
        const firstSeenDate = new Date(c.firstSeenAt);
        if (!earliest || firstSeenDate < earliest) {
          earliest = firstSeenDate;
        }
      }
      if (c.lastSeenAt) {
        const lastSeenDate = new Date(c.lastSeenAt);
        if (!latest || lastSeenDate > latest) {
          latest = lastSeenDate;
        }
      }
    });

    if (earliest && latest) {
      const totalHours = (latest.getTime() - earliest.getTime()) / (1000 * 60 * 60);
      this.doc
        .text(`Analysis Period: ${earliest.toLocaleString()} to ${latest.toLocaleString()}`)
        .text(`Total Duration: ${Math.floor(totalHours)}h ${Math.floor((totalHours % 1) * 60)}m`);
    }

    this.doc.moveDown(0.5);

    // Group by date
    const dateMap = new Map<string, number>();
    correlations.forEach(c => {
      c.analyses?.forEach((analysis: VideoAnalysis) => {
        if (analysis.recordedAt) {
          const date = new Date(analysis.recordedAt).toLocaleDateString();
          dateMap.set(date, (dateMap.get(date) || 0) + 1);
        }
      });
    });

    if (dateMap.size > 0) {
      this.doc.font('Helvetica-Bold').text('Activity by Date:', { continued: false }).font('Helvetica');
      Array.from(dateMap.entries())
        .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
        .forEach(([date, count]) => {
          this.doc.text(`  ${date}: ${count} sightings`);
        });
    }
  }

  private addLocationAnalysis(correlations: any[]) {
    const locationMap = new Map<string, number>();

    correlations.forEach(c => {
      if (c.locations && Array.isArray(c.locations)) {
        (c.locations as string[]).forEach((location: string) => {
          locationMap.set(location, (locationMap.get(location) || 0) + 1);
        });
      }
    });

    if (locationMap.size === 0) {
      this.doc
        .fontSize(11)
        .fillColor('#6B7280')
        .text('No location data available for analysis.');
      return;
    }

    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .font('Helvetica-Bold')
      .text('Location Frequency:', { continued: false })
      .font('Helvetica');

    Array.from(locationMap.entries())
      .sort((a, b) => b[1] - a[1])
      .forEach(([location, count]) => {
        this.doc.text(`  • ${location}: ${count} correlations`);
      });

    // Identify routes
    const routeCorrelations = correlations.filter(c => c.estimatedRoute);
    if (routeCorrelations.length > 0) {
      this.doc.moveDown(0.5).font('Helvetica-Bold').text('Estimated Routes:', { continued: false }).font('Helvetica');
      routeCorrelations.forEach((c, idx) => {
        this.doc.text(`  ${idx + 1}. ${c.estimatedRoute}`);
        if (c.licensePlate) {
          this.doc.text(`     Vehicle: ${c.licensePlate}`);
        }
      });
    }
  }

  private addThreatSummary(correlations: any[]) {
    const criticalThreats = correlations.filter(c => 
      c.maxThreatLevel === 'critical' || c.threatEscalation
    );
    const highThreats = correlations.filter(c => 
      c.maxThreatLevel === 'high' && !c.threatEscalation
    );
    const mediumThreats = correlations.filter(c => c.maxThreatLevel === 'medium');
    const lowThreats = correlations.filter(c => c.maxThreatLevel === 'low');

    this.doc
      .fontSize(11)
      .fillColor('#374151')
      .font('Helvetica-Bold')
      .text('Threat Level Distribution:', { continued: false })
      .font('Helvetica')
      .text(`  • Critical/Escalating: ${criticalThreats.length}`)
      .text(`  • High: ${highThreats.length}`)
      .text(`  • Medium: ${mediumThreats.length}`)
      .text(`  • Low: ${lowThreats.length}`)
      .moveDown(0.5);

    if (criticalThreats.length > 0) {
      this.doc
        .fillColor('#DC2626')
        .font('Helvetica-Bold')
        .text('CRITICAL THREATS REQUIRING IMMEDIATE ATTENTION:', { continued: false })
        .fillColor('#374151')
        .font('Helvetica');

      criticalThreats.forEach((threat, idx) => {
        this.doc.text(`${idx + 1}. ${threat.licensePlate || threat.vehicleDescription}`);
        this.doc.text(`   Appearances: ${threat.appearances}, Confidence: ${(threat.confidence * 100).toFixed(1)}%`);
        if (threat.threatPattern) {
          this.doc.text(`   Pattern: ${threat.threatPattern}`);
        }
      });
    }

    // Recommendations
    this.doc.moveDown(0.5)
      .fillColor('#3B82F6')
      .font('Helvetica-Bold')
      .text('Recommendations:', { continued: false })
      .fillColor('#374151')
      .font('Helvetica');

    if (criticalThreats.length > 0) {
      this.doc.text('  • Immediate investigation of critical threats recommended');
      this.doc.text('  • Consider notifying appropriate authorities for escalating threats');
    }

    if (correlations.some(c => c.appearances >= 5)) {
      this.doc.text('  • High-frequency appearances indicate potential surveillance patterns');
    }

    if (correlations.some(c => c.timeSpan !== null && c.timeSpan < 86400)) {
      this.doc.text('  • Short time spans between sightings suggest active monitoring');
    }

    this.doc.text('  • Continue monitoring and documenting all identified vehicles');
    this.doc.text('  • Review video footage for additional context and identifying features');
  }

  private addPageNumber(pageNum: number) {
    this.doc
      .fontSize(9)
      .fillColor('#9CA3AF')
      .text(`Page ${pageNum}`, 50, 750, { align: 'right' });
  }
}
