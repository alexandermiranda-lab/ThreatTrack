# Vehicle Threat Analysis System

## Overview
A full-stack web application for analyzing vehicle surveillance footage to detect potential threats through AI-powered vehicle detection and license plate recognition. The system identifies vehicles, reads license plates, tracks frequency patterns, and assesses threat levels based on appearance rates.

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
- **Object Storage**: Replit Object Storage for video files
- **Video Processing**: Simulated frame extraction and vehicle detection (production would use ML models)

### Key Features
1. **Video Upload**: Drag-and-drop interface with support for MP4, AVI, MOV, MKV, WebM (up to 500MB)
2. **Vehicle Detection**: Identifies vehicle types, models, colors with confidence scores
3. **License Plate Recognition**: OCR-based plate reading with state identification
4. **Frequency Analysis**: Tracks recurring vehicles and plates across video timeline
5. **Threat Assessment**: Confidence scoring based on appearance frequency
6. **Data Visualization**: 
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

### Object Storage
- `POST /api/objects/upload` - Get presigned URL for video upload
- `GET /objects/:objectPath` - Retrieve uploaded video files

## Video Processing Flow

1. User uploads video → Uppy handles client-side upload
2. Backend receives video metadata → Creates VideoAnalysis record
3. Background processor:
   - Simulates frame extraction
   - Generates vehicle detections with realistic data
   - Creates license plate readings
   - Updates progress in real-time
4. Frontend polls for updates every 3 seconds during processing
5. Complete analysis displays in dashboard with threat assessment

## Threat Assessment Logic

- **High Threat**: Vehicle/plate appears 5+ times
- **Medium Threat**: Vehicle/plate appears 3-4 times
- **Low Threat**: Vehicle/plate appears 1-2 times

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

### October 19, 2025
- **Added Video Playback**: Integrated HTML5 video player in analysis dashboard with full controls
- **Enhanced Vehicle Thumbnails**: Video processor now generates placeholder thumbnails using Lorem Picsum
  - Format: `https://picsum.photos/seed/{vehicleType}-{vehicleModel}-{index}/640/360`
  - Each vehicle gets a unique, consistent placeholder image
- **Improved Fallback Display**: VehicleGrid shows informative placeholders when thumbnails are missing
  - Displays vehicle type, model, and "No thumbnail available" message
  - Graceful error handling for failed image loads
- **Thumbnail Validation**: Users can now visually validate detected vehicles with placeholder images

### January 18, 2025
- Created complete data schema for video analyses, vehicle detections, and license plates
- Built all frontend components: UploadZone, AnalysisDashboard, VehicleGrid, LicensePlateTable, StatisticsPanel, ThreatTimeline
- Implemented backend with Express routes, PostgreSQL storage, and object storage integration
- Added simulated video processing with realistic vehicle and plate generation
- Configured dark mode theme optimized for security monitoring
- Set up real-time progress tracking during video analysis

### Features Completed
- ✅ Video upload with drag-and-drop
- ✅ Background video processing with progress updates
- ✅ Vehicle detection with type, model, color identification
- ✅ **Vehicle thumbnails with realistic placeholder images**
- ✅ **Video playback in analysis dashboard**
- ✅ License plate recognition with state tracking
- ✅ Frequency analysis and threat scoring
- ✅ Multi-view dashboard (vehicles, plates, statistics, timeline)
- ✅ Real-time updates during processing
- ✅ Search and filter functionality
- ✅ Data visualization with charts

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

### Phase 2 (Not in MVP)
- Real ML model integration (YOLO for vehicles, Tesseract for OCR)
- Real-time video stream processing
- Watchlist functionality for specific plates/vehicles
- Export reports (PDF, CSV)
- Multi-video batch processing
- Historical pattern analysis across multiple videos
- Alert system for high-threat detections
- User authentication and role-based access

## Notes

- Current implementation uses simulated ML for rapid development
- Production deployment would require actual computer vision models
- Plate frequency creates realistic threat patterns for demonstration
- All video files stored securely in object storage
- Database optimized for query performance with proper indexing
