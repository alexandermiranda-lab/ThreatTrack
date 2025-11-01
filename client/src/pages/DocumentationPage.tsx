import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Book,
  Search,
  Shield,
  Video,
  Users,
  Target,
  FileText,
  Settings,
  Star,
  Lock,
  HelpCircle,
  Sparkles,
  Network,
  AlertCircle,
  Clock,
  Info,
} from "lucide-react";

export default function DocumentationPage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // Handle URL hash navigation
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1); // Remove the # character
      
      // Map hash to tab value
      const tabMapping: Record<string, string> = {
        'overview': 'overview',
        'getting-started': 'getting-started',
        'video-analysis': 'video-analysis',
        'ai-analysis': 'ai-analysis',
        'investigations': 'investigations',
        'correlations': 'correlations',
        'community': 'community',
        'threats': 'threats',
        'security': 'security',
      };

      if (hash && tabMapping[hash]) {
        setActiveTab(tabMapping[hash]);
        
        // Scroll to processing-times section if we're on video-analysis
        if (hash === 'video-analysis') {
          setTimeout(() => {
            const processingTimesElement = document.getElementById('processing-times');
            if (processingTimesElement) {
              processingTimesElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 100);
        }
      }
    };

    // Handle hash on initial load
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Check if user has active subscription
  const hasActiveSubscription = user?.subscription?.status === "active";

  if (!hasActiveSubscription) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] p-6">
        <Alert className="max-w-2xl">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Subscription Required</AlertTitle>
          <AlertDescription>
            You need an active subscription to access the platform documentation. Please upgrade your account to continue.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="h-full w-full p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold" data-testid="heading-documentation">Documentation</h1>
        <p className="text-muted-foreground text-lg">
          Comprehensive guide to the Vehicle Threat Intelligence Platform
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search documentation..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-testid="input-search-docs"
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-9">
          <TabsTrigger value="overview" data-testid="tab-overview">
            <Book className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="getting-started" data-testid="tab-getting-started">
            <Sparkles className="w-4 h-4 mr-2" />
            Getting Started
          </TabsTrigger>
          <TabsTrigger value="video-analysis" data-testid="tab-video-analysis">
            <Video className="w-4 h-4 mr-2" />
            Video Analysis
          </TabsTrigger>
          <TabsTrigger value="ai-analysis" data-testid="tab-ai-analysis">
            <Target className="w-4 h-4 mr-2" />
            AI Analysis
          </TabsTrigger>
          <TabsTrigger value="investigations" data-testid="tab-investigations">
            <FileText className="w-4 h-4 mr-2" />
            Investigations
          </TabsTrigger>
          <TabsTrigger value="correlations" data-testid="tab-correlations">
            <Network className="w-4 h-4 mr-2" />
            Correlations
          </TabsTrigger>
          <TabsTrigger value="community" data-testid="tab-community">
            <Users className="w-4 h-4 mr-2" />
            Community
          </TabsTrigger>
          <TabsTrigger value="threats" data-testid="tab-threats">
            <Shield className="w-4 h-4 mr-2" />
            Threat Mgmt
          </TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security">
            <Lock className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Application Overview</CardTitle>
              <CardDescription>
                The Vehicle Threat Intelligence Platform leverages advanced AI to analyze surveillance footage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Key Capabilities</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex gap-3">
                    <Video className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">AI-Powered Vehicle Detection</p>
                      <p className="text-sm text-muted-foreground">
                        Automatically detect vehicles, read license plates, and classify threat levels
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Target className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Behavioral Pattern Analysis</p>
                      <p className="text-sm text-muted-foreground">
                        Identify suspicious patterns like repeated appearances and temporal clustering
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Users className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Community Intelligence</p>
                      <p className="text-sm text-muted-foreground">
                        Share findings and leverage collective threat data
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <FileText className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Professional Investigation Tools</p>
                      <p className="text-sm text-muted-foreground">
                        Track threats across multiple analyses with counter-intelligence workflows
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Network className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Multi-Video Correlation</p>
                      <p className="text-sm text-muted-foreground">
                        Detect vehicles appearing across multiple camera feeds and analyses
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Shield className="w-5 h-5 text-primary mt-0.5" />
                    <div>
                      <p className="font-medium">Comprehensive Reporting</p>
                      <p className="text-sm text-muted-foreground">
                        Generate detailed PDF reports with visualizations and evidence
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Platform Features</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Upload surveillance video footage (MP4, AVI, MOV, MKV, WebM up to 750MB)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Automatic frame extraction and AI analysis powered by GPT-4 Vision</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>License plate recognition with OCR confidence scoring</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Vehicle classification (sedan, SUV, truck, van, motorcycle, etc.)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Threat level assessment (Critical, High, Medium, Low)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Pattern detection across time periods and multiple analyses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Community threat validation and sharing system</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Custom investigation workflows with evidence management</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Getting Started Tab */}
        <TabsContent value="getting-started" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>Begin your journey with the platform</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Account Creation</h3>
                <ol className="space-y-3 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <div>
                      <p className="font-medium">Sign Up</p>
                      <p className="text-muted-foreground">Create an account using Replit Auth or local email/password authentication</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <div>
                      <p className="font-medium">Choose a Plan</p>
                      <p className="text-muted-foreground">Select from Starter (5 videos/month), Professional (25 videos/month), or Enterprise (unlimited)</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <div>
                      <p className="font-medium">Enable Security</p>
                      <p className="text-muted-foreground">Set up two-factor authentication (2FA) for enhanced account protection</p>
                    </div>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">First Video Upload</h3>
                <ol className="space-y-3 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Navigate to the <strong>Upload</strong> page from the sidebar</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Click <strong>Upload Video</strong> and select your surveillance footage</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <div>
                      <p className="font-medium">Fill in metadata:</p>
                      <ul className="ml-4 mt-1 space-y-1 text-muted-foreground">
                        <li>• Location: Where the footage was captured</li>
                        <li>• Recording Date/Time: When surveillance occurred</li>
                        <li>• Camera Source: Camera identifier or location</li>
                        <li>• Weather Conditions: Environmental context</li>
                        <li>• Custom Tags: Categorization labels</li>
                      </ul>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Click <strong>Start Analysis</strong> to begin AI processing</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">5</Badge>
                    <span>Monitor progress on the <strong>Intelligence Analysis</strong> page</span>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Dashboard Overview</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  After logging in, you'll see your personalized dashboard with:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Recent Analyses</strong>: Your latest video analyses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Active Investigations</strong>: Ongoing threat investigations</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Threat Alerts</strong>: Critical threat notifications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Usage Statistics</strong>: Video analysis quota and plan limits</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Quick Actions</strong>: Upload, create investigation, view threats</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Video Analysis Tab */}
        <TabsContent value="video-analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Video Analysis Workflow</CardTitle>
              <CardDescription>Understanding the four-phase analysis process</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Analysis Phases</h3>
                <div className="space-y-6">
                  <div className="border-l-4 border-primary pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge>Phase 1</Badge>
                      <h4 className="font-semibold">Upload and Metadata</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Upload video file (supported formats: MP4, AVI, MOV, MKV, WebM)</li>
                      <li>• Provide contextual metadata (location, time, camera source)</li>
                      <li>• Add custom tags for categorization</li>
                      <li>• System validates file format and size (max 750MB)</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-primary pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge>Phase 2</Badge>
                      <h4 className="font-semibold">AI Processing</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• FFmpeg extracts frames at optimized intervals</li>
                      <li>• GPT-4 Vision analyzes each frame for vehicles</li>
                      <li>• License plates detected using OCR technology</li>
                      <li>• Vehicle characteristics identified (make, model, color, type)</li>
                      <li>• Processing time varies based on video length (typically 2-5 minutes)</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-primary pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge>Phase 3</Badge>
                      <h4 className="font-semibold">Review Results</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• View all detected vehicles in sortable table</li>
                      <li>• Filter by threat level, vehicle type, or license plate</li>
                      <li>• Examine individual vehicle details and thumbnails</li>
                      <li>• Review AI-generated threat assessments</li>
                      <li>• Check confidence scores for detections</li>
                    </ul>
                  </div>

                  <div className="border-l-4 border-primary pl-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge>Phase 4</Badge>
                      <h4 className="font-semibold">Take Action</h4>
                    </div>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Export analysis results as PDF report</li>
                      <li>• Add threats to investigation for tracking</li>
                      <li>• Share findings with community (optional)</li>
                      <li>• Request professional analyst review</li>
                      <li>• Add vehicles to threat registry for monitoring</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div id="processing-times">
                <h3 className="text-lg font-semibold mb-3">Processing Times</h3>
                <Alert className="mb-4">
                  <Clock className="h-4 w-4" />
                  <AlertDescription>
                    Video processing time typically ranges from <strong>1-2x the video duration</strong>. 
                    For example, a 5-minute video will take approximately 5-10 minutes to fully process.
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-sm mb-2">Average Processing Times by Video Size</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border rounded-lg">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="text-left p-3 border-b">File Size</th>
                            <th className="text-left p-3 border-b">Typical Duration</th>
                            <th className="text-left p-3 border-b">Estimated Processing Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b">
                            <td className="p-3">100 MB</td>
                            <td className="p-3">~1 minute</td>
                            <td className="p-3 text-muted-foreground">1-2.5 minutes</td>
                          </tr>
                          <tr className="border-b">
                            <td className="p-3">250 MB</td>
                            <td className="p-3">~2.5 minutes</td>
                            <td className="p-3 text-muted-foreground">2-6 minutes</td>
                          </tr>
                          <tr className="border-b">
                            <td className="p-3">500 MB</td>
                            <td className="p-3">~5 minutes</td>
                            <td className="p-3 text-muted-foreground">3-11 minutes</td>
                          </tr>
                          <tr>
                            <td className="p-3">750 MB (max)</td>
                            <td className="p-3">~7.5 minutes</td>
                            <td className="p-3 text-muted-foreground">5-16 minutes</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-sm mb-2">What Affects Processing Speed?</h4>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <div>
                          <span className="font-medium">Video Resolution:</span>
                          <span className="text-muted-foreground ml-1">
                            720p processes ~30% faster than 1080p; 480p is ~50% faster
                          </span>
                        </div>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <div>
                          <span className="font-medium">Frame Density:</span>
                          <span className="text-muted-foreground ml-1">
                            Videos with more activity require more AI analysis time
                          </span>
                        </div>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <div>
                          <span className="font-medium">Server Load:</span>
                          <span className="text-muted-foreground ml-1">
                            Processing may take longer during peak usage times
                          </span>
                        </div>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <div>
                          <span className="font-medium">AI Complexity:</span>
                          <span className="text-muted-foreground ml-1">
                            Frame extraction is fast; GPT-4 Vision analysis takes most of the time
                          </span>
                        </div>
                      </li>
                    </ul>
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Tip:</strong> You can safely navigate away from the analysis page while processing. 
                      We'll keep your analysis running in the background, and you can check progress anytime 
                      from the Intelligence Analysis page.
                    </AlertDescription>
                  </Alert>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Best Practices</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Video Quality</strong>: Use clear, high-resolution footage for best results</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Lighting</strong>: Daytime footage provides better plate recognition</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Camera Angle</strong>: Front or rear angles work best for license plates</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Metadata</strong>: Accurate location and time data improves pattern analysis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>File Size</strong>: Compress large files while maintaining quality</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI Analysis Tab */}
        <TabsContent value="ai-analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Understanding AI-Powered Analysis</CardTitle>
              <CardDescription>How GPT-4 Vision analyzes your surveillance footage</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Advanced Computer Vision Capabilities</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Vehicle Detection</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Identifies vehicles in complex scenes</li>
                      <li>• Classifies vehicle types accurately</li>
                      <li>• Extracts make, model, and color</li>
                      <li>• Detects partial or obscured vehicles</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">License Plate Recognition</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• OCR technology reads plate numbers</li>
                      <li>• Confidence scoring for each reading</li>
                      <li>• Handles various plate formats</li>
                      <li>• Works in challenging conditions</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Threat Assessment</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Analyzes behavioral patterns</li>
                      <li>• Detects suspicious activities</li>
                      <li>• Assigns threat levels (Critical to Low)</li>
                      <li>• Identifies repeated appearances</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Pattern Recognition</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Temporal clustering detection</li>
                      <li>• Route pattern analysis</li>
                      <li>• Behavioral anomaly identification</li>
                      <li>• Cross-analysis correlation</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Confidence Scoring System</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Each detection includes a confidence score indicating AI certainty:
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <Badge variant="default">90-100%</Badge>
                    <span className="text-sm">Very High Confidence - Excellent detection quality</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="secondary">75-89%</Badge>
                    <span className="text-sm">High Confidence - Reliable detection</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">60-74%</Badge>
                    <span className="text-sm">Moderate Confidence - Manual verification recommended</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">Below 60%</Badge>
                    <span className="text-sm">Low Confidence - Review carefully</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Behavioral Analysis</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The AI identifies suspicious patterns including:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Repeated Appearances</strong>: Same vehicle detected multiple times</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Temporal Clustering</strong>: Vehicle appearing at unusual times or patterns</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Route Patterns</strong>: Consistent paths indicating surveillance or tracking</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Anomalous Behavior</strong>: Unusual vehicle movements or positioning</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Investigations Tab */}
        <TabsContent value="investigations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Investigation Management</CardTitle>
              <CardDescription>Track threats across multiple video analyses</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Creating an Investigation</h3>
                <ol className="space-y-3 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Navigate to <strong>Investigations</strong> page</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Click <strong>New Investigation</strong></span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <div>
                      <p className="font-medium">Fill in details:</p>
                      <ul className="ml-4 mt-1 space-y-1 text-muted-foreground">
                        <li>• Name: Descriptive title</li>
                        <li>• Description: Investigation context</li>
                        <li>• Priority: Critical, High, Medium, Low</li>
                        <li>• Target Type: License plate, vehicle description, or location</li>
                        <li>• Target Value: Specific identifier</li>
                      </ul>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Click <strong>Create Investigation</strong></span>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Investigation Workspace</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Each investigation includes comprehensive tabs for organization:
                </p>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Overview</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      View investigation details, linked analyses, and summary information. Add or remove video analyses.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Network className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Correlations</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Run cross-analysis correlation to detect vehicles appearing across multiple analyses. View summary statistics and detailed correlation results.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Evidence</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Collect and organize all investigation evidence including notes, external links, and video analysis references.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Phases</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Structure your investigation into phases with tasks, findings, and notes. Track progress through each phase.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Tactics</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Apply counter-intelligence tactics like surveillance detection, pattern analysis, and threat assessment.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-center gap-2 mb-2">
                      <Book className="w-4 h-4 text-primary" />
                      <h4 className="font-semibold">Templates</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Use pre-built investigation templates for common scenarios like stalking, surveillance, or theft.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Correlations Tab */}
        <TabsContent value="correlations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Multi-Video Correlation Analysis</CardTitle>
              <CardDescription>Detect vehicles appearing across multiple camera feeds</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">What is Correlation Analysis?</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The correlation engine analyzes all video analyses within an investigation to identify:
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Exact License Plate Matches</strong>: Same vehicle appearing in multiple analyses</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Similar Vehicles</strong>: Matching make, model, and color across footage</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Temporal Patterns</strong>: Time-based appearance patterns and frequency</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Threat Escalation</strong>: Vehicles with increasing threat levels over time</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span><strong>Location Patterns</strong>: Geographic tracking and route estimation</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Running Correlation Analysis</h3>
                <ol className="space-y-3 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Add at least 2 video analyses to your investigation</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Navigate to the <strong>Correlations</strong> tab</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <span>Click <strong>Run Correlation Analysis</strong></span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Review summary statistics and detailed correlation results</span>
                  </li>
                </ol>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Understanding Results</h3>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <h4 className="font-semibold mb-2">Summary Statistics</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Total Matches: Number of correlated vehicles found</li>
                      <li>• Exact Plate Matches: Vehicles with identical license plates</li>
                      <li>• Threat Escalations: Vehicles with increasing threat levels</li>
                      <li>• High Frequency: Vehicles appearing 3 or more times</li>
                    </ul>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <h4 className="font-semibold mb-2">Correlation Cards</h4>
                    <p className="text-sm text-muted-foreground mb-2">Each correlation shows:</p>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• License plate (if available)</li>
                      <li>• Match type (exact plate, similar vehicle, temporal pattern)</li>
                      <li>• Vehicle description and characteristics</li>
                      <li>• Number of appearances and analyses</li>
                      <li>• Maximum threat level detected</li>
                      <li>• Locations and estimated route</li>
                      <li>• Time span between first and last appearance</li>
                      <li>• Confidence score for the correlation</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Use Cases</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Multi-Camera Surveillance</strong>: Track vehicles across multiple camera feeds</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Route Documentation</strong>: Combine footage from different locations along a route</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Pattern Detection</strong>: Identify repeated surveillance or stalking behavior</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span><strong>Threat Tracking</strong>: Monitor escalating threats over time and location</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Community Tab */}
        <TabsContent value="community" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Community Intelligence System</CardTitle>
              <CardDescription>Collaborate and share threat intelligence</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Community Features</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Analysis Sharing</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Share your video analyses publicly</li>
                      <li>• Version control for updates</li>
                      <li>• Upvote/downvote system</li>
                      <li>• Reference analyses in investigations</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Threat Validation</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• 5-star threat validation system</li>
                      <li>• Community consensus building</li>
                      <li>• Expert validator ratings</li>
                      <li>• Validation history tracking</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Discussion Forum</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Public and member-only categories</li>
                      <li>• Post types: discussion, question, guide, alert</li>
                      <li>• Reactions, comments, and moderation</li>
                      <li>• Best practices sharing</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-lg border">
                    <h4 className="font-semibold mb-2">Privacy Controls</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li>• Opt-in participation program</li>
                      <li>• Granular privacy settings</li>
                      <li>• GDPR-style consent management</li>
                      <li>• Control sharing preferences</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Community Roles</h3>
                <div className="space-y-3">
                  <div className="flex gap-3">
                    <Badge variant="outline">Observer</Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium">View shared analyses and discussions</p>
                      <p className="text-sm text-muted-foreground">Basic community access for browsing</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Badge variant="default">Contributor</Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Share analyses and participate in discussions</p>
                      <p className="text-sm text-muted-foreground">Full community participation rights</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Badge variant="default"><Star className="w-3 h-3 mr-1" />Validator</Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Validate threat levels and quality assessments</p>
                      <p className="text-sm text-muted-foreground">Trusted experts with validation privileges</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Badge variant="default">Moderator</Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Moderate discussions and content</p>
                      <p className="text-sm text-muted-foreground">30+ granular moderation permissions</p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Joining the Community</h3>
                <ol className="space-y-2 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Navigate to <strong>Community</strong> &gt; <strong>Settings</strong></span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Review and accept the community participation agreement</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <span>Configure your privacy preferences and sharing settings</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Select notification preferences</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">5</Badge>
                    <span>Start as Observer, upgrade to Contributor when ready</span>
                  </li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Threats Tab */}
        <TabsContent value="threats" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Threat Management</CardTitle>
              <CardDescription>Monitor and manage identified threats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Unified Threat Intelligence</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Access aggregated threat data from all your analyses in one centralized location.
                </p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>View all detected threats grouped by license plate</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Dynamic threat levels based on appearance frequency</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Filter by threat level, vehicle type, or date range</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Label and categorize threats for organization</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>Track threat history across multiple analyses</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Threat Registry</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Add high-priority threats to your personal registry for ongoing monitoring.
                </p>
                <div className="space-y-2 text-sm">
                  <p className="font-medium">Registry Features:</p>
                  <ul className="space-y-1 text-muted-foreground ml-4">
                    <li>• Store vehicle information (plate, make, model, color)</li>
                    <li>• Assign threat levels and categories</li>
                    <li>• Add detailed notes and observations</li>
                    <li>• Link to related video analyses</li>
                    <li>• Create investigations directly from registry entries</li>
                  </ul>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Pattern Detection</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  The system automatically detects surveillance patterns across your analyses. Pattern detection requires multiple videos with proper metadata.
                </p>
                
                <Alert className="mb-4">
                  <Info className="h-4 w-4" />
                  <AlertTitle>What's Needed for Pattern Detection</AlertTitle>
                  <AlertDescription>
                    <ul className="mt-2 space-y-1 text-sm">
                      <li>• At least 2-3 completed video analyses</li>
                      <li>• Location metadata (GPS coordinates or location names)</li>
                      <li>• Recording timestamps (when video was captured)</li>
                      <li>• Same vehicles appearing across multiple analyses</li>
                    </ul>
                  </AlertDescription>
                </Alert>

                <div className="space-y-4">
                  <div className="p-3 rounded-lg border">
                    <div className="flex items-start gap-2 mb-2">
                      <Clock className="w-4 h-4 text-primary mt-0.5" />
                      <h4 className="font-semibold">Time-Based Patterns</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Detects vehicles appearing at recurring time windows (e.g., every Tuesday at 3 PM).
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <strong>Requires:</strong> Multiple analyses with "Recorded At" timestamps showing when surveillance footage was captured.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-start gap-2 mb-2">
                      <Target className="w-4 h-4 text-primary mt-0.5" />
                      <h4 className="font-semibold">Location Clusters</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Identifies vehicles appearing across multiple locations, indicating potential surveillance networks.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <strong>Requires:</strong> Analyses with GPS coordinates (latitude/longitude) or location names filled in.
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border">
                    <div className="flex items-start gap-2 mb-2">
                      <Network className="w-4 h-4 text-primary mt-0.5" />
                      <h4 className="font-semibold">Behavioral Patterns</h4>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">
                      Analyzes vehicle behavior for suspicious patterns like evasive driving, frequent returns, or coordinated movements.
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <strong>Requires:</strong> Multiple analyses to establish behavioral baselines and detect anomalies.
                    </p>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-lg bg-muted/50">
                  <p className="text-sm font-medium mb-2">How to Enable Pattern Detection:</p>
                  <ol className="space-y-1 text-sm text-muted-foreground">
                    <li>1. Upload videos and add metadata during upload (location, timestamp)</li>
                    <li>2. Complete at least 2-3 video analyses</li>
                    <li>3. Ensure same vehicles appear in multiple videos</li>
                    <li>4. Visit <strong>Threat Intelligence</strong> to view detected patterns</li>
                  </ol>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Analyst Review Request</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Request professional threat analyst review for complex or high-priority cases.
                </p>
                <ol className="space-y-2 text-sm">
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">1</Badge>
                    <span>Navigate to video analysis detail page</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">2</Badge>
                    <span>Click <strong>Request Analyst Review</strong></span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">3</Badge>
                    <span>Provide context and specific concerns</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">4</Badge>
                    <span>Analyst reviews and provides expert assessment</span>
                  </li>
                  <li className="flex gap-3">
                    <Badge variant="outline" className="h-6">5</Badge>
                    <span>Receive detailed findings and recommendations</span>
                  </li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Security Features</CardTitle>
              <CardDescription>Enterprise-grade security for your data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-3">Two-Factor Authentication (2FA)</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Add an extra layer of security to your account with TOTP-based 2FA.
                </p>
                <div className="space-y-3">
                  <div className="p-3 rounded-lg border">
                    <h4 className="font-semibold mb-2">Enabling 2FA</h4>
                    <ol className="space-y-1 text-sm text-muted-foreground">
                      <li>1. Navigate to Account Settings</li>
                      <li>2. Click "Enable Two-Factor Authentication"</li>
                      <li>3. Scan QR code with authenticator app (Google Authenticator, Authy)</li>
                      <li>4. Enter verification code to confirm setup</li>
                      <li>5. Save backup codes securely</li>
                    </ol>
                  </div>
                  <div className="p-3 rounded-lg border">
                    <h4 className="font-semibold mb-2">Backup Codes</h4>
                    <p className="text-sm text-muted-foreground">
                      10 single-use backup codes are generated for account recovery. Store these securely offline.
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Password Security</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>bcrypt password hashing for secure storage</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Minimum 8 characters with complexity requirements</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Password reset via secure email link</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Session timeout after inactivity</span>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Secure File Sharing</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Share analysis results securely with AES-256-GCM encryption and OTP protection.
                </p>
                <div className="space-y-2 text-sm">
                  <p className="font-medium">Creating Secure Shares:</p>
                  <ol className="space-y-1 text-muted-foreground ml-4">
                    <li>1. Navigate to analysis detail page</li>
                    <li>2. Click "Create Secure Share"</li>
                    <li>3. Set recipient email and expiration date</li>
                    <li>4. System generates encrypted share link</li>
                    <li>5. Recipient receives OTP via email</li>
                    <li>6. Access granted with valid OTP</li>
                  </ol>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Data Protection</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>End-to-end encryption for file transfers</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Secure object storage with access controls</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Role-based access control (RBAC)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>Activity logging for audit trails</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-primary mt-1">✓</span>
                    <span>HTTPS/TLS encryption for all data in transit</span>
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card className="bg-muted/50">
        <CardContent className="p-6 text-center">
          <HelpCircle className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
          <h3 className="text-lg font-semibold mb-2">Need Additional Help?</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <div className="flex gap-3 justify-center">
            <a href="/contact" className="text-sm font-medium text-primary hover:underline">
              Contact Support
            </a>
            <span className="text-muted-foreground">•</span>
            <a href="/community/portal" className="text-sm font-medium text-primary hover:underline">
              Community Forum
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
