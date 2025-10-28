import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { VehicleWithPlates } from "@shared/schema";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";

interface LicensePlateTableProps {
  vehicles: VehicleWithPlates[];
}

interface PlateFrequency {
  plateNumber: string;
  count: number;
  state?: string;
  avgConfidence: number;
  firstSeen: number;
  lastSeen: number;
  vehicleTypes: string[];
}

export function LicensePlateTable({ vehicles }: LicensePlateTableProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const plateFrequencies = useMemo(() => {
    const frequencyMap = new Map<string, PlateFrequency>();

    vehicles.forEach((vehicle) => {
      vehicle.plates?.forEach((plate) => {
        const existing = frequencyMap.get(plate.plateNumber);
        
        if (existing) {
          existing.count += 1;
          existing.avgConfidence = (existing.avgConfidence + plate.confidence) / 2;
          existing.lastSeen = Math.max(existing.lastSeen, vehicle.timestamp);
          if (vehicle.vehicleType && !existing.vehicleTypes.includes(vehicle.vehicleType)) {
            existing.vehicleTypes.push(vehicle.vehicleType);
          }
        } else {
          frequencyMap.set(plate.plateNumber, {
            plateNumber: plate.plateNumber,
            count: 1,
            state: plate.state || undefined,
            avgConfidence: plate.confidence,
            firstSeen: vehicle.timestamp,
            lastSeen: vehicle.timestamp,
            vehicleTypes: vehicle.vehicleType ? [vehicle.vehicleType] : [],
          });
        }
      });
    });

    return Array.from(frequencyMap.values()).sort((a, b) => b.count - a.count);
  }, [vehicles]);

  const filteredPlates = useMemo(() => {
    if (!searchQuery.trim()) return plateFrequencies;
    
    const query = searchQuery.toLowerCase();
    return plateFrequencies.filter((plate) =>
      plate.plateNumber.toLowerCase().includes(query) ||
      plate.state?.toLowerCase().includes(query)
    );
  }, [plateFrequencies, searchQuery]);

  const getThreatBadge = (count: number) => {
    if (count >= 5) {
      return <Badge variant="destructive" data-testid={`badge-threat-high`}>High Threat</Badge>;
    }
    if (count >= 3) {
      return <Badge variant="secondary" data-testid={`badge-threat-medium`}>Medium</Badge>;
    }
    return <Badge variant="outline" data-testid={`badge-threat-low`}>Low</Badge>;
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  if (plateFrequencies.length === 0) {
    return (
      <Card className="p-12">
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-foreground">No license plates detected</p>
          <p className="text-muted-foreground">
            No readable license plates were found in the video analysis.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search plates or state..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
          data-testid="input-search-plates"
        />
      </div>

      {/* Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead data-testid="header-plate">Plate Number</TableHead>
              <TableHead data-testid="header-frequency">Frequency</TableHead>
              <TableHead data-testid="header-threat">Threat Level</TableHead>
              <TableHead data-testid="header-state">State</TableHead>
              <TableHead data-testid="header-confidence">Avg Confidence</TableHead>
              <TableHead data-testid="header-first-seen">First Seen</TableHead>
              <TableHead data-testid="header-last-seen">Last Seen</TableHead>
              <TableHead data-testid="header-vehicle-types">Vehicle Types</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPlates.map((plate) => (
              <TableRow key={plate.plateNumber} className="hover-elevate" data-testid={`row-plate-${plate.plateNumber}`}>
                <TableCell className="font-mono font-semibold" data-testid={`cell-plate-${plate.plateNumber}`}>
                  {plate.plateNumber}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" data-testid={`badge-frequency-${plate.plateNumber}`}>
                    {plate.count}x
                  </Badge>
                </TableCell>
                <TableCell>{getThreatBadge(plate.count)}</TableCell>
                <TableCell className="text-muted-foreground" data-testid={`cell-state-${plate.plateNumber}`}>
                  {plate.state || "—"}
                </TableCell>
                <TableCell>
                  <span className="tabular-nums" data-testid={`cell-confidence-${plate.plateNumber}`}>
                    {Math.round(plate.avgConfidence * 100)}%
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums" data-testid={`cell-first-seen-${plate.plateNumber}`}>
                  {formatTime(plate.firstSeen)}
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums" data-testid={`cell-last-seen-${plate.plateNumber}`}>
                  {formatTime(plate.lastSeen)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {plate.vehicleTypes.map((type, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs capitalize">
                        {type}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {filteredPlates.length === 0 && searchQuery && (
        <Card className="p-8">
          <div className="text-center space-y-2">
            <p className="text-foreground">No results found</p>
            <p className="text-sm text-muted-foreground">
              Try a different search term
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
