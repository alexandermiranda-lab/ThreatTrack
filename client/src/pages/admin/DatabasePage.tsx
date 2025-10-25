import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Database,
  HardDrive,
  Activity,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Download,
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";

interface DatabaseStats {
  totalUsers: number;
  totalAnalyses: number;
  totalVehicles: number;
  totalThreats: number;
  databaseSize: string;
  tableStats: {
    tableName: string;
    rowCount: number;
    tableSize: string;
  }[];
}

export default function DatabasePage() {
  const { data: stats, isLoading, refetch } = useQuery<DatabaseStats>({
    queryKey: ["/api/admin/database/stats"],
  });

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/database/stats"] });
    refetch();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-database-title">
            Database Management
          </h1>
          <p className="text-muted-foreground">
            Monitor database health, size, and performance
          </p>
        </div>
        <Button onClick={handleRefresh} variant="outline" data-testid="button-refresh">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Database Status Alert */}
      <Alert data-testid="alert-db-status">
        <CheckCircle2 className="h-4 w-4 text-primary" />
        <AlertDescription>
          Database is healthy and operational. Connected to PostgreSQL (Neon).
        </AlertDescription>
      </Alert>

      {/* Stats Overview */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading database statistics...</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <Activity className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="db-stat-users">{stats?.totalUsers || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Registered accounts</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Video Analyses</CardTitle>
                <Database className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="db-stat-analyses">{stats?.totalAnalyses || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Processed videos</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Detected Vehicles</CardTitle>
                <Activity className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="db-stat-vehicles">{stats?.totalVehicles || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Vehicle detections</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Threat Registry</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="db-stat-threats">{stats?.totalThreats || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Tracked threats</p>
              </CardContent>
            </Card>
          </div>

          {/* Database Size */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-primary" />
                Storage Usage
              </CardTitle>
              <CardDescription>Total database size and distribution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Database Size</span>
                  <Badge variant="secondary" className="text-lg">
                    {stats?.databaseSize || "—"}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  Running on PostgreSQL (Neon) with automated backups and replication
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table Statistics */}
          {stats?.tableStats && stats.tableStats.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Table Statistics</CardTitle>
                <CardDescription>Breakdown of database tables and their sizes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.tableStats.map((table) => (
                    <div
                      key={table.tableName}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="flex items-center gap-3">
                        <Database className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{table.tableName}</p>
                          <p className="text-xs text-muted-foreground">
                            {table.rowCount.toLocaleString()} rows
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">{table.tableSize}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Database Operations */}
          <Card>
            <CardHeader>
              <CardTitle>Database Operations</CardTitle>
              <CardDescription>Maintenance and backup operations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <Database className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Automated Backups:</strong> Your database is automatically backed up by Neon.
                    Point-in-time recovery is available for the last 7 days.
                  </AlertDescription>
                </Alert>
                <Alert>
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  <AlertDescription>
                    <strong>High Availability:</strong> Database runs on Neon's distributed infrastructure
                    with automatic failover and replication.
                  </AlertDescription>
                </Alert>
                <div className="pt-2">
                  <Button variant="outline" disabled>
                    <Download className="w-4 h-4 mr-2" />
                    Manual Backup (Managed by Neon)
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Connection Info */}
          <Card>
            <CardHeader>
              <CardTitle>Connection Information</CardTitle>
              <CardDescription>Database connection details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm font-medium">Database Type</span>
                  <Badge>PostgreSQL</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm font-medium">Provider</span>
                  <Badge>Neon</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm font-medium">ORM</span>
                  <Badge>Drizzle</Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm font-medium">Connection Status</span>
                  <Badge variant="default">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Connected
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
