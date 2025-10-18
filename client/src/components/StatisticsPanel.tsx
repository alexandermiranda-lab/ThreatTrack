import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { VehicleWithPlates } from "@shared/schema";
import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Car, FileText, AlertTriangle, TrendingUp } from "lucide-react";

interface StatisticsPanelProps {
  vehicles: VehicleWithPlates[];
}

const COLORS = {
  chart1: "hsl(var(--chart-1))",
  chart2: "hsl(var(--chart-2))",
  chart3: "hsl(var(--chart-3))",
  chart4: "hsl(var(--chart-4))",
  chart5: "hsl(var(--chart-5))",
};

export function StatisticsPanel({ vehicles }: StatisticsPanelProps) {
  const statistics = useMemo(() => {
    // Vehicle type distribution
    const typeCount = new Map<string, number>();
    vehicles.forEach((v) => {
      const type = v.vehicleType || "Unknown";
      typeCount.set(type, (typeCount.get(type) || 0) + 1);
    });

    // Color distribution
    const colorCount = new Map<string, number>();
    vehicles.forEach((v) => {
      if (v.color) {
        colorCount.set(v.color, (colorCount.get(v.color) || 0) + 1);
      }
    });

    // Threat analysis
    const plateCounts = new Map<string, number>();
    vehicles.forEach((v) => {
      v.plates?.forEach((p) => {
        plateCounts.set(p.plateNumber, (plateCounts.get(p.plateNumber) || 0) + 1);
      });
    });

    const highThreatCount = Array.from(plateCounts.values()).filter(count => count >= 5).length;
    const mediumThreatCount = Array.from(plateCounts.values()).filter(count => count >= 3 && count < 5).length;

    // Total unique plates
    const uniquePlates = plateCounts.size;

    // Average confidence
    const avgConfidence = vehicles.reduce((sum, v) => sum + v.confidence, 0) / vehicles.length;

    return {
      typeData: Array.from(typeCount.entries())
        .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
        .sort((a, b) => b.value - a.value),
      colorData: Array.from(colorCount.entries())
        .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      highThreatCount,
      mediumThreatCount,
      uniquePlates,
      avgConfidence,
    };
  }, [vehicles]);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Total Vehicles</p>
              <p className="text-3xl font-semibold tabular-nums" data-testid="stat-total-vehicles">
                {vehicles.length}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-chart-1/10 flex items-center justify-center">
              <Car className="w-6 h-6 text-chart-1" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Unique Plates</p>
              <p className="text-3xl font-semibold tabular-nums" data-testid="stat-unique-plates">
                {statistics.uniquePlates}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-chart-2/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-chart-2" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">High Threats</p>
              <p className="text-3xl font-semibold tabular-nums text-destructive" data-testid="stat-high-threats">
                {statistics.highThreatCount}
              </p>
              <p className="text-xs text-muted-foreground">
                {statistics.mediumThreatCount} medium
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Avg Confidence</p>
              <p className="text-3xl font-semibold tabular-nums" data-testid="stat-avg-confidence">
                {Math.round(statistics.avgConfidence * 100)}%
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-chart-4/10 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-chart-4" />
            </div>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle Type Distribution */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-6" data-testid="title-vehicle-types">
            Vehicle Type Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statistics.typeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="name" 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                labelStyle={{ color: "hsl(var(--foreground))" }}
              />
              <Bar dataKey="value" fill={COLORS.chart1} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Color Distribution */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-6" data-testid="title-color-distribution">
            Top 5 Vehicle Colors
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statistics.colorData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {statistics.colorData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={Object.values(COLORS)[index % 5]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
