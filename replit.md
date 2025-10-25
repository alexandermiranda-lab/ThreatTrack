# Vehicle Threat Analysis System

## Overview
A commercial SaaS application for AI-powered vehicle threat analysis from surveillance footage. This platform leverages GPT-4 Vision for advanced vehicle detection, license plate recognition, and behavioral pattern analysis, generating detailed threat assessment reports. It features robust dual authentication (Replit Auth + local), role-based access control, tiered pricing plans with usage-based limits, and Square payment integration. A comprehensive Super Admin backend allows for complete site management. The system provides enterprise-grade security, including two-factor authentication (TOTP and backup codes), secure password management for local users, and secure file sharing with one-time passwords and AES-256-GCM encryption. The project's vision is to deliver a secure, scalable, and advanced solution for commercial vehicle threat analysis.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
The front end is built with React and TypeScript, utilizing Wouter for routing and TanStack Query for state management. Shadcn UI, based on Radix UI primitives, combined with Tailwind CSS, provides a dark-mode optimized interface. Recharts is used for data visualization. The design system features a dark mode palette with Inter and JetBrains Mono typography.

**User-Facing Terminology:** All user-facing text uses "Intelligence Analysis" instead of "Analyses" for professional branding (e.g., sidebar navigation, breadcrumbs, page titles, buttons). Underlying routes (/analyses), database schema, and code variables remain unchanged for stability.

### Technical Implementations
The backend uses Node.js with Express, connecting to a PostgreSQL database (Neon) via Drizzle ORM. Video processing involves FFmpeg for frame extraction and GPT-4 Vision (via Replit AI Integrations) for AI analysis, including vehicle detection, OCR, and confidence scoring. The AI Analysis Agent system uses GPT-4o for comprehensive threat assessment reports, including executive summaries, vehicle-specific analysis, temporal pattern analysis, key findings, and actionable recommendations.

Core analysis features include video upload (MP4, AVI, MOV, MKV, WebM, up to 750MB), intelligent threat analysis, pattern detection, PDF report generation, data visualization dashboards, and real-time processing updates. Video metadata tagging (geolocation, recording details, camera source, weather, custom tags) is available across all plans.

**Pre-Analysis Route Context Collection:** Before uploading a video, users can optionally provide contextual metadata about their surveillance route to correlate with AI analysis findings. All fields are optional and can be skipped:
- Route start and end locations
- Route start time and duration
- Vehicle occupants
- Final destination
- User's pre-analysis threat confidence assessment

This context information is stored with the video analysis and displayed prominently on the analysis detail page, helping users correlate AI findings with their ground-truth knowledge of the situation.

Commercial SaaS features encompass user authentication (Replit Auth and local auth), role-based access control (Super Admin, Administrator, Threat Analyst, User), subscription management with three tiered pricing plans (Starter, Professional, Enterprise) and usage-based video limits, and premium feature flags. A Super Admin Dashboard facilitates full site management. Enterprise security includes TOTP-based 2FA with backup codes, secure password management for local users, and secure file sharing with OTP protection and AES-256-GCM encryption.

### System Design Choices
The database schema includes tables for users, subscription plans, user subscriptions, video usage, video analyses, detected vehicles, license plates, vehicle labels, secure file shares, and user preferences for analysis display. API endpoints are categorized for public access, authenticated users, security, file sharing, video metadata, user preferences, video streaming, vehicle labeling, admin functions, and threat management. Authentication uses Replit Auth (OpenID Connect) for session-based login, creating user records on first login. Subscription enforcement gates video uploads and premium features based on plan limits. The video processing flow involves user upload, subscription checks, backend AI analysis (with custom settings), thumbnail storage, usage increment, and frontend updates.

**Video Processing Recovery:** Video analysis runs as background async jobs in memory. If the server restarts during processing, the job is lost. The automatic recovery system (`server/videoRecovery.ts`) runs on server startup to detect videos stuck in "processing" state and marks them as "failed", allowing users to retry. This prevents videos from being permanently stuck at partial completion.

**Detection Accuracy System:** The platform includes comprehensive bounding box validation and quality control for vehicle detections (`server/aiVisionAnalyzer.ts`):
- **Pre-validation filtering**: Rejects detections without proper bounding box coordinates before applying defaults
- **Coordinate validation**: Requires all bbox fields (x, y, width, height) to be valid numbers with non-zero dimensions
- **Geometry validation**: Size constraints (2-80% of image), aspect ratio limits (0.3-4.0), boundary checking
- **Confidence threshold**: Minimum 50% confidence required for all detections
- **Enhanced AI prompts**: GPT-4 Vision receives explicit instructions about bounding box requirements and vehicle-only detection
- **Visual quality indicators**: UI displays yellow warning banners on vehicle cards with moderate confidence (50-75%), helping users identify detections that may need visual verification
- **Detailed logging**: System logs all rejected detections with specific reasons for quality monitoring

**Threat Type Tuning System:** The platform includes a comprehensive threat tuning system (`threat_type_tuning_configs` table, `server/seedThreatTuning.ts`) that allows Super Admins to configure detection parameters for each threat type with severity-based constraints:
- **Tunable Parameters**: minAppearances, maxAppearances, temporalWindowHours, patternSensitivity, requireFollowingPattern, requireSurveillancePattern, minConfidenceScore, geofenceEnabled, geofenceRadius, customDescription, notes
- **Severity-Based Constraints**: Each severity level (critical, high, medium, low, none) has predefined constraint ranges to prevent inappropriate tuning that would compromise threat classification integrity
  - Critical: 5-10 min appearances, 20-100 or unlimited max, high sensitivity (0.6-1.0)
  - High: 3-8 min appearances, 5-20 max, moderate-high sensitivity (0.5-0.9)
  - Medium: 2-4 min appearances, 3-10 max, moderate sensitivity (0.3-0.7)
  - Low: 1-2 min appearances, 1-5 max, low-moderate sensitivity (0.2-0.6)
  - None: 1 min appearance, 1-2 max, low sensitivity (0.1-0.5)
- **Admin UI**: Dedicated Threat Tuning page (`/admin/threat-tuning`) with constraint validation, active/inactive toggles, and geofencing options
- **Default Configurations**: System automatically seeds default tuning configurations for all threat types on first run, aligned with severity constraints
- **Validation**: Form validation with NaN guards and constraint enforcement prevents invalid submissions and maintains threat level integrity

### Production Domain Configuration
The production domain is `whoisfollowingme.com`. File sharing URLs automatically use this domain in production. The system supports environment variables (`APP_DOMAIN`, `NODE_ENV=production`) for flexible domain configuration.

### Admin Panel Features
The Super Admin Dashboard (`/admin`) provides comprehensive site management capabilities with a dark-mode optimized interface using shadcn components:

**Core Admin Pages:**
- **Dashboard**: System overview with key metrics and recent activity
- **Users Management**: User administration, role assignment, 2FA management, and bulk operations
- **Subscriptions**: Active subscription tracking, plan assignments, and billing oversight
- **Subscription Plans**: Full CRUD operations for pricing tiers (create, edit, delete plans), feature configuration, video limits, and premium flags
- **Threat Types**: Intelligence threat classification management
- **Threat Tuning**: Configurable detection parameters for each threat type with severity-based constraints
- **Intelligence Features**: Feature flag and capability management
- **Analysis Configuration**: AI analysis settings and default configurations
- **Video Analyses**: Complete analysis monitoring and management
- **User Plan Overrides**: Per-user subscription customization
- **Activity Logs**: Real-time user action monitoring with filtering by action type, resource type, and search
- **Reports**: System statistics dashboard with CSV/PDF export for user reports, subscription reports, analysis reports, and system overview
- **Database Monitoring**: Health metrics, connection status, table statistics, size tracking, and backup information

**Technical Implementation:**
- All admin pages use theme-aware components (CSS variable-based tokens) for consistent dark/light mode support
- Comprehensive `data-testid` attributes on all interactive elements and key metrics for automated testing
- Form validation with NaN guards preventing invalid numeric submissions
- Real-time statistics and dynamic data visualization
- Export functionality for reports in multiple formats (CSV, PDF)

### Role-Based Permission System
The application implements a comprehensive role-based access control (RBAC) system (`server/permissions.ts`) with four distinct roles:

**Roles and Capabilities:**
- **Super Admin**: Full system access, can perform all operations including deleting critical resources (subscription plans, threat types, intelligence features)
- **Admin**: Most Super Admin capabilities except:
  - Cannot delete or modify Super Admin users
  - Cannot delete subscription plans (critical business operation)
  - Cannot delete threat types (critical security configuration)
  - Cannot delete intelligence features (critical system functionality)
  - Cannot update threat type tuning configurations
- **Threat Analyst**: Can view all analyses, manage analyst review requests, access user videos when requested for review purposes
- **User**: Standard user access with ability to upload videos, request analyst review, and manage their own content

**Permission Enforcement:**
- API endpoints enforce role-based permissions using middleware (`isAdminCombined`, `isThreatAnalystOrAdminCombined`)
- Helper functions (`canDeletePlan`, `canDeleteThreatType`, `canDeleteIntelligenceFeature`, `canDeleteUserObject`, `canAssignRole`) validate specific operations
- Permission checks prevent privilege escalation and protect critical system resources
- Role assignment endpoint validates target role using `canAssignRole` to prevent Admin from assigning super_admin role
- Comprehensive audit logging for all role assignment operations (successful, failed, and invalid attempts)

**Admin UI Restrictions:**
Admin interface enforces visual restrictions based on user role:
- **Subscription Plans Page**: Delete buttons disabled for Admin users (only Super Admin can delete plans)
- **Threat Types Page**: Delete buttons disabled for Admin users (only Super Admin can delete threat types)
- **Intelligence Features Page**: Delete buttons disabled for Admin users (only Super Admin can delete features)
- **Threat Tuning Page**: Configure buttons disabled for Admin users (only Super Admin can update tuning configs)
- All disabled buttons include tooltip explanations: "Only Super Admin can [action]"
- Role checks use `useAuth` hook: `user?.role === "super_admin"`

### Analyst Review Request System
Users can request professional threat analyst review of their video analyses:

**Features:**
- **Request Creation**: Any authenticated user can submit analyst review requests for their video analyses
- **Assignment**: Admins can assign requests to specific threat analysts
- **Status Tracking**: Requests track status (pending, assigned, in_progress, completed, cancelled)
- **Access Control**: Users can only view their own requests; analysts/admins can view all requests
- **Response Management**: Analysts can update requests with findings and recommendations

**API Endpoints:**
- `POST /api/analyst-review-requests` - Create new review request
- `GET /api/analyst-review-requests/my-requests` - Get user's own requests
- `GET /api/analyst-review-requests` - Get all requests (analysts/admins only)
- `GET /api/analyst-review-requests/assigned-to-me` - Get analyst's assigned requests
- `GET /api/analyst-review-requests/:id` - Get specific request
- `PATCH /api/analyst-review-requests/:id` - Update request (analysts/admins only)
- `POST /api/analyst-review-requests/:id/assign` - Assign analyst (admins only)
- `DELETE /api/analyst-review-requests/:id` - Delete request (super admin only)

## External Dependencies
- **Replit Object Storage**: For video files, vehicle thumbnails, and secure file sharing.
- **GPT-4 Vision**: Via Replit AI Integrations for AI-powered analysis.
- **Replit Auth**: For user authentication.
- **PostgreSQL (Neon)**: Database storage.
- **Drizzle ORM**: Database interaction.
- **Square**: Payment processing.
- **FFmpeg**: Frame extraction from video files.
- **Uppy**: Video file upload handling.
- **PDFKit**: Server-side PDF generation.
- **Security Libraries**: Speakeasy (TOTP), QRCode (QR code generation), bcryptjs (password hashing), Node crypto (AES-256-GCM encryption).