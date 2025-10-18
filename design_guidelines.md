# Design Guidelines: Vehicle Threat Analysis Platform

## Design Approach
**System-Based Approach**: Security monitoring dashboard inspired by modern observability platforms (Datadog, Grafana) with influences from Linear's clean data presentation. Focus on clarity, real-time data visualization, and operational efficiency.

## Core Design Principles
- **Clarity First**: Information hierarchy prioritizes threat detection and analysis results
- **Dark Mode Native**: Optimized for extended monitoring sessions
- **Data Density**: Efficient use of space without overwhelming users
- **Scannable Results**: Quick visual identification of threats and patterns

## Color Palette

**Dark Mode Primary**:
- Background: 220 15% 8% (deep slate)
- Surface: 220 12% 12% (elevated panels)
- Border: 220 10% 18% (subtle separation)

**Threat Level Indicators**:
- Critical: 0 85% 60% (red for high threats)
- Warning: 38 95% 55% (amber for medium)
- Safe: 142 75% 45% (green for cleared)
- Info: 215 85% 55% (blue for analysis data)

**Text**:
- Primary: 220 10% 95%
- Secondary: 220 8% 70%
- Muted: 220 6% 50%

## Typography
- **Primary Font**: Inter (Google Fonts)
- **Headings**: 600-700 weight, tight leading
- **Body**: 400 weight, 1.5 line height
- **Data/Metrics**: 500 weight, tabular-nums for alignment
- **Code/License Plates**: Mono font for plate numbers

## Layout System
**Spacing Primitives**: 2, 4, 6, 8, 12, 16 (tailwind units)
- Component padding: p-4 to p-6
- Section spacing: space-y-6 to space-y-8
- Card gaps: gap-4

## Component Library

**Navigation**:
- Top bar with upload controls, filter options, and user menu
- Sidebar for saved analyses and search history
- Breadcrumb navigation for multi-video sessions

**Video Player**:
- Large embedded player with playback controls
- Detection overlay showing bounding boxes in real-time
- Timeline scrubber with threat markers
- Frame-by-frame navigation for detailed analysis

**Analysis Dashboard**:
- **Detection Cards**: Grid of detected vehicles with confidence scores, thumbnails, and metadata
- **License Plate Table**: Sortable table with plate numbers, frequency counts, timestamps, confidence levels
- **Statistics Panel**: Vehicle type distribution, most frequent models, threat level summary
- **Timeline Visualization**: Horizontal timeline showing when vehicles appeared

**Data Displays**:
- Cards with rounded corners (rounded-lg)
- Tables with sticky headers and row hover states
- Badge components for confidence scores (0-100%)
- Progress indicators for analysis completion
- Alert banners for high-threat detections

**Upload Interface**:
- Drag-and-drop zone with file type indicators
- Upload progress with ETA
- Queue management for multiple videos

**Filters & Controls**:
- Dropdown filters for vehicle type, confidence threshold, time range
- Search bar for license plate lookup
- Export buttons for reports

## Images
**No hero images needed** - this is a utility dashboard. Use:
- Placeholder thumbnails for detected vehicles (captured frames)
- Icons for vehicle types (sedan, SUV, truck)
- Empty states showing upload instructions

## Layout Structure
- **Header**: 60px height, fixed position with upload button, filters, user menu
- **Main Content**: Two-column layout - video player (60% width) + detection results sidebar (40%)
- **Below Player**: Full-width analysis dashboard with tabs for different views
- **Responsive**: Stack to single column on tablet/mobile

## Interactions
- Hover states on detection cards highlight corresponding timeline position
- Click vehicle thumbnail to jump to that frame in video
- Real-time updates as analysis processes
- Smooth transitions between analysis states