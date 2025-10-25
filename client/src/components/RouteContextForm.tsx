import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin, Clock, Users, Navigation, TrendingUp } from "lucide-react";

// Form validation schema
const routeContextSchema = z.object({
  routeStartLocation: z.string().optional(),
  routeEndLocation: z.string().optional(),
  routeStartTime: z.string().optional(), // ISO datetime-local format
  routeDuration: z.string().optional(),
  vehicleOccupants: z.string().optional(),
  finalDestination: z.string().optional(),
  userThreatConfidence: z.enum(["very_low", "low", "moderate", "high", "very_high", ""]).optional(),
});

export type RouteContextData = z.infer<typeof routeContextSchema>;

interface RouteContextFormProps {
  onSubmit: (data: RouteContextData) => void;
  onSkip: () => void;
}

export function RouteContextForm({ onSubmit, onSkip }: RouteContextFormProps) {
  const form = useForm<RouteContextData>({
    resolver: zodResolver(routeContextSchema),
    defaultValues: {
      routeStartLocation: "",
      routeEndLocation: "",
      routeStartTime: "",
      routeDuration: "",
      vehicleOccupants: "",
      finalDestination: "",
      userThreatConfidence: "",
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-primary" />
          Route Context Information
        </CardTitle>
        <CardDescription>
          Provide additional context about the surveillance footage. All fields are optional and can help correlate AI findings with your knowledge of the situation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Route Locations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="routeStartLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Route Start Location
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Home, Office, Downtown"
                        {...field}
                        data-testid="input-route-start"
                      />
                    </FormControl>
                    <FormDescription>
                      Where did the route/surveillance begin?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="routeEndLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Route End Location
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Mall, Park, Downtown"
                        {...field}
                        data-testid="input-route-end"
                      />
                    </FormControl>
                    <FormDescription>
                      Where did the route/surveillance end?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Time and Duration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="routeStartTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Route Start Time
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="datetime-local"
                        {...field}
                        data-testid="input-route-time"
                      />
                    </FormControl>
                    <FormDescription>
                      When did the route start?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="routeDuration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      Route Duration
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., 30 minutes, 2 hours"
                        {...field}
                        data-testid="input-route-duration"
                      />
                    </FormControl>
                    <FormDescription>
                      How long did the route take?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Occupants and Destination */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="vehicleOccupants"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Vehicle Occupants
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Me, Family, 2 people"
                        {...field}
                        data-testid="input-occupants"
                      />
                    </FormControl>
                    <FormDescription>
                      Who was in the vehicle?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="finalDestination"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="flex items-center gap-2">
                      <Navigation className="w-4 h-4" />
                      Final Destination
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Shopping Center, Work"
                        {...field}
                        data-testid="input-destination"
                      />
                    </FormControl>
                    <FormDescription>
                      Where was the final destination?
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Threat Confidence */}
            <FormField
              control={form.control}
              name="userThreatConfidence"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Your Threat Assessment Confidence
                  </FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-threat-confidence">
                        <SelectValue placeholder="Select your confidence level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="very_low">Very Low - No concerns</SelectItem>
                      <SelectItem value="low">Low - Minimal concerns</SelectItem>
                      <SelectItem value="moderate">Moderate - Some concerns</SelectItem>
                      <SelectItem value="high">High - Significant concerns</SelectItem>
                      <SelectItem value="very_high">Very High - Critical concerns</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    How confident are you that there are threats in this footage?
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1"
                data-testid="button-continue-context"
              >
                Continue to Upload
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onSkip}
                className="flex-1"
                data-testid="button-skip-context"
              >
                Skip and Upload
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
