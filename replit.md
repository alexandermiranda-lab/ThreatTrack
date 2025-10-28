# Vehicle Threat Analysis System

## Overview
A commercial SaaS application that provides AI-powered vehicle threat analysis from surveillance footage. The platform leverages advanced AI for vehicle detection, license plate recognition, and behavioral pattern analysis, generating detailed threat assessment reports. It includes robust authentication, role-based access control, tiered pricing, and payment integration. A comprehensive Super Admin backend allows for complete site management. The system is designed for enterprise-grade security, offering two-factor authentication, secure password management, and encrypted file sharing. The project's ambition is to deliver a secure, scalable, and advanced solution for commercial vehicle threat analysis with strong market potential.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
The front end is built with React and TypeScript, using Wouter for routing and TanStack Query for state management. Shadcn UI, based on Radix UI and Tailwind CSS, provides a dark-mode optimized interface. Recharts is used for data visualization. The design system features a dark mode palette with Inter and JetBrains Mono typography, consistently using "Intelligence Analysis" for professional branding.

### Technical Implementations
The backend uses Node.js with Express, connecting to a PostgreSQL database (Neon) via Drizzle ORM. Video processing utilizes FFmpeg for frame extraction and GPT-4 Vision (via Replit AI Integrations) for AI analysis, including vehicle detection, OCR, and confidence scoring. GPT-4o powers the AI Analysis Agent for comprehensive threat assessment reports.

Core features include video upload (MP4, AVI, MOV, MKV, WebM, up to 750MB), intelligent threat analysis, pattern detection, PDF report generation, data visualization dashboards, and real-time processing updates. It supports video metadata tagging (geolocation, recording details, camera source, weather, custom tags) and pre-analysis route context collection.

Commercial SaaS features encompass user authentication (Replit Auth and local auth), role-based access control (Super Admin, Administrator, Threat Analyst, User), subscription management with tiered pricing (Starter, Professional, Enterprise) and usage-based video limits, and premium feature flags. The system supports trial-specific features with automatic transition to base subscription features upon trial expiration. Enterprise security includes TOTP-based 2FA with backup codes, secure password management, and secure file sharing with OTP protection and AES-256-GCM encryption.

The platform implements a **Two-Tier Account System** with community-only and full accounts:
- **Community Accounts**: Free accounts (`accountType: 'community'`) created via `/register-community` with access to community features only (portal, posts, discussions). No subscription required. Community membership auto-approved on registration.
- **Full Accounts**: Paid accounts (`accountType: 'full'`) with active subscriptions, providing access to all video analysis features plus community features. Community membership auto-approved on registration.
- **Account Upgrade**: Community users can seamlessly upgrade to full accounts via `/api/account/upgrade` endpoint, preserving all community data (memberships, posts, comments).
- **Access Control**: `requireFullAccount` middleware applied to all video analysis endpoints (`/api/video-validate`, `/api/video-upload`, `/api/video-analyses/:id/regenerate-ai-report`, `/api/video-analyses/:id/report`, `/api/analyses/:id/reanalyze`, `/api/analyses/:id/finalize`) to block community accounts.
- **Registration Flow**: Public landing page (`/`) offers two paths: "Join Community" (free) and "Start Free Trial" (paid plans).
- **Migration**: Automatic migration on server startup creates community memberships for existing full account users who registered before the two-tier system.

### System Design Choices
The database schema includes tables for users, subscription plans, video analyses, detected vehicles, license plates, secure file shares, and user preferences. API endpoints are categorized for public access, authenticated users, security, file sharing, video metadata, user preferences, video streaming, vehicle labeling, admin functions, and threat management. Authentication leverages Replit Auth (OpenID Connect) for session-based login.

Key architectural decisions include:
- **Video Processing Recovery:** Automatic system to detect and mark failed video processing for user retry.
- **Detection Accuracy System:** Comprehensive bounding box validation and quality control for vehicle detections, including pre-validation filtering, coordinate/geometry validation, confidence thresholds, and enhanced AI prompts.
- **Threat Type Tuning System:** Super Admin configurable detection parameters for each threat type with severity-based constraints (min/max appearances, temporal window, confidence score).
- **Trial Feature Management System:** Comprehensive trial system with separate trial-specific and base subscription features. Database schema includes `trialFeatures` (JSONB), `trialDays`, `trialEndsAt`, `isTrialActive`, and `trialFeaturesApplied` fields. Admin interface allows editing trial features (highlighted in blue) and base subscription features separately. Trial features are automatically applied on signup when `trialDays > 0`. Upon trial expiration, system automatically transitions from trial features to base subscription features via two mechanisms: (1) automatic check during user login, and (2) admin endpoint `/api/admin/process-trial-expirations` for batch processing. Trial feature snapshots stored in `trialFeaturesApplied` for audit trail. Billing periods correctly set based on trial vs. regular subscription status.
- **Admin Panel:** A Super Admin Dashboard (`/admin`) provides comprehensive site management for Users, Subscriptions, Plans, Threat Types, Threat Tuning, Intelligence Features, Analysis Configuration, Video Analyses, User Plan Overrides, Activity Logs, Reports, and Database Monitoring. Includes full CRUD for user accounts with validation and role management.
- **Role-Based Permission System:** Granular RBAC (`server/permissions.ts`) across four roles enforces API endpoint access and UI restrictions.
- **Analyst Review Request System:** Allows users to request professional threat analyst review of video analyses.
- **Custom Investigation System:** Enables users to create and track specific threats across multiple video analyses with advanced filtering, correlation, and evidence management.
- **Unified Threat Intelligence Page:** Presents aggregated threat data from all analyses, grouped by license plate with dynamic threat levels, and allows labeling of threats within individual analyses.
- **Community Intelligence Features:** Includes a Community Page for browsing shared analyses and investigations, analysis/investigation sharing with versioning, upvoting/downvoting, referencing community analyses, and a 5-star threat validation system. Investigations can be shared with granular control over what data is exposed (details, analyses, correlations, threats, timeline, evidence, findings, notes).
- **Community Participation System:** An opt-in program with GDPR-style consent, granular privacy controls, notification preferences, and a three-tier role system (Observer, Contributor, Validator).
- **Community Membership Access Control:** Comprehensive gating system requiring explicit request-to-join approval before accessing community features. Users must request membership via `/community/join`, which creates a 'pending' status entry in `communityMemberships`. Admins review and approve/deny requests via `/admin/community-membership`. Access control enforced at two layers: (1) Frontend route guards via `useCommunityAccess` hook that redirects non-approved users to join page, and (2) Backend middleware `requireApprovedMembership` applied to all protected community API endpoints (analyses, sharing, voting, posts, comments, reactions, preferences). Public endpoints (stats, categories, public post browsing) and join-related endpoints remain accessible without membership. Upon approval, users gain access to all community features with default 'observer' role.
- **Community Portal System:** Fully implemented public and member-only discussion forums with 6 seeded categories (Counter-Intelligence Education, Threat Alerts, General Discussion, Q&A, Best Practices, Feature Requests), post types (discussion, question, guide, announcement, alert), content moderation, engagement features (reactions, comments, flags), and a new Moderator role with 30+ granular permissions. The portal is accessible via `/community/portal` and includes comprehensive API routes for categories, posts, comments, reactions, flags, and moderation with Zod validation and permission checks.
- **Multi-Video Correlation System:** Advanced cross-analysis correlation engine that detects vehicles appearing across multiple video analyses within an investigation. Features include exact license plate matching, similar vehicle detection (make/model/color matching), temporal pattern analysis (time spans, frequency), threat escalation detection, location pattern extraction, and route estimation. The correlation dashboard (`/user/investigations/:id` - Correlations tab) displays summary statistics, detailed correlation cards with confidence scores, match types, threat levels, and vehicle tracking data. Database schema includes `crossAnalysisCorrelations` table with full relations to investigations and analyses. API endpoints: POST `/api/investigations/:id/correlate` (runs analysis), GET `/api/investigations/:id/correlations` (retrieves results). Correlation engine (`server/correlationEngine.ts`) supports multiple match types: exact_plate, similar_vehicle, temporal_pattern, and spatial_cluster.
- **Documentation System:** Separate user-facing and admin-facing documentation to prevent exposure of technical details to regular users. User documentation (`/documentation`) covers platform usage, features, and workflows in non-technical language (9 sections: Overview, Getting Started, Video Analysis, AI Analysis, Investigations, Correlations, Community, Threat Management, Security). Admin documentation (`/admin/documentation`) provides technical details including roles/permissions, dashboard features, threat detection configuration, database schema, system architecture, and API reference (8 sections: Overview, Roles & Permissions, Dashboard, User Management, Threat Config, Database, Architecture, API Reference).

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