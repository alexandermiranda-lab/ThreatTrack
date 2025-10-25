import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FileText,
  Download,
  Users,
  FileVideo,
  DollarSign,
  TrendingUp,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import { format } from "date-fns";

interface ReportStats {
  totalUsers: number;
  activeSubscriptions: number;
  totalRevenue: number;
  totalAnalyses: number;
  completedAnalyses: number;
  failedAnalyses: number;
  avgProcessingTime: number;
}

export default function ReportsPage() {
  const [reportType, setReportType] = useState("overview");
  const [dateRange, setDateRange] = useState("30");

  const { data: stats, isLoading } = useQuery<ReportStats>({
    queryKey: ["/api/admin/reports/stats"],
  });

  const handleExportCSV = (type: string) => {
    // This would trigger a CSV export
    window.open(`/api/admin/reports/export?type=${type}&range=${dateRange}`, '_blank');
  };

  const handleExportPDF = (type: string) => {
    // This would trigger a PDF export
    window.open(`/api/admin/reports/export?type=${type}&range=${dateRange}&format=pdf`, '_blank');
  };

  const reportTypes = [
    {
      id: "overview",
      name: "System Overview",
      description: "General system statistics and health metrics",
      icon: TrendingUp,
    },
    {
      id: "users",
      name: "User Report",
      description: "User registrations, activity, and demographics",
      icon: Users,
    },
    {
      id: "subscriptions",
      name: "Subscription Report",
      description: "Revenue, plan distribution, and churn analysis",
      icon: DollarSign,
    },
    {
      id: "analyses",
      name: "Analysis Report",
      description: "Video processing statistics and performance",
      icon: FileVideo,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-reports-title">
          System Reports
        </h1>
        <p className="text-muted-foreground">
          Generate and export comprehensive system reports
        </p>
      </div>

      {/* Report Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Report Configuration</CardTitle>
          <CardDescription>Select report type and date range</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Report Type</label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger data-testid="select-report-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map((type) => (
                    <SelectItem key={type.id} value={type.id}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Date Range</label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger data-testid="select-date-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Types Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {reportTypes.map((type) => (
          <Card
            key={type.id}
            className={reportType === type.id ? "ring-2 ring-primary" : ""}
          >
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <type.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{type.name}</CardTitle>
                    <CardDescription className="text-sm mt-1">
                      {type.description}
                    </CardDescription>
                  </div>
                </div>
                {reportType === type.id && (
                  <Badge variant="default">Selected</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportCSV(type.id)}
                  className="flex-1"
                  data-testid={`button-export-csv-${type.id}`}
                >
                  <Download className="w-4 h-4 mr-2" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportPDF(type.id)}
                  className="flex-1"
                  data-testid={`button-export-pdf-${type.id}`}
                >
                  <Download className="w-4 h-4 mr-2" />
                  PDF
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Current Stats Preview */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading statistics...</p>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Current Statistics</CardTitle>
              <CardDescription>
                Real-time platform metrics for the selected period
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Total Users</span>
                    <Users className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold" data-testid="stat-total-users">{stats?.totalUsers || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Registered accounts
                  </p>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Active Subscriptions</span>
                    <DollarSign className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold" data-testid="stat-active-subs">{stats?.activeSubscriptions || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Current subscribers
                  </p>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Total Revenue</span>
                    <TrendingUp className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold" data-testid="stat-total-revenue">
                    ${((stats?.totalRevenue || 0) / 100).toFixed(2)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    All time
                  </p>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Video Analyses</span>
                    <FileVideo className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold" data-testid="stat-total-analyses">{stats?.totalAnalyses || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total processed
                  </p>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Success Rate</span>
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                  </div>
                  <p className="text-2xl font-bold" data-testid="stat-success-rate">
                    {stats?.totalAnalyses
                      ? ((stats.completedAnalyses / stats.totalAnalyses) * 100).toFixed(1)
                      : 0}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Completion rate
                  </p>
                </div>
                <div className="p-4 rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Avg Processing</span>
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <p className="text-2xl font-bold">
                    {Math.round(stats?.avgProcessingTime || 0)}s
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Per video
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Export Options */}
          <Card>
            <CardHeader>
              <CardTitle>Export Options</CardTitle>
              <CardDescription>Download reports in various formats</CardDescription>
            </CardHeader>
            <CardContent>
              <Alert className="mb-4">
                <FileText className="h-4 w-4" />
                <AlertDescription>
                  Reports include detailed breakdowns, charts, and insights based on your
                  selected date range and report type.
                </AlertDescription>
              </Alert>
              <div className="grid gap-3 md:grid-cols-2">
                <Button variant="outline" onClick={() => handleExportCSV(reportType)} data-testid="button-export-csv-main">
                  <Download className="w-4 h-4 mr-2" />
                  Export as CSV
                </Button>
                <Button variant="outline" onClick={() => handleExportPDF(reportType)} data-testid="button-export-pdf-main">
                  <Download className="w-4 h-4 mr-2" />
                  Export as PDF
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-4">
                Generated on {format(new Date(), "MMMM d, yyyy 'at' h:mm a")}
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
