# Vehicle Threat Analysis System

## Overview
A commercial SaaS application providing AI-powered vehicle threat analysis from surveillance footage. It uses advanced AI for vehicle detection, license plate recognition, and behavioral pattern analysis, generating detailed threat assessment reports. Key features include robust authentication, role-based access control, tiered pricing, and payment integration. A comprehensive Super Admin backend ensures full site management. The system is designed for enterprise-grade security with 2FA, secure password management, and encrypted file sharing. The project aims to be a secure, scalable, and advanced solution for commercial vehicle threat analysis.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
The frontend uses React, TypeScript, Wouter, and TanStack Query. Shadcn UI (Radix UI + Tailwind CSS) provides a dark-mode optimized interface. Recharts is used for data visualization. The design system features a dark mode palette with Inter and JetBrains Mono typography, using "Intelligence Analysis" for branding. A custom SVG logo (eagle in a shield) is used across the platform for distinctive branding.

**Session Information Display**: The top right navbar displays real-time information including current date/time (updates every second), user settings icon, and user avatar with dropdown menu showing location, session duration, profile link, and logout button. This header is consistent across all authenticated pages (both user and admin interfaces).

### Technical Implementations
The backend is built with Node.js and Express, using Drizzle ORM with a PostgreSQL database (Neon). Video processing leverages FFmpeg for frame extraction and GPT-4 Vision (via Replit AI Integrations) for AI analysis (vehicle detection, OCR, confidence scoring). GPT-4o powers the AI Analysis Agent for comprehensive threat assessment reports.

Core features include video upload (up to 10GB via direct-to-storage upload), intelligent threat analysis, pattern detection, PDF report generation, data visualization dashboards, real-time processing updates, and video metadata tagging. Commercial SaaS features include user authentication (Replit Auth and local auth), role-based access control (Super Admin, Administrator, Threat Analyst, User), tiered subscription management with usage-based video limits, premium feature flags, and a trial system. Enterprise security features include TOTP-based 2FA, secure password management, and secure file sharing with OTP protection and AES-256-GCM encryption.

The platform implements a Two-Tier Account System (Community and Full accounts) with seamless upgrade paths.

### System Design Choices
The database schema supports users, subscriptions, video analyses, detected vehicles, license plates, secure file shares, and user preferences. API endpoints are categorized for various functionalities, including public access, authenticated users, security, file sharing, video, admin, and threat management. Authentication uses Replit Auth for session-based login.

Key architectural decisions include:
- **Direct-to-Storage Upload System**: Utilizes Replit's sidecar signing service (`http://127.0.0.1:1106/object-storage/signed-object-url`) for generating signed URLs, enabling client-to-GCS direct uploads that bypass HTTP upload limits and support files up to 10GB. Automatically activated for files > 20MB with fallback to traditional HTTP upload. Tested and verified with 465MB files in development.
- **Video Processing Recovery**: Automatic system for retrying failed video processing.
- **Detection Accuracy System**: Comprehensive validation and quality control for vehicle detections.
- **Threat Type Tuning System**: Super Admin configurable detection parameters for threat types.
- **Trial Feature Management System**: Comprehensive system for managing trial-specific and base subscription features, including automatic transition upon trial expiration.
- **Admin Panel**: A Super Admin Dashboard (`/admin`) for comprehensive site management (Users, Subscriptions, Plans, Threat Types, Intelligence Features, Video Analyses, Activity Logs, Reports, DB Monitoring). Admin access computed from user role: 'super_admin' and 'administrator' roles both grant full admin panel access.
- **Role-Based Permission System**: Granular RBAC across four roles for API and UI access control. Frontend `isAdmin` field is computed server-side based on role ('super_admin' or 'administrator') to ensure consistent authorization.
- **Analyst Review Request System**: Allows users to request professional threat analyst review.
- **Custom Investigation System**: Enables users to create and track specific threats across multiple video analyses.
- **Unified Threat Intelligence Page**: Aggregates threat data by license plate with dynamic threat levels. Pattern Detection tab displays Time-Based Patterns (recurring surveillance), Location Clusters (multi-location networks), and Behavioral Patterns (suspicious behavior). Includes informational alert when patterns are empty, explaining metadata requirements and linking to documentation.
- **Community Intelligence Features**: Community Page for shared analyses, investigations, upvoting/downvoting, and a 5-star threat validation system.
- **Community Participation System**: Opt-in program with GDPR-style consent, granular privacy controls, and a three-tier role system.
- **Community Membership Access Control**: Gating system requiring explicit request-to-join approval for community features, enforced by frontend and backend.
- **Community Portal System**: Public and member-only discussion forums with categories, post types, content moderation, engagement features, and a Moderator role.
- **Multi-Video Correlation System**: Advanced engine for detecting vehicles across multiple videos within an investigation based on license plate, vehicle similarity, and temporal patterns.
- **Documentation System**: Separate user-facing and admin-facing documentation. Includes comprehensive Pattern Detection guide explaining data requirements for Time-Based Patterns (recurring surveillance schedules), Location Clusters (multi-location tracking), and Behavioral Patterns (anomaly detection). Documentation provides clear requirements: 2-3 analyses minimum, location metadata (GPS/location names), recording timestamps, and cross-video vehicle appearances.
- **Activity Logging System**: Comprehensive audit trail capturing user actions, stored in `audit_logs` table with Admin UI for viewing and filtering.
- **File Hash & Duplicate Detection System**: SHA-256 file hashing for unique video identification, enabling duplicate detection across the platform while maintaining user privacy.
- **Video Processing Performance Logging**: Comprehensive timing and performance tracking system for video analysis pipeline. Includes detailed step-by-step timing logs, dynamic ETA calculations based on actual performance, per-frame analysis metrics (AI calls, thumbnail uploads, DB operations), and a final performance summary showing duration and percentage breakdown of each processing stage. This system enables production performance monitoring and bottleneck identification.
- **Real-Time Video Progress System**: WebSocket-based live tracking of video analysis progress. Users see frame-by-frame updates with detected vehicles, license plates, confidence scores, and dynamic ETA calculations. Features ownership validation to prevent unauthorized access to analysis streams, memory-optimized detection limiting (last 100 items), and graceful handling of connection failures. Provides real-time status updates, completion summaries, and error notifications during video processing.
- **Video Processing Optimization System**: Database-backed configuration system (`system_settings` table) for tuning video processing performance. Supports configurable frame sampling rates (analyze every Nth frame), frame extraction intervals, and batch processing settings. Processing metrics (totalDuration, framesAnalyzed, samplingRate, stepTimings) stored in `processingMetrics` JSONB column for historical performance analysis. Default configuration: 2s frame interval, 30 max frames, sampling rate 1x (configurable to 2x-4x for 50-75% speed improvements with minimal accuracy loss).
- **Session Tracking & Location System**: IP-based session tracking with geolocation (city/country via ipapi.co). Captures session start time, IP address, and location at login for both Replit Auth and Local Auth flows. Session information (location, duration) is displayed in the user header dropdown and stored in `user_preferences` table (`session_started_at`, `session_location`, `session_ip` columns).
- **Comprehensive Error Handling & Categorization System**: Production-ready error handling that captures and categorizes all video processing failures with user-friendly messages. Includes custom error classes for OpenAI API issues (rate limiting, timeouts, auth failures), Object Storage errors (upload/download failures, path resolution), FFmpeg errors (codec issues, file corruption), and Memory/Resource errors (OOM detection). Process-based memory monitoring (heap usage) prevents false positives from system-wide memory checks. Error messages are persisted to database (`error_message` column) and displayed to users in Admin Panel, User Analyses Page, and Analysis Detail Page. All errors include technical details in logs and user-friendly messages in UI.
- **Analysis Timeline Persistence System**: Complete historical timeline of video processing saved to database. Frame-by-frame events (frame_start, detection, frame_complete, frame_error) captured during real-time processing and stored in `processingMetrics.analysisTimeline` JSONB field. Timeline tab on Analysis Detail page displays historical progress with timestamps, detected vehicles, confidence scores, processing times, and error details. TypeScript types defined in `shared/types.ts` for type-safe timeline access. Enables post-analysis review of complete processing history.

## Deployment Requirements

### Production Environment
**CRITICAL**: This application requires a **Reserved VM** deployment, NOT Autoscale.

**Why Reserved VM is Required:**
- Video processing runs as a background task that can take several minutes to complete
- Autoscale deployments terminate long-running background processes, causing video analysis to hang at 0%
- Reserved VM provides persistent processes that allow background video processing to complete successfully

**Development vs Production:**
- **Development**: Works perfectly with direct-to-storage uploads (tested with 465MB files)
- **Production (Autoscale)**: Uploads succeed, but video processing fails due to process termination
- **Production (Reserved VM)**: Full functionality with complete video processing support

## External Dependencies
- **Replit Object Storage**: For video files, thumbnails, and secure file sharing.
- **GPT-4 Vision**: Via Replit AI Integrations for AI analysis.
- **Replit Auth**: For user authentication.
- **PostgreSQL (Neon)**: Database.
- **Drizzle ORM**: Database interaction.
- **Square**: Payment processing.
- **FFmpeg**: Video frame extraction.
- **Uppy**: Video file upload handling.
- **PDFKit**: Server-side PDF generation.
- **Security Libraries**: Speakeasy (TOTP), QRCode, bcryptjs, Node crypto (AES-256-GCM).