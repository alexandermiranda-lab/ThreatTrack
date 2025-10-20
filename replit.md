# Vehicle Threat Analysis System

## Overview
A **commercial SaaS application** for AI-powered vehicle threat analysis from surveillance footage. The platform uses GPT-4 Vision for vehicle detection, license plate recognition, and behavioral pattern analysis. It features user authentication via Replit Auth, three tiered pricing plans with usage-based limits, Square payment integration (ready for configuration), and a comprehensive Super Admin backend for complete site management.

## User Preferences
I want iterative development.
I prefer detailed explanations.
Ask before making major changes.

## System Architecture

### UI/UX Decisions
- **Framework**: React with TypeScript, Wouter for routing, TanStack Query for state.
- **Components & Styling**: Shadcn UI with Radix UI primitives, Tailwind CSS (dark mode optimized for security dashboards).
- **Data Visualization**: Recharts for charts.
- **Design System**:
    - **Colors**: Dark mode palette with deep slate background, elevated card surfaces, blue for primary actions, and specific colors for destructive (red), warning (amber), and success (green) states.
    - **Typography**: Inter (primary), JetBrains Mono (monospaced for license plates), with weights from 400 to 700.

### Technical Implementations
- **Backend**: Node.js with Express.
- **Database**: PostgreSQL (Neon) with Drizzle ORM.
- **Video Processing**:
    - **Frame Extraction**: FFmpeg captures frames every 2 seconds (up to 30 frames per video).
    - **AI Analysis**: GPT-4 Vision (via Replit AI Integrations) performs vehicle detection (type, model, color), license plate OCR (with state identification), and confidence scoring.
- **Threat Assessment Logic**:
    - **Threat Levels**: Critical (5+ appearances OR following patterns with high frequency), High (3-4 appearances AND/OR suspicious patterns), Medium (2 appearances without suspicious patterns), No Threat (single appearance).
    - **Threat Indicators**: High frequency, following patterns (consecutive or near-consecutive frames), surveillance patterns (regular intervals), persistent presence.
    - **Multi-Factor Scoring**: Combines appearance count, temporal patterns, and time span analysis.

### Feature Specifications

#### Core Analysis Features
- **Video Upload**: Drag-and-drop interface supporting MP4, AVI, MOV, MKV, WebM (up to 750MB), with subscription-based limits enforced automatically.
- **Intelligent Threat Analysis**: Advanced pattern detection for high-frequency appearances, following behavior, and surveillance patterns, leading to classified threat levels and detailed reports.
- **PDF Report Generation**: Comprehensive reports including analysis summary, threat assessment overview, vehicle detection statistics, license plate frequency, and detailed vehicle information.
- **Data Visualization**: Dedicated dashboards for threat analysis (default view), vehicle grids, sortable license plate tables, statistics, and a timeline view of detection events.
- **Real-time Updates**: Progress tracking during video processing.

#### Commercial SaaS Features
- **User Authentication**: 
  - **Replit Auth** (OAuth): Google, GitHub, and email/password login for standard users
  - **Local Authentication**: Email/password login for admin accounts and internal users
  - **Role-Based Access Control**: Four user roles (Super Admin, Administrator, Threat Analyst, User)
- **Subscription Management**: Three tiered pricing plans with automatic video limit enforcement.
  - **Starter**: $29/month (5 videos/month) - Entry-level plan for small teams
  - **Professional**: $99/month (20 videos/month) - Advanced features for growing businesses
  - **Enterprise**: $299/month (unlimited videos) - Premium features for large organizations
- **Usage Tracking**: Automatic tracking of video uploads per billing cycle with remaining quota display.
- **Payment Integration**: Square payment system ready for configuration (currently stubbed for development).
- **Super Admin Dashboard**: Complete site management including:
  - User management with role assignment (Super Admin, Administrator, Threat Analyst, User)
  - Subscription overview and management
  - Site-wide analytics (total users, active subscriptions, video analyses)
  - Pricing plan management
- **Role Permissions**:
  - **Super Admin**: Full system access, user/role management, pricing plan configuration
  - **Administrator**: User management, subscription viewing, analytics access (no pricing changes)
  - **Threat Analyst**: Advanced analysis features, enhanced reporting (no admin access)
  - **User**: Standard video upload and analysis (subject to subscription limits)
- **Protected Routes**: Authentication-aware routing that shows landing page to visitors and dashboard to authenticated users.
- **Landing Page**: Professional marketing site with feature highlights, how-it-works section, and CTAs.
- **Pricing Page**: Dynamic pricing display with monthly/yearly toggle (20% yearly discount).

### System Design Choices
- **Database Schema**:
  - **Users**: `users` table with email, firstName, lastName, isAdmin flag, role
  - **Subscriptions**: `subscription_plans`, `user_subscriptions`, `video_usage` for billing and limits
  - **Analysis**: `video_analyses` (videos, status, userId), `detected_vehicles`, `license_plates`
  - **Threat Management**: `threat_types` (threat classifications), `intelligence_features` (analysis capabilities), `analysis_configurations` (algorithm settings)
- **API Endpoints**:
  - **Public**: `/api/subscription-plans` (pricing info)
  - **Authenticated**: `/api/auth/user`, `/api/user/subscription`, `/api/user/usage`, `/api/video-upload`, `/api/video-analyses`
  - **Admin**: `/api/admin/users`, `/api/admin/subscriptions`, `/api/admin/plans`, `/api/admin/video-analyses`
  - **Threat Management**: `/api/admin/threat-types`, `/api/admin/intelligence-features`, `/api/admin/analysis-configurations` (full CRUD operations)
- **Authentication Flow**: Replit Auth (OpenID Connect) → Session-based with PostgreSQL → User record auto-created on first login.
- **Subscription Enforcement**: Video upload checks current period usage against plan limit before processing.
- **Video Processing Flow**: User upload → Subscription check → Backend receives → AI background processing (frame extraction, GPT-4 Vision analysis, thumbnail storage) → Usage increment → Frontend polls for updates → Displays complete analysis.

## External Dependencies
- **Replit Object Storage**: For video files and vehicle thumbnails.
- **GPT-4 Vision**: Via Replit AI Integrations for AI-powered analysis.
- **Replit Auth**: For user authentication (Google, GitHub, email/password).
- **PostgreSQL (Neon)**: For database storage with Drizzle ORM.
- **Square** (Ready): Payment processing integration (API keys to be configured).
- **FFmpeg**: For frame extraction from video files.
- **Uppy**: For robust video file upload handling.
- **PDFKit**: For server-side PDF generation.

## Recent Changes (October 20, 2025)
- ✅ Implemented complete authentication system using Replit Auth and Local Auth
- ✅ Built subscription management with three pricing tiers
- ✅ Created Super Admin dashboard for site management
- ✅ **Added role-based access control (Super Admin, Administrator, Threat Analyst, User)**
- ✅ **Created Super Admin account (alexander.miranda@noxmon.com)**
- ✅ **Implemented dual authentication: OAuth (Replit Auth) + Local (email/password)**
- ✅ Added usage tracking and subscription-based video limits
- ✅ Built commercial frontend (landing page, pricing page, user dashboard, login page)
- ✅ Implemented protected routing based on authentication status
- ✅ Added seed script for initial pricing plans
- ✅ Integrated Square payment system (ready for API key configuration)
- ✅ **Created DIA-inspired counter-surveillance logo**
- ✅ **Built professional commercial website structure with Header and Footer**
- ✅ **Added Features, About, and Contact pages**
- ✅ **Implemented responsive navigation with mobile menu**
- ✅ **Built comprehensive admin backend with fully functional management pages**:
  - Created AdminSidebar with collapsible navigation (4 sections: Overview, User Management, Intelligence & Threats, System)
  - Added Breadcrumb component for contextual navigation
  - **Implemented Users Management page** with role editing, search, and user details
  - **Implemented Subscriptions Management page** with status tracking and billing overview
  - **Implemented Video Analyses page** with filtering, status monitoring, and analytics
  - **Implemented Threat Types management page** (configure threat classifications)
  - **Implemented Intelligence Features management page** (manage analysis capabilities)
  - **Implemented Analysis Configuration management page** (fine-tune detection algorithms)
  - Added complete CRUD API endpoints for all management features
  - Added `updateUserRole` storage method and API endpoint for role management
  - Seeded database with realistic threat management data (5 threat types, 8 features, 3 configs)
  - Fixed authentication bug: upsertUser now preserves admin privileges during OIDC login
  - Updated router to support nested admin routes
- ✅ **Implemented per-user plan override system**:
  - Created database schema and API endpoints for custom video limits and features per user
  - Built User Plan Overrides management page with single and bulk assignment capabilities
  - Added override precedence logic: overrides take priority over default plan limits
- ✅ **Built professional user navigation system**:
  - **Created UserSidebar** with organized sections: Main (Dashboard, Upload), Analysis (My Analyses, Reports), Account (Subscription, Settings), Administration (for admin users)
  - **Created UserLayout** wrapper with top navbar including breadcrumb navigation and theme toggle
  - **Built AnalysesPage**: Professional list view with stats, filters, and search for all user analyses
  - **Built SubscriptionPage**: Comprehensive subscription details with plan info, usage tracking, and billing information
  - **Built SettingsPage**: User profile management with security settings and account information
  - Added usage summary in sidebar footer showing video count and current plan
  - Added unified POST /api/logout endpoint for proper session management
  - Integrated all user routes with consistent navigation layout

## Admin Accounts
- **Super Admin**: alexander.miranda@noxmon.com (Password: Password123@)
  - Login at: `/login` using local authentication
  - Full system access and configuration permissions