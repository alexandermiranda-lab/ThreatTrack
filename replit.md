# Vehicle Threat Analysis System

## Overview
A commercial SaaS application for AI-powered vehicle threat analysis from surveillance footage. The platform uses GPT-4 Vision for vehicle detection, license plate recognition, and behavioral pattern analysis. Key capabilities include dual authentication (Replit Auth + local), role-based access control (4 roles), three tiered pricing plans with usage-based limits, Square payment integration, and a comprehensive Super Admin backend for complete site management. It offers enterprise-grade security features like two-factor authentication (2FA) with TOTP and backup codes, password management for local auth users, and secure file sharing with one-time passwords and AES-256-GCM encryption. The project aims to provide an advanced, secure, and scalable solution for commercial vehicle threat analysis.

## Recent Changes (October 2025)
- **AI Analysis Agent System** (Latest - October 24, 2025):
  - **Comprehensive AI-Powered Threat Analysis**: Implemented GPT-4o-based analysis agent that generates detailed threat assessment reports for every completed video analysis
    - **Executive Summary**: AI-generated overview of key findings and overall threat level
    - **Threat Assessment**: Overall threat level (Critical/High/Medium/Low/None) with confidence scores (0.0-1.0)
    - **Vehicle-Specific Analysis**: Detailed assessment for each high-priority vehicle (3+ appearances) including:
      - Individual threat levels with confidence scores
      - Specific frame numbers and timestamps referenced
      - Behavioral pattern analysis (surveillance/loitering/normal traffic)
      - Reasoning for threat classification
    - **Temporal Pattern Analysis**: AI identifies clusters, intervals, and suspicious timing patterns
    - **Key Findings**: Bullet-pointed list of critical insights
    - **Actionable Recommendations**: Categorized as Immediate Actions, Monitoring, and General security recommendations
  - **Database Integration**: Added `aiAnalysisReport` text field to `videoAnalyses` table for persistent storage
  - **Automated Generation**: Reports automatically generated after video processing completes
  - **Frontend Display**: AI reports displayed in Analysis Detail Page Overview tab with proper markdown-style formatting
  - **Error Handling**: AI generation failures don't crash video analysis; processing continues normally
  - **Technical Implementation**:
    - New service: `server/aiAnalysisAgent.ts` with `AIAnalysisAgent` class
    - OpenAI GPT-4o model with specialized system prompts for threat analysis
    - Temperature set to 0.3 for consistent, focused analysis
    - Aggregates vehicle frequency, timestamps, and behavioral data before analysis
    - Storage method: `updateVideoAnalysisAIReport()` for persistence
- **Major Navigation Reorganization** (October 24, 2025):
  - **Simplified Information Architecture**: Restructured entire navigation for better user experience
    - **Main Section**: Dashboard (removed duplicate Upload from main menu)
    - **Videos Section**: Upload (dedicated clean page), Analyses (list view)
    - **Management Section**: Threats (active threats + labeling), Shares (secure file sharing)
    - **Account Section**: Subscription, Settings
  - **New Analysis Detail Page** (`/analyses/:id`): Unified tabbed interface for individual analysis
    - Overview tab: Key statistics, threat summary, video metadata
    - Vehicles tab: All detected vehicles with thumbnails, plates, and labeling
    - Report tab: PDF generation and download
    - Share tab: Secure sharing with OTP protection
    - Eliminated duplicate functionality previously scattered across multiple pages
  - **New Upload Page** (`/upload`): Clean, focused upload experience
    - Usage statistics displayed (videos this month, completed analyses, processing)
    - What We Analyze info cards (4 analysis steps)
    - After Upload info cards (4 post-upload steps)
    - Direct navigation to analysis detail page after upload
  - **Simplified Threats Page** (`/threats`): Focused threat management
    - Active Threats tab: Real-time threat detection (3+ appearances = threat)
    - Vehicle Labels tab: Classification system with preset labels (Suspicious, High Risk, Authorized, Monitor, VIP, Custom)
    - Removed 5 duplicate tabs (Sharing, History, Usage, Connectivity, Archive - functionality exists elsewhere)
  - **Routes Updated**:
    - `/upload` → UploadPage (clean upload interface)
    - `/analyses` → AnalysesPage (list of all analyses)
    - `/analyses/:id` → AnalysisDetailPage (tabbed detail view)
    - `/threats` → SimplifiedThreatsPage (threats + labeling only)
    - Removed: `/analysis/:id`, `/reports` (consolidated into AnalysisDetailPage)
- **Analysis Management & Vehicle Labeling** (October 24, 2025):
  - **Delete Analysis Feature**: Added comprehensive analysis deletion functionality
    - DELETE endpoint `/api/video-analyses/:id` with ownership verification
    - Cascade deletion of related data (vehicles, license plates, labels)
    - Frontend integration with confirmation dialog and dropdown menu in AnalysesPage
    - Toast notifications for success/error feedback
  - **Vehicle Labeling System**: Implemented complete vehicle classification infrastructure
    - Created `vehicle_labels` table with vehicleId, userId, label, notes, and timestamps
    - API endpoints for vehicle labeling:
      - POST `/api/vehicles/:vehicleId/label` - Add label to a vehicle
      - GET `/api/vehicles/:vehicleId/labels` - Retrieve all labels for a vehicle
      - DELETE `/api/vehicles/:vehicleId/label/:labelId` - Remove a label
    - Storage methods: `addVehicleLabel()`, `getVehicleLabels()`, `getVehicleLabelById()`, `deleteVehicleLabel()`
    - Ownership verification ensures users can only label vehicles from their own analyses
    - Integrated into AnalysisDetailPage and SimplifiedThreatsPage
  - **Bug Fixes**: 
    - Fixed PDF report generation infinite recursion caused by `pageAdded` event in `addPageNumber()` function
    - Resolved LSP errors by properly importing vehicle label types and table references
- **Video Playback Infrastructure Fixes** (October 23, 2025):
  - Fixed `upsertUser` method to check by ID (primary key) first before email, preventing duplicate key constraint errors during OIDC login
  - Implemented robust fallback path resolution in `getObjectEntityFile()`:
    - First tries original path (for legacy uploads with bucket ID in path)
    - Falls back to cleaned path without bucket ID (for new uploads)
    - Handles both `/objects//bucket-id/.private/uuid.mp4` and `/objects/.private/uuid.mp4` formats
  - Added comprehensive logging to object storage service for path transformation debugging
  - Created admin-only diagnostic endpoint `/api/debug/object-storage-files` to list all files in object storage
  - **Investigation Result**: Discovered that video files don't exist in object storage (.private/ directory is empty)
    - Database contains video_url references but actual video files are missing
    - Videos may need to be re-uploaded or were deleted from storage
    - All backend infrastructure is now ready to properly handle video storage and streaming once files are uploaded
- **UI/UX Improvements** (October 20, 2025):
  - Removed ChevronRight arrows from Analysis submenu items in sidebar for cleaner navigation
  - Completely redesigned AnalysesPage for better usability:
    - Replaced large 4-card stats grid with compact inline statistics
    - Streamlined header with condensed information
    - Simplified filters into single clean row
    - More scannable analysis cards with better visual hierarchy
    - Removed complex grouping UI while maintaining sort preferences
  - **Removed Features**: Eliminated userThreatSettings (threat detection management) feature
    - Removed configurable threat detection parameters (occurrences, confidence thresholds)
    - Simplified database schema by removing `user_threat_settings` table
    - Removed related API endpoints: GET/PUT /api/threat-settings
    - Cleaner codebase focused on core threat analysis functionality
- **Analysis Display Preferences**: Added comprehensive user preferences system for customizing analysis display:
  - Grouping options: None, By Date, By Month, By Year, By Status
  - Sorting options: Newest First, Oldest First, Name (A-Z), Name (Z-A)
  - View modes: Grid (responsive 1/2/3 columns) or List (single column)
  - Preferences persist per user and apply immediately
  - Settings page UI with intuitive dropdown controls
- **Video Playback Infrastructure**: Implemented backend video streaming support:
  - Range request support for efficient video playback
  - Dedicated video streaming endpoint with proper MIME types
  - ResizableVideoPlayer component ready for integration
  - Built with react-rnd for future resizable video player features
- **Sidebar Navigation Redesign**: Changed "My Analyses" to "Analysis" with nested sub-menu displaying up to 5 recent completed analyses using Shadcn SidebarMenuSub components (arrows removed for cleaner look)
- **Comprehensive Threats Page**: Created feature-rich threat management page with 7 tabs:
  - Threats: Real-time threat detection based on vehicle appearance frequency (3+ = threat)
  - Sharing: Internal/external sharing capabilities with OTP-protected links
  - Labeling: Vehicle classification system with preset labels (Suspicious, High Risk, Authorized, etc.)
  - History: Complete analysis history with dates and statistics
  - Usage: Platform usage metrics (videos analyzed, vehicles detected, threats identified)
  - Connectivity: Third-party API integration options (webhooks, law enforcement APIs)
  - Archive: Complete video metadata repository (location, weather, camera source, tags, notes)
- **Authentication Bug Fix**: Fixed OIDC authentication flow to prioritize `req.user.claims.sub` check before `req.user.id` in `/api/auth/user` endpoint, resolving "User not found" errors during Replit Auth login
- **UI/UX Improvements**: Enhanced breadcrumb navigation, added collapsible sidebar menus, improved threat visualization with color-coded badges

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
- **Framework**: React with TypeScript, Wouter for routing, TanStack Query for state.
- **Components & Styling**: Shadcn UI with Radix UI primitives, Tailwind CSS (dark mode optimized).
- **Data Visualization**: Recharts for charts.
- **Design System**: Dark mode palette, Inter and JetBrains Mono typography.

### Technical Implementations
- **Backend**: Node.js with Express.
- **Database**: PostgreSQL (Neon) with Drizzle ORM.
- **Video Processing**: FFmpeg for frame extraction, GPT-4 Vision (via Replit AI Integrations) for vehicle detection, OCR, and confidence scoring.
- **Threat Assessment Logic**: Multi-factor scoring combines appearance count, temporal patterns, and time span analysis to classify threat levels (Critical, High, Medium, No Threat).
- **Core Analysis Features**: Video upload (MP4, AVI, MOV, MKV, WebM, up to 750MB), intelligent threat analysis with pattern detection, PDF report generation, data visualization dashboards (threat analysis, vehicle grids, license plate tables, statistics, timeline), and real-time processing updates.
- **Commercial SaaS Features**:
    - **User Authentication**: Replit Auth (OAuth: Google, GitHub, email/password) and Local Authentication (email/password for admins).
    - **Role-Based Access Control**: Four roles (Super Admin, Administrator, Threat Analyst, User) with distinct permissions.
    - **Subscription Management**: Three tiered pricing plans (Starter, Professional, Enterprise) with usage-based video limits and automatic enforcement.
    - **Premium Features System**: Plan-based feature flags (allowCustomThreatSettings, allowAdvancedAnalytics, allowApiAccess, priorityProcessing).
    - **Usage Tracking**: Automatic video upload tracking per billing cycle.
    - **Super Admin Dashboard**: Full site management, including user, subscription, analytics, and pricing plan management.
    - **Protected Routes**: Authentication-aware routing for landing page vs. dashboard access.
    - **Marketing Pages**: Professional landing and pricing pages.
- **Premium Analysis Features**:
    - **Video Metadata Tagging (ALL PLANS)**: Comprehensive metadata for all uploaded videos.
      - Geolocation (latitude/longitude + location name).
      - Recording date/time.
      - Camera source identification.
      - Weather conditions.
      - Custom tags and notes.
- **Enterprise Security Features**:
    - **Two-Factor Authentication (2FA)**: TOTP-based 2FA with QR code setup, backup codes (10), and flexible verification.
    - **Password Management**: Secure password change for local auth users with strong password requirements and current password verification.
    - **Secure File Sharing**: One-time password (OTP) protection, AES-256-GCM encryption, time-based expiration (default 7 days), access tracking, and manual deactivation.

### Production Domain Configuration
- **Production Domain**: whoisfollowingme.com
- **File Sharing URLs**: Automatically use production domain (whoisfollowingme.com) in production environment
- **Environment Variable Support**: 
  - `APP_DOMAIN`: Custom domain override (if set, takes precedence)
  - `NODE_ENV=production`: Automatically uses whoisfollowingme.com
  - Development: Uses REPLIT_DOMAINS or localhost fallback
- **Share URL Format**: `https://whoisfollowingme.com/share/{shareId}` (production) or development equivalent

### System Design Choices
- **Database Schema**: Tables for `users`, `subscription_plans` (with premium feature flags), `user_subscriptions`, `video_usage`, `video_analyses` (with metadata fields), `detected_vehicles`, `license_plates`, `vehicle_labels` (for vehicle classification), `threat_types`, `intelligence_features`, `analysis_configurations`, `secure_file_shares`, and `userPreferences` (analysis display settings). Note: `user_threat_settings` table was removed in October 2025.
- **API Endpoints**: Categorized into Public, Authenticated, Security, File Sharing, Video Metadata, User Preferences, Video Streaming, Vehicle Labeling, Admin, and Threat Management, covering all core functionalities.
- **Authentication Flow**: Replit Auth (OpenID Connect) → Session-based with PostgreSQL → User record creation on first login.
- **Subscription Enforcement**: Video upload checks usage against plan limits. Premium features gated by subscription plan flags.
- **Video Processing Flow**: User upload → Subscription check → Backend processing (AI analysis with custom settings, thumbnail storage) → Usage increment → Frontend updates.

## External Dependencies
- **Replit Object Storage**: For video files, vehicle thumbnails, and secure file sharing.
- **GPT-4 Vision**: Via Replit AI Integrations for AI-powered analysis.
- **Replit Auth**: For user authentication.
- **PostgreSQL (Neon)**: Database storage with Drizzle ORM.
- **Square**: Payment processing integration.
- **FFmpeg**: Frame extraction from video files.
- **Uppy**: Video file upload handling.
- **PDFKit**: Server-side PDF generation.
- **Security Libraries**: Speakeasy (TOTP), QRCode (QR code generation), bcryptjs (password hashing), Node crypto (AES-256-GCM encryption).