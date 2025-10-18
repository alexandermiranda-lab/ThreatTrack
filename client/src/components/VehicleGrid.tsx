import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { VehicleWithPlates } from "@shared/schema";
import { Car, Clock } from "lucide-react";

interface VehicleGridProps {
  vehicles: VehicleWithPlates[];
}

export function VehicleGrid({ vehicles }: VehicleGridProps) {
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "default";
    if (confidence >= 0.6) return "secondary";
    return "outline";
  };

  const getThreatLevel = (vehicle: VehicleWithPlates) => {
    // Count how many times this vehicle appears (by similar characteristics)
    const similarVehicles = vehicles.filter(v => 
      v.vehicleType === vehicle.vehicleType && 
      v.color === vehicle.color &&
      v.vehicleModel === vehicle.vehicleModel
    );
    
    const frequency = similarVehicles.length;
    
    if (frequency >= 5) return { level: "High", color: "destructive" as const };
    if (frequency >= 3) return { level: "Medium", color: "secondary" as const };
    return { level: "Low", color: "outline" as const };
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {vehicles.map((vehicle) => {
        const threat = getThreatLevel(vehicle);
        return (
          <Card key={vehicle.id} className="p-4 hover-elevate" data-testid={`card-vehicle-${vehicle.id}`}>
            {/* Thumbnail */}
            <div className="aspect-video bg-muted rounded-md mb-4 flex items-center justify-center">
              {vehicle.thumbnailUrl ? (
                <img 
                  src={vehicle.thumbnailUrl} 
                  alt={`${vehicle.vehicleType} detection`}
                  className="w-full h-full object-cover rounded-md"
                  data-testid={`img-vehicle-${vehicle.id}`}
                />
              ) : (
                <Car className="w-12 h-12 text-muted-foreground" />
              )}
            </div>

            {/* Vehicle Info */}
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 flex-1 min-w-0">
                  <p className="font-medium text-foreground capitalize truncate" data-testid={`text-vehicle-type-${vehicle.id}`}>
                    {vehicle.vehicleType || "Unknown Vehicle"}
                  </p>
                  {vehicle.vehicleModel && (
                    <p className="text-sm text-muted-foreground truncate" data-testid={`text-vehicle-model-${vehicle.id}`}>
                      {vehicle.vehicleModel}
                    </p>
                  )}
                </div>
                
                <Badge variant={threat.color} className="shrink-0" data-testid={`badge-threat-${vehicle.id}`}>
                  {threat.level}
                </Badge>
              </div>

              {vehicle.color && (
                <div className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded border border-border" 
                    style={{ backgroundColor: vehicle.color.toLowerCase() }}
                  />
                  <span className="text-sm text-muted-foreground capitalize">
                    {vehicle.color}
                  </span>
                </div>
              )}

              {/* License Plates */}
              {vehicle.plates && vehicle.plates.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    License Plates
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {vehicle.plates.map((plate) => (
                      <Badge 
                        key={plate.id} 
                        variant="outline" 
                        className="font-mono font-semibold"
                        data-testid={`badge-plate-${plate.id}`}
                      >
                        {plate.plateNumber}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span data-testid={`text-timestamp-${vehicle.id}`}>
                    {Math.floor(vehicle.timestamp / 60)}:{String(Math.floor(vehicle.timestamp % 60)).padStart(2, '0')}
                  </span>
                </div>
                <Badge 
                  variant={getConfidenceColor(vehicle.confidence)} 
                  className="text-xs"
                  data-testid={`badge-confidence-${vehicle.id}`}
                >
                  {Math.round(vehicle.confidence * 100)}%
                </Badge>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
