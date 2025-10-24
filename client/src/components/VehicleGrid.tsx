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
            <div className="aspect-video bg-muted rounded-md mb-4 flex items-center justify-center overflow-hidden relative">
              {vehicle.thumbnailUrl ? (
                <img 
                  src={vehicle.thumbnailUrl} 
                  alt={`${vehicle.vehicleType} detection`}
                  className="w-full h-full object-cover rounded-md"
                  data-testid={`img-vehicle-${vehicle.id}`}
                  onError={(e) => {
                    // Fallback to placeholder on error
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      const fallback = document.createElement('div');
                      fallback.className = 'absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-muted to-card';
                      fallback.innerHTML = `
                        <svg class="w-16 h-16 text-muted-foreground mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                        </svg>
                        <p class="text-xs text-muted-foreground font-medium">${vehicle.vehicleType?.toUpperCase() || 'UNKNOWN'}</p>
                        <p class="text-xs text-muted-foreground">${vehicle.vehicleModel || ''}</p>
                      `;
                      parent.appendChild(fallback);
                    }
                  }}
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-muted to-card">
                  <Car className="w-16 h-16 text-muted-foreground mb-2" />
                  <p className="text-xs text-muted-foreground font-medium uppercase">
                    {vehicle.vehicleType}
                  </p>
                  {vehicle.vehicleModel && (
                    <p className="text-xs text-muted-foreground">
                      {vehicle.vehicleModel}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    No thumbnail available
                  </p>
                </div>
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
