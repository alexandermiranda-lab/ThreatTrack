import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Book,
  Search,
  Shield,
  Users,
  Settings,
  Database,
  Zap,
  Activity,
  Server,
  Code,
  GitBranch,
  HelpCircle,
} from "lucide-react";

export default function AdminDocumentationPage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="container mx-auto p-6 max-w-7xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold" data-testid="heading-admin-documentation">
          Admin & Super Admin Documentation
        </h1>
        <p className="text-muted-foreground text-lg">
          Technical documentation for platform management and configuration
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search admin documentation..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="input-search-admin-docs"
        />
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
          <TabsTrigger value="overview" data-testid="tab-overview">
            <Book className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="roles" data-testid="tab-roles">
            <Users className="w-4 h-4 mr-2" />
            Roles & Permissions
          </TabsTrigger>
          <TabsTrigger value="dashboard" data-testid="tab-dashboard">
            <Settings className="w-4 h-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="user-mgmt" data-testid="tab-user-mgmt">
            <Users className="w-4 h-4 mr-2" />
            User Management
          </TabsTrigger>
          <TabsTrigger value="threat-config" data-testid="tab-threat-config">
            <Zap className="w-4 h-4 mr-2" />
            Threat Config
          </TabsTrigger>
          <TabsTrigger value="database" data-testid="tab-database">
            <Database className="w-4 h-4 mr-2" />
            Database
          </TabsTrigger>
          <TabsTrigger value="architecture" data-testid="tab-architecture">
            <Server className="w-4 h-4 mr-2" />
            Architecture
          </TabsTrigger>
          <TabsTrigger value="api" data-testid="tab-api">
            <Code className="w-4 h-4 mr-2" />
            API Reference
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Admin Dashboard Overview</CardTitle>
              <CardDescription>
                Comprehensive management interface for platform administration
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Access Requirements</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Admin Dashboard access is restricted to users with Administrator or Super Admin roles.
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Super Admin</strong>: Full platform access and configuration</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Administrator</strong>: Organizational management and user oversight</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Dashboard Sections</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Overview</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Dashboard: System statistics and metrics</li>
                      <li>• Activity Logs: Audit trail and user actions</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">User Management</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Users: Account management and roles</li>
                      <li>• Subscriptions: Billing and plan monitoring</li>
                      <li>• Plans: Pricing tier configuration</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Intelligence & Threats</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Threat Types: Classification management</li>
                      <li>• Threat Tuning: Detection parameter tuning</li>
                      <li>• Intelligence Features: Capability toggles</li>
                      <li>• Analysis Config: Algorithm fine-tuning</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">System</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Video Analyses: All analysis results</li>
                      <li>• User Plan Overrides: Custom user limits</li>
                      <li>• Reports: Platform analytics</li>
                      <li>• Database: Health and monitoring</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles & Permissions Tab */}
        <TabsContent value="roles" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Roles & Permission System</CardTitle>
              <CardDescription>Role-based access control (RBAC) implementation</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">User Roles</h3>
                <div className="space-y-4">
                  <div className="border-l-4 border-red-500 pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="destructive">Super Admin</Badge>
                      <h4 className="font-semibold">Full System Access</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Complete platform control with all permissions enabled.
                    </p>
                    <p className="text-sm font-medium">Capabilities:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground mt-1">
                      <li>• User CRUD operations and role assignment</li>
                      <li>• Subscription plan configuration and pricing</li>
                      <li>• Threat type management and detection tuning</li>
                      <li>• Intelligence feature toggles and system configuration</li>
                      <li>• Database administration and monitoring</li>
                      <li>• Platform-wide reports and analytics</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-blue-500 pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="default">Administrator</Badge>
                      <h4 className="font-semibold">Organizational Management</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Manage users and view organizational data.
                    </p>
                    <p className="text-sm font-medium">Capabilities:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground mt-1">
                      <li>• View and manage users (limited role assignment)</li>
                      <li>• View subscription and usage reports</li>
                      <li>• Moderate community content</li>
                      <li>• View activity logs and audit trails</li>
                      <li>• Cannot modify system configuration</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-green-500 pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="default">Threat Analyst</Badge>
                      <h4 className="font-semibold">Professional Analysis</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Expert threat assessment and validation.
                    </p>
                    <p className="text-sm font-medium">Capabilities:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground mt-1">
                      <li>• Review user-submitted analysis requests</li>
                      <li>• Provide expert threat assessments</li>
                      <li>• Validate threat classifications</li>
                      <li>• Generate professional reports</li>
                      <li>• Access to all video analyses for review</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-gray-500 pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary">User</Badge>
                      <h4 className="font-semibold">Standard User</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Standard platform access for video analysis.
                    </p>
                    <p className="text-sm font-medium">Capabilities:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground mt-1">
                      <li>• Upload and analyze videos</li>
                      <li>• Create and manage investigations</li>
                      <li>• Access threat intelligence dashboard</li>
                      <li>• Participate in community (with opt-in)</li>
                      <li>• Manage personal account and subscription</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Permission Implementation</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Permissions are enforced at both the API and UI levels:
                </p>
                <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                  <p className="text-muted-foreground mb-2">// server/permissions.ts</p>
                  <p>export function hasPermission(user, action) {"{"}</p>
                  <p className="pl-4">const rolePermissions = {"{"}</p>
                  <p className="pl-8">super_admin: ['*'],</p>
                  <p className="pl-8">administrator: ['view_users', 'view_reports'],</p>
                  <p className="pl-8">threat_analyst: ['review_analyses'],</p>
                  <p className="pl-8">user: ['upload_video', 'create_investigation']</p>
                  <p className="pl-4">{"}"}</p>
                  <p className="pl-4">return rolePermissions[user.role].includes(action)</p>
                  <p>{"}"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Dashboard Tab */}
        <TabsContent value="dashboard" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Admin Dashboard Features</CardTitle>
              <CardDescription>Detailed breakdown of admin dashboard capabilities</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">User Management</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <p className="font-medium">Create Users:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Assign email, username, and password</li>
                      <li>• Select user role (User, Threat Analyst, Admin)</li>
                      <li>• Set initial subscription plan</li>
                      <li>• Email validation and uniqueness checks</li>
                    </ul>
                    <p className="font-medium mt-3">Edit Users:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Update user information</li>
                      <li>• Change user roles</li>
                      <li>• Modify subscription assignments</li>
                      <li>• Reset passwords</li>
                    </ul>
                    <p className="font-medium mt-3">Delete Users:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Cascade deletion of user data</li>
                      <li>• Confirmation required</li>
                      <li>• Cannot delete Super Admin accounts</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Subscription Plans</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <p className="font-medium">Plan Configuration:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Set plan name and description</li>
                      <li>• Configure video analysis limits</li>
                      <li>• Define pricing (monthly/yearly)</li>
                      <li>• Enable/disable premium features</li>
                    </ul>
                    <p className="font-medium mt-3">Default Plans:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Starter: 5 videos/month</li>
                      <li>• Professional: 25 videos/month</li>
                      <li>• Enterprise: Unlimited videos</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Threat Type Management</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <p className="font-medium">Configure Threat Types:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Define threat categories and names</li>
                      <li>• Set severity levels (Critical, High, Medium, Low)</li>
                      <li>• Assign color coding for UI display</li>
                      <li>• Write threat descriptions</li>
                    </ul>
                    <p className="font-medium mt-3">Default Threat Types:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Surveillance Patterns</li>
                      <li>• Repeated Appearances</li>
                      <li>• Temporal Clustering</li>
                      <li>• Route Patterns</li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Threat Tuning</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm space-y-2">
                    <p className="font-medium">Detection Parameters:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Minimum appearance threshold</li>
                      <li>• Maximum appearance ceiling</li>
                      <li>• Temporal window (hours)</li>
                      <li>• Confidence score requirements</li>
                    </ul>
                    <p className="font-medium mt-3">Per-Severity Tuning:</p>
                    <ul className="space-y-1 text-muted-foreground ml-4">
                      <li>• Critical: 5+ appearances in 24h</li>
                      <li>• High: 3-4 appearances in 48h</li>
                      <li>• Medium: 2 appearances in 72h</li>
                      <li>• Low: Single appearance</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Activity Logs</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  All administrative actions are logged for audit compliance:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>User creation, modification, and deletion</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Role assignment changes</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Subscription plan modifications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Threat configuration updates</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>System configuration changes</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Management Tab */}
        <TabsContent value="user-mgmt" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>User Management Guide</CardTitle>
              <CardDescription>Managing users, roles, and subscriptions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Creating a New User</h3>
                <ol className="space-y-3 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Navigate to <strong>Admin</strong> → <strong>Users</strong></span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Click <strong>Create User</strong> button</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <div>
                      <p className="font-medium">Fill in required fields:</p>
                      <ul className="ml-4 mt-1 space-y-1 text-muted-foreground">
                        <li>• Email: Unique, validated email address</li>
                        <li>• Username: Unique identifier</li>
                        <li>• Password: Minimum 8 characters</li>
                        <li>• Role: User, Threat Analyst, or Administrator</li>
                      </ul>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Optionally assign a subscription plan</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">5</Badge>
                    <span>Click <strong>Create</strong> to save the user</span>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">User Plan Overrides</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Override default plan limits for specific users:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Custom Video Limits</strong>: Set user-specific monthly video quotas</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Feature Access</strong>: Enable premium features for specific users</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Beta Access</strong>: Grant early access to new features</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Trial Extensions</strong>: Extend trial periods for specific accounts</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Best Practices</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Always verify email uniqueness before creating users</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Use strong password requirements (8+ chars, mixed case, numbers)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Assign roles based on least privilege principle</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Review activity logs regularly for suspicious actions</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Never share Super Admin credentials</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Threat Configuration Tab */}
        <TabsContent value="threat-config" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Threat Detection Configuration</CardTitle>
              <CardDescription>Fine-tuning AI threat detection parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Detection Algorithm</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The platform uses pattern-based threat detection with configurable parameters:
                </p>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">Threat Detection Logic:</p>
                  <pre className="text-xs overflow-x-auto">
{`1. Aggregate vehicle appearances across analyses
2. Apply temporal window filter (configurable hours)
3. Count appearances within window
4. Match against severity thresholds:
   - Critical: ≥ minAppearances for critical
   - High: ≥ minAppearances for high
   - Medium: ≥ minAppearances for medium
   - Low: ≥ minAppearances for low
5. Verify confidence score meets minimum
6. Assign highest matching threat level`}
                  </pre>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Tuning Parameters</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Minimum Appearances</p>
                    <p className="text-sm text-muted-foreground">
                      Minimum number of times a vehicle must appear to trigger this severity level.
                      Range: 1-100. Higher values reduce false positives but may miss threats.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Maximum Appearances</p>
                    <p className="text-sm text-muted-foreground">
                      Maximum appearance threshold (optional). Useful for filtering out common vehicles
                      like delivery trucks that appear frequently but aren't threats.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Temporal Window (hours)</p>
                    <p className="text-sm text-muted-foreground">
                      Time window for counting appearances. Range: 1-720 hours (1 hour to 30 days).
                      Shorter windows detect immediate threats, longer windows track persistent surveillance.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Confidence Score</p>
                    <p className="text-sm text-muted-foreground">
                      Minimum AI confidence required for detection. Range: 0.0-1.0. Higher values (0.8+)
                      reduce false positives but may miss valid detections.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Recommended Settings</h3>
                <div className="grid md:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Critical Threats</p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• Min Appearances: 5-7</li>
                      <li>• Temporal Window: 24-48 hours</li>
                      <li>• Confidence: 0.75+</li>
                      <li>• Use Case: Active surveillance</li>
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">High Threats</p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• Min Appearances: 3-4</li>
                      <li>• Temporal Window: 48-72 hours</li>
                      <li>• Confidence: 0.70+</li>
                      <li>• Use Case: Pattern detection</li>
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Medium Threats</p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• Min Appearances: 2</li>
                      <li>• Temporal Window: 72-168 hours</li>
                      <li>• Confidence: 0.65+</li>
                      <li>• Use Case: Monitoring</li>
                    </ul>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Low Threats</p>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• Min Appearances: 1</li>
                      <li>• Temporal Window: N/A</li>
                      <li>• Confidence: 0.60+</li>
                      <li>• Use Case: All detections</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Database Tab */}
        <TabsContent value="database" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Database Management</CardTitle>
              <CardDescription>PostgreSQL database monitoring and maintenance</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Database Schema</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The platform uses PostgreSQL (Neon) with Drizzle ORM. Key tables include:
                </p>
                <div className="grid md:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">users</p>
                    <p className="text-muted-foreground">User accounts, authentication, roles</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">subscriptionPlans</p>
                    <p className="text-muted-foreground">Plan definitions and pricing</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">videoAnalyses</p>
                    <p className="text-muted-foreground">Video uploads and AI analysis results</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">detectedVehicles</p>
                    <p className="text-muted-foreground">Individual vehicle detections</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">investigations</p>
                    <p className="text-muted-foreground">Custom threat investigations</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">crossAnalysisCorrelations</p>
                    <p className="text-muted-foreground">Multi-video correlation results</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">threatRegistry</p>
                    <p className="text-muted-foreground">User threat watchlists</p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium mb-1">secureFileShares</p>
                    <p className="text-muted-foreground">Encrypted file sharing records</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Database Monitoring</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The Database page provides real-time statistics:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Table Sizes</strong>: Row counts and storage usage</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Index Health</strong>: Index usage and efficiency</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Query Performance</strong>: Slow query identification</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Connection Stats</strong>: Active connections and pool usage</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Maintenance Tasks</h3>
                <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                  <p className="font-medium">Regular Maintenance:</p>
                  <ul className="space-y-1 text-muted-foreground ml-4">
                    <li>• Weekly: Review slow queries and optimize indexes</li>
                    <li>• Monthly: Analyze table bloat and run VACUUM if needed</li>
                    <li>• Quarterly: Review and archive old video analyses</li>
                    <li>• As needed: Update table statistics with ANALYZE</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Architecture Tab */}
        <TabsContent value="architecture" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Architecture</CardTitle>
              <CardDescription>Technical implementation details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Technology Stack</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Frontend</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• React 18 with TypeScript</li>
                      <li>• Wouter for routing</li>
                      <li>• TanStack Query for state management</li>
                      <li>• Shadcn UI + Radix UI components</li>
                      <li>• Tailwind CSS for styling</li>
                      <li>• Recharts for data visualization</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Backend</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Node.js with Express</li>
                      <li>• TypeScript for type safety</li>
                      <li>• Drizzle ORM for database</li>
                      <li>• PostgreSQL (Neon) database</li>
                      <li>• Replit Object Storage</li>
                      <li>• Session-based authentication</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">AI & Processing</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• GPT-4 Vision for vehicle detection</li>
                      <li>• GPT-4o for threat analysis</li>
                      <li>• FFmpeg for frame extraction</li>
                      <li>• OCR for license plate reading</li>
                      <li>• Pattern detection algorithms</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Security</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• bcryptjs password hashing</li>
                      <li>• TOTP-based 2FA (Speakeasy)</li>
                      <li>• AES-256-GCM file encryption</li>
                      <li>• HTTPS/TLS for all traffic</li>
                      <li>• Role-based access control</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Video Processing Pipeline</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">1. Upload & Validation</p>
                    <p className="text-sm text-muted-foreground">
                      Video uploaded via Uppy, validated (format, size), stored in object storage.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">2. Frame Extraction</p>
                    <p className="text-sm text-muted-foreground">
                      FFmpeg extracts frames at optimized intervals (every 2-3 seconds).
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">3. AI Analysis</p>
                    <p className="text-sm text-muted-foreground">
                      GPT-4 Vision analyzes each frame for vehicles, license plates, and characteristics.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">4. Threat Assessment</p>
                    <p className="text-sm text-muted-foreground">
                      Pattern detection and threat classification based on configured parameters.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">5. Report Generation</p>
                    <p className="text-sm text-muted-foreground">
                      GPT-4o generates comprehensive threat analysis report with recommendations.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Correlation Engine</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Multi-video correlation system (server/correlationEngine.ts):
                </p>
                <div className="bg-muted p-4 rounded-lg">
                  <pre className="text-xs overflow-x-auto">
{`// Correlation algorithm
1. Aggregate vehicles from all analyses in investigation
2. Group by license plate (exact match)
3. Group by vehicle characteristics (similar match)
4. Calculate temporal patterns:
   - Time span between first/last appearance
   - Appearance frequency
5. Detect threat escalation:
   - Compare threat levels across time
   - Flag increasing threat patterns
6. Extract location patterns and estimate routes
7. Assign confidence scores based on match quality
8. Store correlations in database`}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* API Reference Tab */}
        <TabsContent value="api" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>API Reference</CardTitle>
              <CardDescription>RESTful API endpoints and authentication</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Authentication</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  All API endpoints (except public routes) require authentication via session cookie.
                </p>
                <div className="bg-muted p-4 rounded-lg font-mono text-sm">
                  <p className="text-muted-foreground mb-2">POST /api/login</p>
                  <p>{"{"} email: string, password: string {"}"}</p>
                  <p className="text-muted-foreground mt-3 mb-2">POST /api/logout</p>
                  <p>No body required</p>
                  <p className="text-muted-foreground mt-3 mb-2">GET /api/auth/user</p>
                  <p>Returns current user object with role</p>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Admin Endpoints</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">User Management</p>
                    <div className="space-y-1 text-sm">
                      <p className="font-mono">GET /api/admin/users</p>
                      <p className="font-mono">POST /api/admin/users</p>
                      <p className="font-mono">PATCH /api/admin/users/:id</p>
                      <p className="font-mono">DELETE /api/admin/users/:id</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Threat Configuration</p>
                    <div className="space-y-1 text-sm">
                      <p className="font-mono">GET /api/admin/threat-types</p>
                      <p className="font-mono">POST /api/admin/threat-types</p>
                      <p className="font-mono">GET /api/admin/threat-tuning</p>
                      <p className="font-mono">PATCH /api/admin/threat-tuning/:id</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">Subscription Plans</p>
                    <div className="space-y-1 text-sm">
                      <p className="font-mono">GET /api/admin/plans</p>
                      <p className="font-mono">POST /api/admin/plans</p>
                      <p className="font-mono">PATCH /api/admin/plans/:id</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Correlation API</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">POST /api/investigations/:id/correlate</p>
                    <p className="text-sm text-muted-foreground mb-2">
                      Runs correlation analysis on all analyses in the investigation
                    </p>
                    <div className="bg-muted p-2 rounded text-xs font-mono">
                      <p>Request: No body</p>
                      <p className="mt-2">Response:</p>
                      <p>{"{"} correlations: CrossAnalysisCorrelation[] {"}"}</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <p className="font-medium text-sm mb-2">GET /api/investigations/:id/correlations</p>
                    <p className="text-sm text-muted-foreground mb-2">
                      Retrieves existing correlation results
                    </p>
                    <div className="bg-muted p-2 rounded text-xs font-mono">
                      <p>Response:</p>
                      <p>{"{"} correlations: CrossAnalysisCorrelation[] {"}"}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Error Responses</h3>
                <div className="space-y-2 text-sm">
                  <p className="font-mono">401 Unauthorized: Not authenticated</p>
                  <p className="font-mono">403 Forbidden: Insufficient permissions</p>
                  <p className="font-mono">404 Not Found: Resource doesn't exist</p>
                  <p className="font-mono">409 Conflict: Duplicate resource</p>
                  <p className="font-mono">500 Internal Server Error: Server error</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="bg-muted/50">
        <CardContent className="p-6 text-center">
          <HelpCircle className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-2">Need Technical Support?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            For technical issues or system configuration help, contact the development team.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
