# Vehicle Threat Analysis System

## Overview
A fully operational AI-powered web application for analyzing vehicle surveillance footage to detect potential threats through real-time vehicle detection and license plate recognition. The system uses GPT-4 Vision to identify vehicles from actual video frames, reads license plates with OCR, tracks frequency patterns, and assesses threat levels based on appearance rates. This is a production-ready threat analysis system with authentic computer vision capabilities.

## Architecture

### Frontend
- **Framework**: React with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state
- **UI Components**: Shadcn UI with Radix UI primitives
- **Styling**: Tailwind CSS with dark mode optimized for security dashboards
- **File Upload**: Uppy for robust video upload handling
- **Charts**: Recharts for data visualization

### Backend
- **Runtime**: Node.js with Express
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **Object Storage**: Replit Object Storage for video files and vehicle thumbnails
- **Video Processing**: Real AI-powered analysis using:
  - **FFmpeg**: Frame extraction from surveillance videos
  - **GPT-4 Vision (via Replit AI Integrations)**: Vehicle detection, model identification, color analysis, and license plate OCR
  - **Frame Analysis**: Processes frames at 2-second intervals for comprehensive coverage

### Key Features
1. **Video Upload**: Drag-and-drop interface with support for MP4, AVI, MOV, MKV, WebM (up to 750MB)
2. **Vehicle Detection**: Identifies vehicle types, models, colors with confidence scores
3. **License Plate Recognition**: OCR-based plate reading with state identification
4. **Intelligent Threat Analysis**: Advanced pattern detection to identify potential threats
   - **High-Frequency Detection**: Vehicles appearing multiple times (3+ appearances)
   - **Following Pattern Recognition**: Identifies vehicles in consecutive frames suggesting following behavior
   - **Surveillance Pattern Detection**: Recognizes vehicles appearing at regular intervals
   - **Threat Level Classification**: Critical (5+ appearances), High (3-4 appearances + patterns), Medium (2 appearances)
   - **Detailed Threat Reports**: Individual threat cards with indicators, timeline, and evidence
5. **Frequency Analysis**: Tracks recurring vehicles and plates across video timeline
6. **Threat Assessment**: Multi-factor scoring based on appearance frequency and behavioral patterns
7. **PDF Report Generation**: Professional threat analysis reports with comprehensive data
   - Analysis summary with video metadata
   - Threat assessment overview with severity levels
   - Vehicle detection statistics (types, colors, percentages)
   - License plate frequency table with threat levels
   - Detailed vehicle information with plate numbers
8. **Data Visualization**: 
   - Dedicated Threat Analysis dashboard (default view)
   - Vehicle grid with thumbnails
   - Sortable license plate table
   - Statistics dashboard with charts
   - Timeline view showing detection events

## Database Schema

### Tables
- **video_analyses**: Stores uploaded videos and processing status
- **detected_vehicles**: Individual vehicle detections with metadata
- **license_plates**: License plate readings linked to vehicles

### Relations
- VideoAnalysis → DetectedVehicles (one-to-many)
- DetectedVehicle → LicensePlates (one-to-many)

## API Endpoints

### Video Management
- `GET /api/video-analyses` - List all analyses
- `GET /api/video-analyses/:id` - Get specific analysis with vehicles
- `POST /api/video-analyses` - Create new analysis (triggers processing)
- `GET /api/video-analyses/:id/report` - Generate and download PDF report

### Object Storage
- `POST /api/objects/upload` - Get presigned URL for video upload
- `GET /objects/:objectPath` - Retrieve uploaded video files

## Video Processing Flow

1. User uploads video → Direct upload with progress tracking
2. Backend receives video → Creates VideoAnalysis record
3. AI-Powered Background Processor:
   - **Extract frames**: Uses FFmpeg to capture frames every 2 seconds (up to 30 frames)
   - **AI Analysis**: Each frame analyzed by GPT-4 Vision to detect:
     - Vehicle type (sedan, SUV, truck, van, etc.)
     - Vehicle make/model (Toyota Camry, Honda Accord, etc.)
     - Primary color
     - License plate numbers with OCR
     - State/region identification
     - Confidence scores for all detections
   - **Store thumbnails**: Actual frame captures saved to object storage
   - **Real-time updates**: Progress tracking throughout processing
4. Frontend polls for updates every 3 seconds during processing
5. Complete analysis displays with real vehicle images and AI-detected data

## Threat Assessment Logic

### Threat Levels
- **Critical Threat**: Vehicle appears 5+ times OR shows following patterns with high frequency
- **High Threat**: Vehicle appears 3-4 times AND/OR displays suspicious patterns (following, surveillance)
- **Medium Threat**: Vehicle appears 2 times with no additional suspicious patterns
- **No Threat**: Vehicle appears only once or shows normal traffic patterns

### Threat Indicators
1. **High Frequency**: Multiple appearances throughout video duration
2. **Following Pattern**: Appears in consecutive or near-consecutive frames (within 3 frames/6 seconds)
3. **Surveillance Pattern**: Appears at regular intervals with consistent timing (20% variance threshold)
4. **Persistent Presence**: Long time span between first and last appearance

## Design System

### Colors (Dark Mode Optimized)
- Background: Deep slate (220 15% 8%)
- Card Surface: Elevated panels (220 12% 12%)
- Primary: Blue (215 85% 55%) for actions
- Destructive: Red (0 85% 60%) for high threats
- Warning: Amber (38 95% 65%) for medium threats
- Success: Green (142 75% 55%) for safe/low threats

### Typography
- Primary Font: Inter
- Mono Font: JetBrains Mono (for license plates)
- Weights: 400 (regular), 500 (medium), 600 (semibold), 700 (bold)

## Recent Changes

### October 20, 2025 - Intelligent Threat Analysis System
- **🎯 THREAT ANALYSIS FEATURE**: Advanced pattern detection to identify potential threats
- **Following Pattern Detection**: Identifies vehicles appearing in consecutive frames
  - Analyzes frame-to-frame proximity (within 3 frames/6 seconds)
  - Flags vehicles showing following behavior
  - Escalates threat level for confirmed patterns
- **Surveillance Pattern Recognition**: Detects vehicles at regular intervals
  - Analyzes time intervals between appearances
  - Identifies patterns with consistent timing (20% variance threshold)
  - Requires minimum 10-second intervals to avoid false positives
- **Multi-Factor Threat Scoring**: Combines multiple indicators
  - Frequency analysis (appearance count)
  - Temporal patterns (following, surveillance)
  - Time span analysis (first seen to last seen)
  - Automatic threat level escalation based on combined factors
- **Threat Analysis Dashboard**: New dedicated tab (default view) with:
  - Alert banner showing total threat count
  - Summary statistics (Critical/High threats, Following patterns)
  - Individual threat cards with detailed information
  - Threat level badges (Critical/High/Medium) with color coding
  - Comprehensive threat indicators and explanations
  - Appearance timeline for each threat
  - Vehicle images and plate numbers
  - Time range display (first/last seen)
- **Smart Grouping**: Groups vehicles by license plate for accurate tracking
- **No Threats State**: Clear messaging when no suspicious patterns detected

### October 20, 2025 - PDF Report Generation
- **📄 PDF REPORTING FEATURE**: Implemented professional threat analysis report generation
- **PDFKit Integration**: Installed and configured pdfkit library for server-side PDF generation
- **Report Generator Service**: Built comprehensive PDF report generator with:
  - Analysis summary section (video info, duration, detection counts)
  - Threat assessment overview with High/Medium/Low threat counts
  - Vehicle detection statistics by type and color with percentages
  - License plate frequency table with threat level indicators
  - Detailed vehicle information with make/model, color, and plates
  - Professional formatting with headers, footers, and page numbers
- **Report Page UI**: Created dedicated `/reports` page with:
  - Analysis selection dropdown for completed analyses
  - Report preview showing all sections that will be included
  - Download PDF button to generate and save reports
  - Threat level visualization with color-coded badges
  - Navigation between dashboard and reports page
- **API Endpoint**: Added `GET /api/video-analyses/:id/report` for PDF generation
- **User Navigation**: Added "PDF Reports" button to main dashboard header
- **File Size Update**: Increased maximum upload limit to 750MB (frontend validation fixed)

### October 19, 2025 - Production AI Integration
- **🚀 FULLY OPERATIONAL**: Implemented complete AI-powered video analysis pipeline
- **Real Computer Vision**: Integrated GPT-4 Vision via Replit AI Integrations
  - No API key required - uses Replit's managed AI gateway
  - Charges billed to Replit credits
  - Supports GPT-4o, GPT-4.1, and other multimodal models
- **FFmpeg Frame Extraction**: Installed and configured ffmpeg for real video processing
  - Extracts frames every 2 seconds from uploaded surveillance footage
  - Maximum 30 frames per video (covering 1 minute of footage)
  - High-quality JPEG output for AI analysis
- **AI Vision Analyzer**: Built complete vehicle detection system
  - Identifies vehicle types (sedan, SUV, truck, van, coupe, hatchback)
  - Detects make/model (Toyota Camry, Honda Accord, BMW 3 Series, etc.)
  - Recognizes colors with high accuracy
  - **License Plate OCR**: Reads actual plate numbers from frames
  - State/region identification for plates
  - Confidence scoring for all detections
  - Bounding box coordinates for precise vehicle location
- **Real Thumbnails**: Actual video frame captures stored in object storage
  - Each detected vehicle linked to its frame image
  - Thumbnails uploaded to `/thumbnails/{analysisId}-frame{N}-{timestamp}.jpg`
  - Persistent storage with public URL access
- **Production-Ready Pipeline**: Complete end-to-end flow
  - Upload → Extract Frames → AI Analysis → Store Results → Display Dashboard
  - Error handling and cleanup for temporary files
  - Background processing with real-time progress updates
- **Video Playback**: HTML5 video player for reviewing surveillance footage
- **Graceful Fallbacks**: Enhanced error handling for missing thumbnails

### January 18, 2025
- Created complete data schema for video analyses, vehicle detections, and license plates
- Built all frontend components: UploadZone, AnalysisDashboard, VehicleGrid, LicensePlateTable, StatisticsPanel, ThreatTimeline
- Implemented backend with Express routes, PostgreSQL storage, and object storage integration
- Added simulated video processing with realistic vehicle and plate generation
- Configured dark mode theme optimized for security monitoring
- Set up real-time progress tracking during video analysis

### Features Completed
- ✅ Video upload with drag-and-drop (up to 750MB)
- ✅ **Real AI-powered video analysis** using GPT-4 Vision
- ✅ **FFmpeg frame extraction** from surveillance footage
- ✅ **Actual vehicle detection** with AI vision models
- ✅ **Real license plate OCR** reading plate numbers from frames
- ✅ **Authentic vehicle thumbnails** - real frame captures stored in object storage
- ✅ **Intelligent Threat Analysis** - Advanced pattern detection for following/surveillance behavior
- ✅ **PDF Report Generation** - Professional threat analysis reports
- ✅ Video playback in analysis dashboard
- ✅ Vehicle make/model identification (Toyota Camry, Honda Accord, etc.)
- ✅ Color detection and analysis
- ✅ Multi-factor threat scoring (frequency + patterns)
- ✅ Following pattern detection (consecutive frame analysis)
- ✅ Surveillance pattern recognition (regular interval detection)
- ✅ Multi-view dashboard (threat analysis, vehicles, plates, statistics, timeline)
- ✅ Real-time progress updates during AI processing
- ✅ Confidence scores for all detections
- ✅ Data visualization with charts and statistics
- ✅ Background processing with automatic cleanup
- ✅ Production-ready object storage integration
- ✅ Report preview and download functionality

## Development Commands

- `npm run dev` - Start development server
- `npm run db:push` - Push database schema changes
- `npm run build` - Build for production

## Environment Variables

All required environment variables are automatically configured:
- DATABASE_URL - PostgreSQL connection
- DEFAULT_OBJECT_STORAGE_BUCKET_ID - Object storage bucket
- PRIVATE_OBJECT_DIR - Private file directory
- PUBLIC_OBJECT_SEARCH_PATHS - Public file paths

## Future Enhancements

### Phase 2 (Potential Improvements)
- Real-time video stream processing (currently batch analysis)
- Watchlist functionality for specific plates/vehicles with alerts
- CSV export for spreadsheet analysis
- Multi-video batch processing for large-scale surveillance
- Historical pattern analysis across multiple videos
- Automated alert system for high-threat detections
- Email delivery of PDF reports
- User authentication and role-based access control
- Advanced ML models (YOLO, Tesseract) for even faster processing
- Face detection and recognition (if legally permitted)
- Integration with law enforcement databases

## Production Notes

- ✅ **Fully Operational**: System uses real AI vision analysis, not simulated data
- ✅ **Production AI**: GPT-4 Vision via Replit AI Integrations
- ✅ **Real OCR**: License plates read from actual video frames
- ✅ **Authentic Thumbnails**: Frame captures stored in persistent object storage
- All video files stored securely in Replit Object Storage
- Database optimized for query performance with proper indexing
- FFmpeg handles video processing on server
- AI analysis charges billed to Replit credits (no separate API key needed)
- Supports common video formats: MP4, AVI, MOV, MKV, WebM
- Maximum video size: 750MB
- Frame extraction: 2-second intervals, up to 30 frames per video
- Each analysis generates real vehicle detection data from AI vision models
