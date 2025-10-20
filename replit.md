# Vehicle Threat Analysis System

## Overview
A production-ready AI-powered web application for real-time vehicle detection and license plate recognition from surveillance footage. It leverages GPT-4 Vision to identify vehicles, read license plates, track frequency patterns, and assess threat levels based on appearance rates and behavioral patterns. The system aims to provide comprehensive threat analysis with authentic computer vision capabilities, generating detailed reports for security and surveillance applications.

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
- **Video Upload**: Drag-and-drop interface supporting MP4, AVI, MOV, MKV, WebM (up to 750MB).
- **Intelligent Threat Analysis**: Advanced pattern detection for high-frequency appearances, following behavior, and surveillance patterns, leading to classified threat levels and detailed reports.
- **PDF Report Generation**: Comprehensive reports including analysis summary, threat assessment overview, vehicle detection statistics, license plate frequency, and detailed vehicle information.
- **Data Visualization**: Dedicated dashboards for threat analysis (default view), vehicle grids, sortable license plate tables, statistics, and a timeline view of detection events.
- **Real-time Updates**: Progress tracking during video processing.

### System Design Choices
- **Database Schema**: `video_analyses` (videos, status), `detected_vehicles` (individual detections), `license_plates` (readings).
- **API Endpoints**: CRUD operations for video analyses, and endpoints for object storage and PDF report generation.
- **Video Processing Flow**: User upload → Backend receives → AI background processing (frame extraction, GPT-4 Vision analysis, thumbnail storage) → Frontend polls for updates → Displays complete analysis.

## External Dependencies
- **Replit Object Storage**: For video files and vehicle thumbnails.
- **GPT-4 Vision**: Via Replit AI Integrations for AI-powered analysis.
- **FFmpeg**: For frame extraction from video files.
- **Uppy**: For robust video file upload handling.
- **PDFKit**: For server-side PDF generation.