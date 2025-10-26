# Vehicle Threat Analysis System

## Overview
A commercial SaaS application for AI-powered vehicle threat analysis from surveillance footage. This platform leverages GPT-4 Vision for advanced vehicle detection, license plate recognition, and behavioral pattern analysis, generating detailed threat assessment reports. It features robust dual authentication (Replit Auth + local), role-based access control, tiered pricing plans with usage-based limits, and Square payment integration. A comprehensive Super Admin backend allows for complete site management. The system provides enterprise-grade security, including two-factor authentication (TOTP and backup codes), secure password management for local users, and secure file sharing with one-time passwords and AES-256-GCM encryption. The project's vision is to deliver a secure, scalable, and advanced solution for commercial vehicle threat analysis.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
The front end is built with React and TypeScript, utilizing Wouter for routing and TanStack Query for state management. Shadcn UI, based on Radix UI primitives, combined with Tailwind CSS, provides a dark-mode optimized interface. Recharts is used for data visualization. The design system features a dark mode palette with Inter and JetBrains Mono typography. All user-facing text uses "Intelligence Analysis" for professional branding.

### Technical Implementations
The backend uses Node.js with Express, connecting to a PostgreSQL database (Neon) via Drizzle ORM. Video processing involves FFmpeg for frame extraction and GPT-4 Vision (via Replit AI Integrations) for AI analysis, including vehicle detection, OCR, and confidence scoring. The AI Analysis Agent system uses GPT-4o for comprehensive threat assessment reports.

Core analysis features include video upload (MP4, AVI, MOV, MKV, WebM, up to 750MB), intelligent threat analysis, pattern detection, PDF report generation, data visualization dashboards, and real-time processing updates. Video metadata tagging (geolocation, recording details, camera source, weather, custom tags) and pre-analysis route context collection are supported.

Commercial SaaS features include user authentication (Replit Auth and local auth), role-based access control (Super Admin, Administrator, Threat Analyst, User), subscription management with three tiered pricing plans (Starter, Professional, Enterprise) and usage-based video limits, and premium feature flags. Enterprise security includes TOTP-based 2FA with backup codes, secure password management for local users, and secure file sharing with OTP protection and AES-256-GCM encryption.

### System Design Choices
The database schema includes tables for users, subscription plans, video analyses, detected vehicles, license plates, secure file shares, and user preferences. API endpoints are categorized for public access, authenticated users, security, file sharing, video metadata, user preferences, video streaming, vehicle labeling, admin functions, and threat management. Authentication uses Replit Auth (OpenID Connect) for session-based login. Subscription enforcement gates video uploads and premium features.

**Video Processing Recovery:** An automatic recovery system runs on server startup to detect videos stuck in "processing" state and marks them as "failed", allowing users to retry.

**Detection Accuracy System:** The platform includes comprehensive bounding box validation and quality control for vehicle detections, utilizing pre-validation filtering, coordinate validation, geometry validation, confidence thresholds, and enhanced AI prompts. Visual quality indicators in the UI highlight detections with moderate confidence.

**Threat Type Tuning System:** A comprehensive threat tuning system allows Super Admins to configure detection parameters for each threat type with severity-based constraints. This includes tunable parameters like `minAppearances`, `maxAppearances`, `temporalWindowHours`, and `minConfidenceScore`, with predefined constraint ranges for each severity level (critical, high, medium, low, none). An Admin UI (`/admin/threat-tuning`) with validation is provided.

**Admin Panel Features:** A Super Admin Dashboard (`/admin`) provides comprehensive site management capabilities including User Management, Subscription, Plan, Threat Type, Threat Tuning, Intelligence Feature, Analysis Configuration, Video Analyses, User Plan Overrides, Activity Logs, Reports, and Database Monitoring.

**User Management System:** The Admin panel (`/admin/users`) provides full CRUD operations for user accounts. Features include:
- Create users with email/password, automatic Starter subscription assignment, and role selection
- Edit user details (email, first name, last name) with validation
- Change user roles with proper authorization checks (Admin cannot create Super Admins or modify Super Admin users)
- Delete users with safeguards (cannot delete self, Admin cannot delete Super Admin users)
- Real-time user search and filtering
- Comprehensive form validation using react-hook-form with zodResolver (email format, required fields, 8+ character passwords)
- All forms use Shadcn Form components with proper error handling and toast notifications
- Super Admin and Admin roles have unlimited video analysis access for testing purposes (bypasses subscription plan video limits)

**Role-Based Permission System:** A comprehensive RBAC system (`server/permissions.ts`) with four distinct roles (Super Admin, Admin, Threat Analyst, User) enforces permissions at the API endpoint level using middleware and helper functions. The Admin UI also enforces visual restrictions based on user role.

**Analyst Review Request System:** Users can request professional threat analyst review of their video analyses. Features include request creation, assignment to analysts, status tracking, access control, and response management.

**Custom Investigation System:** Users can create custom investigations to track specific threats across multiple video analyses with advanced filtering and correlation. This includes target tracking (license plate, vehicle description), multi-analysis correlation, advanced temporal and spatial filtering, priority management, status tracking, and findings documentation.

**Unified Threat Intelligence Page:** The Threats page (`/threats`) provides comprehensive threat management with two integrated views:
1. **Threat Registry Tab**: Displays dynamic aggregated threat data from all user video analyses. The system automatically groups detected vehicles by license plate across all analyses, calculates threat levels based on appearance frequency (1 appearance = low, 2-3 = medium, 4-5 = high, 6+ = critical), and tracks which analyses each threat appears in. Implemented via `getAggregatedThreatsFromAnalyses()` in storage and exposed through `/api/threats/aggregated`.
2. **Analysis Threats Tab**: Shows vehicles appearing multiple times within individual video analyses, allowing users to label threats with custom status tags and notes for investigation tracking. Features real-time search and filtering across both views.

**Community Intelligence Features:** The platform includes a comprehensive community sharing and collaboration system:
- **Community Page** (`/community`): Browse publicly shared analyses from other users with search, sorting (recent, popular, referenced), and featured content filtering
- **Analysis Sharing**: Users can share finalized analyses to the community with custom titles (200 chars) and descriptions (2000 chars). The sharing dialog pre-populates existing share data for editing, with pending state management to prevent duplicate requests.
- **Community Engagement**: Upvoting/downvoting system, view tracking, and reference counting for shared analyses
- **Analysis References**: Users can reference community analyses in their own investigations to leverage collective intelligence
- **Threat Validation System**: 5-star rating UI integrated into each vehicle card on analysis detail pages. Users can rate threat confidence from 1-5 (False Positive to Verified Threat) with optional validation notes. Shows "Validated" badge when already validated. Implemented in VehicleGrid component with proper mutation and cache invalidation.
- **Analysis Versioning**: Re-run analyses to create new versions with improved AI models, track version history, compare versions to measure improvements
- **Finalization Workflow**: Analysis detail page shows "Draft" or "Finalized" status badges. "Finalize Analysis" button appears when analysis is completed but not finalized. Finalization is required before sharing to community. Implemented with proper state management and toast notifications.
- **Version Comparison**: Visual diff system showing vehicles added/removed and threat level changes between analysis versions

Database schema additions: `communityAnalysisShares`, `analysisReferences`, `threatValidations`, `analysisVersionComparisons` tables. New fields in `videoAnalyses`: `isDraft`, `isFinalized`, `parentAnalysisId`, `analysisVersion`, `sharedToCommunity`, `communityShareTitle`, `communityShareDescription`. New fields in `detectedVehicles`: `userValidationStatus`, `validatedAt`, `validationNotes`.

**Community Participation System:** Opt-in community intelligence program with GDPR-style consent management:
- **Community Settings Page** (`/community/settings`): Central hub for enrollment, privacy preferences, and consent management
- **Enrollment System**: Explicit opt-in required with clear benefits (access shared analyses, validate threats, reference community data, earn roles)
- **Privacy Controls**: Granular toggles for sharing analyses, validations, investigations, public profile, and AI training data
- **Notification Preferences**: Control notifications for analysis references and validation activity
- **Membership Management**: View current role (observer/contributor/validator), member since date, active status
- **Consent Audit Trail**: Complete history of all data sharing consents with timestamps, IP addresses, and revocation tracking
- **Leave Program**: One-click exit with full consent revocation (previously shared data remains but no new sharing)
- **Three-Tier Roles**: Observer (basic access), Contributor (shares analyses), Validator (rates threats for AI training)
- Database tables: `community_memberships`, `community_preferences`, `consent_audits`, `community_metrics`
- Backend API: `/api/community/enroll`, `/api/community/leave`, `/api/community/membership`, `/api/community/preferences`

**Investigation System Enhancements:** Extended investigation capabilities for evidence management and counter-intelligence workflows:
- **Investigation Evidence**: Track multiple evidence types (video analyses, documents, notes, external links) with metadata
- **Investigation Templates**: Pre-configured workflow templates for common investigation types (Admin-only creation, public access)
- **Investigation Phases**: Sequential workflow tracking with phase status, completion criteria, and timeline
- **Investigation Tactics**: Catalog tactical approaches and methodologies used during investigations
- Database tables: `investigation_evidence`, `investigation_templates`, `investigation_phases`, `investigation_tactics`
- Backend API: Evidence CRUD at `/api/investigations/:id/evidence`, templates at `/api/investigation-templates`, phases and tactics management

**Implementation Status (Oct 26, 2025):**
- ✅ Database schema complete with all community tables and fields
- ✅ Backend API endpoints with Zod validation for community sharing, threat validation, and versioning
- ✅ Storage layer methods for all community operations
- ✅ Community page UI with search, filters, and public analysis browsing
- ✅ Threat validation UI with 5-star rating system
- ✅ Analysis finalization controls with status badges
- ✅ Community sharing dialog with edit capability and character limits
- ✅ Analysis re-run workflow with confirmation dialog and navigation
- ✅ Version history display showing all analysis versions with navigation
- ✅ Version comparison UI visualizing vehicles added/removed/modified between versions
- ✅ Community Participation backend complete (8 new database tables, all API routes, storage methods)
- ✅ Investigation system backend complete (4 new database tables, all API routes for evidence/templates/phases/tactics)
- ✅ Community Settings page with enrollment, privacy controls, consent management, and audit trail
- ✅ Community Dashboard showing user contributions, validation queue, and community statistics
- ✅ Create Investigation button on Analysis Detail page with full creation flow and navigation
- ⏳ Investigation workspace UI (template picker, evidence timeline, phase tracking)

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