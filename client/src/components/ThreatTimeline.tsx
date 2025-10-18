import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { VehicleWithPlates } from "@shared/schema";
import { useMemo } from "react";
import { Clock } from "lucide-react";

interface ThreatTimelineProps {
  vehicles: VehicleWithPlates[];
  duration: number;
}

export function ThreatTimeline({ vehicles, duration }: ThreatTimelineProps) {
  const timelineEvents = useMemo(() => {
    // Group vehicles by timestamp intervals (10-second buckets)
    const bucketSize = 10; // seconds
    const buckets = new Map<number, VehicleWithPlates[]>();

    vehicles.forEach((vehicle) => {
      const bucket = Math.floor(vehicle.timestamp / bucketSize) * bucketSize;
      if (!buckets.has(bucket)) {
        buckets.set(bucket, []);
      }
      buckets.get(bucket)!.push(vehicle);
    });

    // Convert to sorted array with threat assessment
    return Array.from(buckets.entries())
      .map(([time, vehs]) => {
        // Calculate threat level based on vehicle frequency and plate repetition
        const plateMap = new Map<string, number>();
        vehs.forEach((v) => {
          v.plates?.forEach((p) => {
            // Count this plate across ALL vehicles, not just this bucket
            const allOccurrences = vehicles.filter((allV) =>
              allV.plates?.some((allP) => allP.plateNumber === p.plateNumber)
            ).length;
            plateMap.set(p.plateNumber, allOccurrences);
          });
        });

        const maxPlateCount = Math.max(...Array.from(plateMap.values()), 0);
        let threatLevel: "high" | "medium" | "low" = "low";
        
        if (maxPlateCount >= 5 || vehs.length >= 4) {
          threatLevel = "high";
        } else if (maxPlateCount >= 3 || vehs.length >= 2) {
          threatLevel = "medium";
        }

        return {
          time,
          vehicles: vehs,
          vehicleCount: vehs.length,
          threatLevel,
          plates: Array.from(plateMap.keys()).slice(0, 3), // Show top 3 plates
        };
      })
      .sort((a, b) => a.time - b.time);
  }, [vehicles, duration]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const getThreatBadge = (level: string) => {
    switch (level) {
      case "high":
        return <Badge variant="destructive">High Alert</Badge>;
      case "medium":
        return <Badge variant="secondary">Medium</Badge>;
      default:
        return <Badge variant="outline">Low</Badge>;
    }
  };

  if (timelineEvents.length === 0) {
    return (
      <Card className="p-12">
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-foreground">No timeline data</p>
          <p className="text-muted-foreground">
            No vehicles detected to generate timeline.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Detection Timeline</h3>
        </div>
        
        <div className="space-y-4">
          {timelineEvents.map((event, index) => (
            <div
              key={event.time}
              className="flex gap-4 pb-4 border-b border-border last:border-0"
              data-testid={`timeline-event-${event.time}`}
            >
              {/* Time indicator */}
              <div className="flex flex-col items-center shrink-0">
                <div className={`w-3 h-3 rounded-full ${
                  event.threatLevel === "high" ? "bg-destructive" :
                  event.threatLevel === "medium" ? "bg-chart-2" :
                  "bg-chart-1"
                }`} />
                {index < timelineEvents.length - 1 && (
                  <div className="w-0.5 h-full bg-border mt-2" />
                )}
              </div>

              {/* Event details */}
              <div className="flex-1 space-y-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-semibold tabular-nums" data-testid={`text-time-${event.time}`}>
                    {formatTime(event.time)}
                  </span>
                  {getThreatBadge(event.threatLevel)}
                  <Badge variant="outline" data-testid={`badge-count-${event.time}`}>
                    {event.vehicleCount} {event.vehicleCount === 1 ? "vehicle" : "vehicles"}
                  </Badge>
                </div>

                {event.plates.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {event.plates.map((plate) => (
                      <Badge key={plate} variant="secondary" className="font-mono">
                        {plate}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="text-sm text-muted-foreground">
                  Detected: {event.vehicles.map((v) => v.vehicleType || "vehicle").join(", ")}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
