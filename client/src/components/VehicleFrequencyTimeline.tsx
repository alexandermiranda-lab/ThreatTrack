import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
} from 'recharts';
import type { VehicleWithPlates } from '@shared/schema';

interface VehicleFrequencyTimelineProps {
  vehicles: VehicleWithPlates[];
  videoDuration?: number;
}

interface TimelineDataPoint {
  time: number;
  timeLabel: string;
  count: number;
  vehicles: string[];
}

interface VehicleAppearance {
  vehicleId: string;
  plateNumber: string | null;
  vehicleDescription: string;
  timestamp: number;
  timeLabel: string;
}

export function VehicleFrequencyTimeline({ vehicles, videoDuration }: VehicleFrequencyTimelineProps) {
  // Group vehicles by license plate or visual characteristics
  const vehicleGroups = useMemo(() => {
    const groups = new Map<string, VehicleWithPlates[]>();

    vehicles.forEach(vehicle => {
      // Primary key: license plate
      if (vehicle.plates && vehicle.plates.length > 0) {
        const plateNumber = vehicle.plates[0].plateNumber;
        if (!groups.has(plateNumber)) {
          groups.set(plateNumber, []);
        }
        groups.get(plateNumber)!.push(vehicle);
      } else {
        // Secondary key: vehicle type + color + model
        const visualKey = `${vehicle.vehicleType || 'unknown'}-${vehicle.color || 'unknown'}-${vehicle.vehicleModel || 'unknown'}`;
        if (!groups.has(visualKey)) {
          groups.set(visualKey, []);
        }
        groups.get(visualKey)!.push(vehicle);
      }
    });

    return groups;
  }, [vehicles]);

  // Create timeline data: group by time intervals (10-second bins)
  const timelineData = useMemo(() => {
    if (vehicles.length === 0) return [];

    const maxTime = videoDuration || Math.max(...vehicles.map(v => v.timestamp));
    const interval = 10; // 10-second intervals
    const bins: Map<number, TimelineDataPoint> = new Map();

    // Initialize bins
    for (let t = 0; t <= maxTime; t += interval) {
      bins.set(t, {
        time: t,
        timeLabel: `${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`,
        count: 0,
        vehicles: [],
      });
    }

    // Fill bins with vehicle counts
    vehicles.forEach(vehicle => {
      const binTime = Math.floor(vehicle.timestamp / interval) * interval;
      const bin = bins.get(binTime);
      if (bin) {
        bin.count++;
        const desc = vehicle.plates?.[0]?.plateNumber || 
                    `${vehicle.vehicleModel || vehicle.vehicleType} (${vehicle.color})`;
        if (!bin.vehicles.includes(desc)) {
          bin.vehicles.push(desc);
        }
      }
    });

    return Array.from(bins.values());
  }, [vehicles, videoDuration]);

  // Create scatter plot data for individual vehicle appearances
  const scatterData = useMemo(() => {
    const appearances: VehicleAppearance[] = [];

    vehicleGroups.forEach((groupVehicles, key) => {
      const firstVehicle = groupVehicles[0];
      const plateNumber = firstVehicle.plates?.[0]?.plateNumber || null;
      const description = plateNumber || 
                         `${firstVehicle.vehicleModel || firstVehicle.vehicleType} (${firstVehicle.color})`;

      groupVehicles.forEach(vehicle => {
        const minutes = Math.floor(vehicle.timestamp / 60);
        const seconds = Math.floor(vehicle.timestamp % 60);
        const timeLabel = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        appearances.push({
          vehicleId: key,
          plateNumber,
          vehicleDescription: description,
          timestamp: vehicle.timestamp,
          timeLabel,
        });
      });
    });

    return appearances;
  }, [vehicleGroups]);

  // Get top 5 most frequent vehicles for the legend
  const topVehicles = useMemo(() => {
    return Array.from(vehicleGroups.entries())
      .map(([key, groupVehicles]) => ({
        key,
        count: groupVehicles.length,
        description: groupVehicles[0].plates?.[0]?.plateNumber || 
                    `${groupVehicles[0].vehicleModel || groupVehicles[0].vehicleType} (${groupVehicles[0].color})`,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [vehicleGroups]);

  if (vehicles.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Vehicle Frequency Timeline</CardTitle>
          <CardDescription>No vehicle detections to display</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const colors = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6'];

  return (
    <div className="space-y-6" data-testid="vehicle-frequency-timeline">
      {/* Overall Frequency Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Vehicle Detection Frequency Over Time</CardTitle>
          <CardDescription>
            Number of vehicle detections in 10-second intervals
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis 
                dataKey="timeLabel" 
                className="text-xs"
                label={{ value: 'Time (mm:ss)', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                className="text-xs"
                label={{ value: 'Detection Count', angle: -90, position: 'insideLeft' }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))' 
                }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as TimelineDataPoint;
                    return (
                      <div className="rounded-lg border bg-popover p-3 shadow-md">
                        <p className="font-semibold">{data.timeLabel}</p>
                        <p className="text-sm text-muted-foreground">
                          {data.count} detection{data.count !== 1 ? 's' : ''}
                        </p>
                        {data.vehicles.length > 0 && (
                          <div className="mt-2 text-xs">
                            <p className="font-medium">Vehicles:</p>
                            <ul className="list-disc list-inside">
                              {data.vehicles.map((v, i) => (
                                <li key={i}>{v}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Individual Vehicle Appearances */}
      <Card>
        <CardHeader>
          <CardTitle>Individual Vehicle Appearances</CardTitle>
          <CardDescription>
            Each point represents when a specific vehicle was detected
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2">
            {topVehicles.map((vehicle, index) => (
              <div key={vehicle.key} className="flex items-center gap-2 text-sm">
                <div 
                  className="h-3 w-3 rounded-full" 
                  style={{ backgroundColor: colors[index % colors.length] }}
                />
                <span className="font-medium">{vehicle.description}</span>
                <span className="text-muted-foreground">({vehicle.count}x)</span>
              </div>
            ))}
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis 
                type="number" 
                dataKey="timestamp" 
                name="Time"
                domain={[0, videoDuration || 'dataMax']}
                tickFormatter={(value) => {
                  const minutes = Math.floor(value / 60);
                  const seconds = Math.floor(value % 60);
                  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
                }}
                label={{ value: 'Time (mm:ss)', position: 'insideBottom', offset: -5 }}
              />
              <YAxis 
                type="category" 
                dataKey="vehicleDescription" 
                name="Vehicle"
                width={150}
                className="text-xs"
              />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{ 
                  backgroundColor: 'hsl(var(--popover))', 
                  border: '1px solid hsl(var(--border))' 
                }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as VehicleAppearance;
                    return (
                      <div className="rounded-lg border bg-popover p-3 shadow-md">
                        <p className="font-semibold">{data.vehicleDescription}</p>
                        <p className="text-sm text-muted-foreground">
                          Time: {data.timeLabel}
                        </p>
                        {data.plateNumber && (
                          <p className="text-xs font-mono mt-1">
                            Plate: {data.plateNumber}
                          </p>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Scatter 
                data={scatterData} 
                fill="#3b82f6"
                shape="circle"
                r={6}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
