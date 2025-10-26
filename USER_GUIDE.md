# Vehicle Threat Intelligence Platform - User Guide

## Table of Contents

1. [Application Overview](#application-overview)
2. [Getting Started](#getting-started)
3. [Video Analysis Workflow](#video-analysis-workflow)
4. [Understanding AI-Powered Analysis](#understanding-ai-powered-analysis)
5. [Community Intelligence System](#community-intelligence-system)
6. [Investigation Management](#investigation-management)
7. [Threat Management](#threat-management)
8. [Subscription Plans & Features](#subscription-plans--features)
9. [Security Features](#security-features)
10. [Administrative Functions](#administrative-functions)

---

## Application Overview

The Vehicle Threat Intelligence Platform is a commercial SaaS application that leverages advanced AI (GPT-4 Vision) to analyze surveillance footage and identify potential vehicle-based threats. The system provides:

- **AI-Powered Vehicle Detection**: Automatically detect vehicles, read license plates, and classify threat levels
- **Behavioral Pattern Analysis**: Identify suspicious patterns like repeated appearances and temporal clustering
- **Community Intelligence**: Share findings and leverage collective threat data
- **Professional Investigation Tools**: Track threats across multiple analyses with counter-intelligence workflows
- **Comprehensive Reporting**: Generate detailed PDF reports with visualizations and evidence

### Key Capabilities

- Upload surveillance video footage (MP4, AVI, MOV, MKV, WebM up to 750MB)
- Automatic frame extraction and AI analysis
- License plate recognition with OCR confidence scoring
- Vehicle classification (sedan, SUV, truck, van, motorcycle, etc.)
- Threat level assessment (Critical, High, Medium, Low)
- Pattern detection across time periods
- Community threat validation and sharing
- Custom investigation workflows

---

## Getting Started

### Account Creation

1. **Sign Up**: Create an account using Replit Auth or local email/password authentication
2. **Choose a Plan**: Select from Starter (5 videos/month), Professional (25 videos/month), or Enterprise (unlimited)
3. **Enable Security**: Set up two-factor authentication (2FA) for enhanced account protection

### First Video Upload

1. Navigate to **Analyses** page
2. Click **Upload Video**
3. Fill in metadata:
   - **Location**: Where the footage was captured
   - **Recording Date/Time**: When the surveillance occurred
   - **Camera Source**: Camera identifier or location
   - **Weather Conditions**: Environmental context
   - **Custom Tags**: Categorization labels
4. **Optional Route Context**: Describe the surveillance route for better AI analysis
5. Click **Upload and Analyze**

### Understanding Your Dashboard

Your dashboard provides at-a-glance insights:

- **Total Analyses**: Number of videos processed
- **Active Threats**: Vehicles flagged across your analyses
- **Recent Activity**: Latest analysis results
- **Subscription Status**: Current plan and usage limits
- **Quick Actions**: Upload new video, view threats, browse community

---

## Video Analysis Workflow

### Phase 1: Upload and Metadata

**Why metadata matters**: Providing context helps the AI make more accurate threat assessments. Location, time, weather, and route information allow the system to understand normal vs. suspicious patterns.

- **Location Name**: E.g., "Downtown Financial District" or "Residential Suburb"
- **Recording Date/Time**: Precise timestamp for temporal analysis
- **Camera Source**: Identifies the surveillance point
- **Weather**: May affect visibility and vehicle behavior
- **Tags**: Custom labels like "parking-lot", "highway", "checkpoint"

### Phase 2: AI Processing

Once uploaded, the system automatically:

1. **Extracts Frames**: Samples key frames from your video (1 FPS rate)
2. **Vehicle Detection**: GPT-4 Vision identifies all vehicles with bounding boxes
3. **License Plate Recognition**: OCR extracts plate numbers with confidence scores
4. **Vehicle Classification**: Categorizes vehicle types and colors
5. **Pattern Analysis**: Detects vehicles appearing multiple times
6. **Threat Assessment**: Assigns threat levels based on behavior patterns

**Processing Time**: Typically 2-5 minutes for a 1-minute video, depending on complexity.

### Phase 3: Review Results

After processing completes, you can:

- **View Detected Vehicles**: Browse all identified vehicles with thumbnails
- **Check Threat Levels**: See which vehicles triggered threat algorithms
- **Validate Detections**: Rate threat confidence (1-5 stars) to improve AI accuracy
- **Read AI Report**: Comprehensive narrative analysis of findings
- **Download PDF**: Professional report with visualizations and evidence
- **Share to Community**: Make findings available to other users (requires finalization)

### Phase 4: Take Action

Based on findings, you can:

- **Create Investigation**: Track specific threats across multiple videos
- **Request Analyst Review**: Get professional threat analyst assessment
- **Label and Annotate**: Add custom status tags and investigation notes
- **Reference in Community**: Link to similar community-shared analyses
- **Re-analyze**: Create new version with updated AI models

---

## Understanding AI-Powered Analysis

### What Makes AI Analysis Superior?

#### 1. **Automated Pattern Recognition**

Traditional manual review requires watching hours of footage frame-by-frame. AI analysis:

- Processes footage in minutes, not hours
- Detects patterns humans might miss (temporal clustering, route analysis)
- Never experiences fatigue or attention lapses
- Provides consistent, reproducible results

#### 2. **Advanced Computer Vision**

GPT-4 Vision capabilities include:

- **Multi-object tracking**: Simultaneously track dozens of vehicles
- **Contextual understanding**: Recognizes suspicious behaviors (circling, loitering)
- **OCR accuracy**: Reads license plates even with motion blur or poor lighting
- **Vehicle fingerprinting**: Identifies same vehicle across different frames

#### 3. **Confidence Scoring**

Every detection includes confidence metrics:

- **Detection Confidence**: How certain the AI is about vehicle presence
- **OCR Confidence**: Reliability of license plate reading
- **Threat Confidence**: Assessment quality based on pattern strength

**High confidence (>80%)**: Reliable detection, strong evidence
**Medium confidence (50-80%)**: Possible threat, requires validation
**Low confidence (<50%)**: Uncertain, may be false positive

#### 4. **Behavioral Analysis**

The AI doesn't just detect vehicles—it understands behavior:

- **Frequency Analysis**: How many times does a vehicle appear?
- **Temporal Patterns**: Is the vehicle appearing at suspicious intervals?
- **Spatial Analysis**: Does it follow unusual routes or loiter?
- **Correlation**: Does it appear with other suspicious vehicles?

### AI vs. Private Analysis

| Feature | AI Analysis | Manual Review |
|---------|-------------|---------------|
| **Speed** | 2-5 minutes per video | Hours per video |
| **Pattern Detection** | Automatic across all frames | Manual correlation required |
| **Consistency** | 100% consistent methodology | Varies by reviewer |
| **Scalability** | Process hundreds of videos | Limited by human capacity |
| **Cost** | Subscription-based efficiency | High labor costs |
| **Accuracy** | 85-95% with confidence scores | Depends on expertise |
| **Fatigue** | Never tires | Degraded performance over time |

### When to Use Professional Analyst Review

While AI is powerful, human expertise adds value for:

- **Complex scenarios**: Multi-vehicle coordinated activity
- **Legal proceedings**: Court-admissible expert analysis
- **Strategic assessment**: Connecting to broader threat intelligence
- **Quality assurance**: Validating high-stakes findings

You can request analyst review directly from any analysis detail page.

---

## Community Intelligence System

### Why Join the Community?

The Community Intelligence Program allows users to share threat data and leverage collective knowledge. Benefits include:

#### 1. **Access Shared Analyses**

Browse analyses shared by other users to:

- Identify vehicles appearing in multiple locations
- Understand broader threat patterns
- Learn from community validation ratings
- Reference similar cases in your investigations

#### 2. **Validate Threats for AI Training**

Rate threat confidence (1-5 stars) on community analyses:

- **1 Star**: False positive
- **2 Stars**: Low confidence
- **3 Stars**: Possible threat
- **4 Stars**: Likely threat
- **5 Stars**: Verified threat

Your validations improve the AI for everyone.

#### 3. **Earn Community Roles**

Progress through membership tiers:

- **Observer**: Browse community content
- **Contributor**: Share your own analyses
- **Validator**: Rate threats for AI training

#### 4. **Build Reputation**

Your contributions earn recognition:

- Analysis views and upvotes
- Reference counts (how many investigations link to your work)
- Validation accuracy metrics

### How to Enroll

1. Navigate to **Community > Settings**
2. Click **Enroll in Community Program**
3. Review and accept the data sharing consent
4. Configure privacy preferences:
   - Share analyses publicly
   - Share threat validations
   - Share investigation data
   - Public profile visibility
   - AI training data opt-in

### Privacy Controls

You maintain full control over your data:

- **Granular Toggles**: Choose exactly what to share
- **Consent Audit Trail**: View complete history of all data sharing consents
- **Leave Anytime**: One-click exit revokes future sharing (previously shared data remains)
- **Notification Settings**: Control alerts for references and validation activity

### Community Dashboard

Access your community metrics:

- **Contributions**: Analyses shared, validations submitted
- **Impact**: Views, upvotes, references received
- **Validation Queue**: Community analyses awaiting your rating
- **Activity Feed**: Recent community developments

### Sharing Best Practices

When sharing an analysis to the community:

1. **Finalize First**: Ensure your analysis is complete and reviewed
2. **Add Descriptive Title**: Help others understand the context (200 chars max)
3. **Write Clear Description**: Explain what makes this analysis valuable (2000 chars max)
4. **Tag Appropriately**: Use relevant tags for discoverability
5. **Validate Quality**: Rate your own detections for community guidance

---

## Investigation Management

### What is an Investigation?

An investigation is a structured workflow for tracking specific threats across multiple video analyses. Think of it as a case file that:

- **Correlates Evidence**: Links related analyses, documents, and notes
- **Tracks Workflow**: Manages investigation phases from initiation to closure
- **Documents Methods**: Records tactical approaches and methodologies
- **Organizes Findings**: Centralizes all threat-related information

### Creating an Investigation

From any analysis detail page:

1. Click **Create Investigation**
2. Fill in investigation details:
   - **Title**: Descriptive case name
   - **Description**: Investigation objectives and scope
   - **Priority**: Urgent, High, Normal, or Low
   - **Target License Plate**: (Optional) Specific vehicle to track
   - **Target Description**: (Optional) Vehicle characteristics

### Investigation Workspace

The workspace provides five integrated tabs:

#### Overview Tab

Central command for your investigation:

- **Investigation Details**: Title, description, status, priority
- **Quick Stats**: Evidence count, phases completed, tactics employed
- **Linked Analyses**: All video analyses related to this investigation
- **Findings**: Document investigation conclusions
- **Notes**: Additional context and observations

#### Evidence Tab

Manage all investigation evidence:

- **Video Analyses**: Reference specific analyses with timestamps
- **Documents**: Upload supporting files
- **Notes**: Text-based evidence entries
- **External Links**: Reference external resources

Each evidence item includes:
- Type and description
- Date collected
- Source information
- Relevance to investigation

#### Phases Tab

Track sequential investigation workflow:

- **Phase Management**: Create, reorder, and track investigation phases
- **Task Lists**: Break phases into specific tasks with completion tracking
- **Status Tracking**: Not Started, In Progress, Completed
- **Timeline**: Visual progress through investigation lifecycle

Common phases include:
1. Initial Assessment
2. Evidence Collection
3. Pattern Analysis
4. Threat Confirmation
5. Report Generation

#### Tactics Tab

Document counter-intelligence methodologies:

- **Tactic Categories**: 
  - Surveillance Detection
  - Pattern Analysis
  - Network Mapping
  - Threat Assessment
  - Counter-Surveillance
  - Source Validation

- **Methodology Documentation**: Record specific approaches used
- **Effectiveness Tracking**: Note which tactics yielded results

#### Templates Tab

Accelerate investigation setup with pre-configured templates:

**Available Templates:**

1. **Surveillance Detection Route**
   - Identifies counter-surveillance activities
   - 4 phases: Route Planning → Execution → Analysis → Reporting
   - 3 pre-configured tactics

2. **Pattern of Life Analysis**
   - Establishes target behavior baselines
   - 5 phases: Data Collection → Pattern ID → Deviation Detection → Assessment → Documentation
   - 4 analytical tactics

3. **Network Mapping Investigation**
   - Maps vehicle networks and associations
   - 4 phases: Entity ID → Link Analysis → Network Viz → Intel Reporting
   - 3 network analysis tactics

4. **Threat Assessment Protocol**
   - Comprehensive threat evaluation
   - 5 phases: Initial Screening → Risk Analysis → Impact Assessment → Mitigation → Monitoring
   - 4 assessment tactics

**Using Templates:**
Click **Apply** on any template to automatically populate your investigation with phases and tactics. You can then customize as needed.

### Investigation Status Management

- **Active**: Currently under investigation
- **Closed**: Investigation concluded

Close investigations from the Overview tab when complete.

---

## Threat Management

### Unified Threat Intelligence Page

Access comprehensive threat data from **Threats** navigation:

#### Threat Registry Tab

View aggregated threats across ALL your analyses:

- **Automatic Grouping**: System groups vehicles by license plate across all videos
- **Appearance Tracking**: See which analyses each threat appears in
- **Threat Level Calculation**:
  - 1 appearance = Low
  - 2-3 appearances = Medium
  - 4-5 appearances = High
  - 6+ appearances = Critical

- **Click Through**: Navigate directly to any analysis containing the threat

#### Analysis Threats Tab

Manage threats within individual analyses:

- **Multi-Appearance Vehicles**: Vehicles appearing multiple times in same video
- **Custom Labels**: Add status tags and investigation notes
- **Search & Filter**: Find specific threats quickly

### Threat Validation

Rate threat confidence to improve AI accuracy:

1. Navigate to analysis detail page
2. Click **Validate** on any vehicle card
3. Select rating (1-5 stars):
   - 1 Star: False Positive
   - 2 Stars: Low Confidence
   - 3 Stars: Possible Threat
   - 4 Stars: Likely Threat
   - 5 Stars: Verified Threat
4. Add optional validation notes
5. Submit validation

Your validation helps train the AI and provides guidance to the community.

### Analyst Review Requests

For professional threat assessment:

1. Open analysis detail page
2. Click **Request Analyst Review**
3. Provide context and specific questions
4. Track request status
5. Receive expert analysis and recommendations

---

## Subscription Plans & Features

### Plan Comparison

| Feature | Starter | Professional | Enterprise |
|---------|---------|--------------|------------|
| **Monthly Videos** | 5 | 25 | Unlimited |
| **AI Analysis** | ✓ | ✓ | ✓ |
| **PDF Reports** | ✓ | ✓ | ✓ |
| **Community Access** | ✓ | ✓ | ✓ |
| **Investigations** | ✓ | ✓ | ✓ |
| **Threat Tracking** | ✓ | ✓ | ✓ |
| **2FA Security** | ✓ | ✓ | ✓ |
| **Analyst Reviews** | 1/month | 5/month | Unlimited |
| **Priority Support** | - | ✓ | ✓ |
| **API Access** | - | - | ✓ |
| **Custom Integrations** | - | - | ✓ |
| **Dedicated Account Manager** | - | - | ✓ |

### Usage Tracking

Monitor your subscription usage:

- **Dashboard Widget**: Shows videos used vs. limit
- **Upload Warning**: Alert when approaching limit
- **Auto-Reset**: Counters reset on billing cycle
- **Overage Handling**: Contact support for temporary increases

### Upgrading Plans

Change plans anytime:

1. Navigate to **Settings > Subscription**
2. Select new plan tier
3. Confirm payment details
4. Changes take effect immediately
5. Prorated billing adjustments applied

---

## Security Features

### Two-Factor Authentication (2FA)

Enable 2FA for enhanced security:

1. Navigate to **Settings > Security**
2. Click **Enable 2FA**
3. Scan QR code with authenticator app (Google Authenticator, Authy, etc.)
4. Enter verification code
5. Save backup codes securely

**Backup Codes**: 
- 10 single-use codes generated
- Use if you lose access to authenticator
- Download and store securely
- Regenerate anytime

### Password Management

For local authentication users:

- **Strong Password Requirements**: Minimum 8 characters
- **Password Reset**: Email-based recovery flow
- **Session Management**: Active session monitoring
- **Logout All Devices**: Revoke all active sessions

### Secure File Sharing

Share sensitive files with one-time passwords:

1. Upload file to secure storage
2. Generate one-time password
3. Share link and password separately
4. File encrypted with AES-256-GCM
5. Automatic expiration and access logging

---

## Administrative Functions

### Role-Based Access Control

The platform supports four user roles:

#### Super Admin
- Full system access
- User management (create, edit, delete users)
- Subscription plan management
- Threat tuning configuration
- System monitoring and logs
- Unlimited video analysis

#### Administrator
- User management (cannot manage Super Admins)
- View system analytics
- Manage investigation templates
- Unlimited video analysis
- Cannot access threat tuning

#### Threat Analyst
- Review user analysis requests
- Provide professional assessments
- Access all analyses for review
- Standard subscription limits apply

#### User (Standard)
- Upload and analyze videos
- Create investigations
- Participate in community
- Subject to subscription limits

### Admin Dashboard

Super Admins and Admins access comprehensive management:

**User Management:**
- Create new users with role assignment
- Edit user details and permissions
- Delete users (with safeguards)
- Search and filter user accounts
- Real-time user activity monitoring

**Subscription Management:**
- View all active subscriptions
- Override plan limits for specific users
- Track usage across all accounts
- Generate subscription reports

**Threat Configuration:**
- Tune threat detection parameters
- Set severity thresholds
- Configure pattern detection rules
- Adjust AI confidence requirements

**System Monitoring:**
- View activity logs
- Monitor database health
- Track API usage
- Review error reports

**Templates & Features:**
- Manage investigation templates
- Configure feature flags
- Control premium feature access

### Best Practices for Administrators

1. **Regular Audits**: Review user activity and access logs monthly
2. **Backup Codes**: Ensure all admins have 2FA backup codes
3. **Role Minimization**: Grant minimum necessary permissions
4. **Monitor Usage**: Track unusual patterns or excessive API calls
5. **Update Templates**: Keep investigation templates current with evolving threats
6. **User Training**: Provide guidance on community participation and threat validation

---

## Getting Help

### Support Resources

- **Knowledge Base**: Comprehensive articles and tutorials
- **Community Forum**: Connect with other users
- **Video Tutorials**: Step-by-step guides
- **Email Support**: support@yourdomain.com
- **Priority Support**: For Professional and Enterprise subscribers

### Common Questions

**Q: How accurate is the license plate recognition?**
A: OCR accuracy averages 85-95% depending on video quality, lighting, and plate clarity. Each detection includes a confidence score to help you assess reliability.

**Q: Can I re-analyze a video with updated AI models?**
A: Yes! Click "Re-Run Analysis" on any analysis detail page to create a new version with the latest AI improvements. Version comparison tools show what changed.

**Q: What happens to my data if I cancel my subscription?**
A: Your analyses remain accessible in read-only mode. You can export PDF reports and data. Re-subscribing restores full functionality.

**Q: Is my data secure?**
A: Yes. All data is encrypted at rest and in transit. Files use AES-256-GCM encryption. We never share your data without explicit consent. Community participation is opt-in with granular controls.

**Q: How does community validation improve the AI?**
A: Your threat validations create labeled training data. When many users agree on threat assessments, the AI learns to recognize similar patterns with higher confidence.

**Q: Can I use this for legal proceedings?**
A: AI-generated reports provide strong evidence, but consider requesting professional analyst review for court-admissible expert analysis. Consult with legal counsel regarding admissibility in your jurisdiction.

---

## Conclusion

The Vehicle Threat Intelligence Platform combines cutting-edge AI with professional investigation workflows to deliver comprehensive vehicle threat analysis. Whether you're conducting surveillance detection, tracking patterns of life, or building threat networks, the platform provides the tools you need for effective intelligence operations.

**Key Takeaways:**

- AI analysis is faster, more consistent, and more scalable than manual review
- Community intelligence amplifies your capability through collective data
- Structured investigations organize complex multi-source cases
- Professional analyst review adds human expertise where it matters most
- Security and privacy controls keep your data protected

Ready to get started? Upload your first video and experience AI-powered threat intelligence.
