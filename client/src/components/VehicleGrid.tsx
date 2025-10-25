import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { VehicleWithPlates } from "@shared/schema";
import { Car, Clock, Film, Maximize2, AlertTriangle } from "lucide-react";

interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface VehicleGridProps {
  vehicles: VehicleWithPlates[];
}

export function VehicleGrid({ vehicles }: VehicleGridProps) {
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleWithPlates | null>(null);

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

  const formatTimestamp = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const getConfidenceLevel = (confidence: number): { level: string; color: string; showWarning: boolean } => {
    if (confidence >= 0.75) {
      return { level: "High", color: "text-green-600 dark:text-green-400", showWarning: false };
    } else if (confidence >= 0.5) {
      return { level: "Moderate", color: "text-yellow-600 dark:text-yellow-400", showWarning: true };
    } else {
      return { level: "Low", color: "text-red-600 dark:text-red-400", showWarning: true };
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {vehicles.map((vehicle) => {
        const threat = getThreatLevel(vehicle);
        return (
          <Card key={vehicle.id} className="p-4 hover-elevate" data-testid={`card-vehicle-${vehicle.id}`}>
            {/* Thumbnail */}
            <div 
              className="aspect-video bg-muted rounded-md mb-4 flex items-center justify-center overflow-hidden relative group cursor-pointer"
              onClick={() => vehicle.thumbnailUrl && setSelectedVehicle(vehicle)}
              data-testid={`button-view-image-${vehicle.id}`}
            >
              {vehicle.thumbnailUrl ? (
                <>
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
                {/* Overlay with zoom icon */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                  <Maximize2 className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                {/* Frame metadata overlay */}
                <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-mono space-y-0.5">
                  <div className="flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    <span>Frame {vehicle.frameNumber}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimestamp(vehicle.timestamp)}</span>
                  </div>
                </div>
              </>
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

              {/* Detection Quality Warning */}
              {(() => {
                const confLevel = getConfidenceLevel(vehicle.confidence);
                if (confLevel.showWarning) {
                  return (
                    <div className="flex items-center gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-md">
                      <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 shrink-0" />
                      <p className="text-xs text-yellow-700 dark:text-yellow-300">
                        <span className="font-semibold">{confLevel.level} Confidence:</span> This detection may have less accurate positioning. Verify visually.
                      </p>
                    </div>
                  );
                }
                return null;
              })()}

              {/* Metadata */}
              <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <Film className="w-3 h-3" />
                    <span data-testid={`text-frame-${vehicle.id}`}>
                      Frame {vehicle.frameNumber}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span data-testid={`text-timestamp-${vehicle.id}`}>
                      {formatTimestamp(vehicle.timestamp)}
                    </span>
                  </div>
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

      {/* Image Preview Dialog */}
      <Dialog open={!!selectedVehicle} onOpenChange={(open) => !open && setSelectedVehicle(null)}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Car className="w-5 h-5" />
            {selectedVehicle?.vehicleModel || selectedVehicle?.vehicleType || "Vehicle"} Detection
          </DialogTitle>
        </DialogHeader>
        
        {selectedVehicle && (
          <div className="space-y-4">
            {/* Large Image */}
            <div className="relative bg-black rounded-lg overflow-hidden">
              <img 
                src={selectedVehicle.thumbnailUrl!} 
                alt="Vehicle detection enlarged"
                className="w-full h-auto"
                data-testid="img-vehicle-enlarged"
              />
            </div>

            {/* Detailed Metadata */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase">Frame</p>
                <p className="text-sm font-mono font-semibold">{selectedVehicle.frameNumber}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase">Timestamp</p>
                <p className="text-sm font-mono font-semibold">{formatTimestamp(selectedVehicle.timestamp)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase">Confidence</p>
                <p className="text-sm font-semibold">{Math.round(selectedVehicle.confidence * 100)}%</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-medium uppercase">Color</p>
                <div className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded border border-border" 
                    style={{ backgroundColor: selectedVehicle.color?.toLowerCase() || 'gray' }}
                  />
                  <p className="text-sm font-semibold capitalize">{selectedVehicle.color || "Unknown"}</p>
                </div>
              </div>
              {(() => {
                const bbox = selectedVehicle.boundingBox;
                if (bbox && typeof bbox === 'object' && 'x' in bbox && 'y' in bbox && 'width' in bbox && 'height' in bbox) {
                  const box = bbox as BoundingBox;
                  return (
                    <>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground font-medium uppercase">Bounding Box X</p>
                        <p className="text-sm font-mono">{box.x}px</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground font-medium uppercase">Bounding Box Y</p>
                        <p className="text-sm font-mono">{box.y}px</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground font-medium uppercase">Width</p>
                        <p className="text-sm font-mono">{box.width}px</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs text-muted-foreground font-medium uppercase">Height</p>
                        <p className="text-sm font-mono">{box.height}px</p>
                      </div>
                    </>
                  );
                }
                return null;
              })()}
            </div>

            {/* License Plates */}
            {selectedVehicle.plates && selectedVehicle.plates.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">License Plates Detected</p>
                <div className="flex flex-wrap gap-2">
                  {selectedVehicle.plates.map((plate) => (
                    <Badge 
                      key={plate.id} 
                      variant="outline" 
                      className="font-mono font-semibold text-base px-3 py-1"
                    >
                      {plate.plateNumber}
                      {plate.state && ` (${plate.state})`}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {Math.round(plate.confidence * 100)}%
                      </span>
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
      </Dialog>
    </>
  );
}
