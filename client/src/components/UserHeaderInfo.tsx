import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Clock, MapPin, Timer, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { formatInTimeZone } from "date-fns-tz";
import type { UserPreferences } from "@shared/schema";

export function UserHeaderInfo() {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionDuration, setSessionDuration] = useState("");

  // Fetch user preferences for timezone and session info
  const { data: preferences } = useQuery<UserPreferences>({
    queryKey: ["/api/user/preferences"],
    enabled: !!user,
  });

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", { method: "POST" });
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
      window.location.href = "/";
    }
  };

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Calculate session duration
  useEffect(() => {
    if (!preferences?.sessionStartedAt) return;

    const updateDuration = () => {
      const sessionStart = preferences.sessionStartedAt;
      if (!sessionStart) return;
      
      const start = new Date(sessionStart);
      const now = new Date();
      const diffMs = now.getTime() - start.getTime();
      
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      if (hours > 0) {
        setSessionDuration(`${hours}h ${minutes}m`);
      } else if (minutes > 0) {
        setSessionDuration(`${minutes}m ${seconds}s`);
      } else {
        setSessionDuration(`${seconds}s`);
      }
    };

    updateDuration();
    const timer = setInterval(updateDuration, 1000);

    return () => clearInterval(timer);
  }, [preferences?.sessionStartedAt]);

  if (!user) return null;

  const timezone = preferences?.timezone || "America/New_York";
  const formattedTime = formatInTimeZone(currentTime, timezone, "h:mm:ss a");
  const location = preferences?.sessionLocation || "Unknown";
  const initials = user.firstName && user.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : user.email?.[0]?.toUpperCase() || "U";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="flex items-center gap-3 h-auto py-1.5 px-3 hover-elevate active-elevate-2"
          data-testid="button-user-menu"
        >
          <div className="hidden md:flex flex-col items-end gap-0.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span className="font-mono">{formattedTime}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span className="truncate max-w-[150px]">{location}</span>
            </div>
          </div>
          <Avatar className="h-8 w-8 ring-1 ring-primary/20">
            <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || user.email || "User"} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 ring-1 ring-primary/20">
              <AvatarImage src={user.profileImageUrl || undefined} alt={user.firstName || user.email || "User"} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col min-w-0">
              <p className="text-sm font-medium truncate">
                {user.firstName && user.lastName 
                  ? `${user.firstName} ${user.lastName}`
                  : user.email}
              </p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="px-2 py-2 space-y-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span className="font-medium">Current Time:</span>
            <span className="font-mono ml-auto">{formattedTime}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="w-4 h-4" />
            <span className="font-medium">Location:</span>
            <span className="truncate ml-auto">{location}</span>
          </div>
          {sessionDuration && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Timer className="w-4 h-4" />
              <span className="font-medium">Session Time:</span>
              <span className="ml-auto">{sessionDuration}</span>
            </div>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/settings">
              <User className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          {user.subscription && (
            <DropdownMenuItem asChild>
              <Link href="/subscription">
                <span className="mr-2 h-4 w-4">💳</span>
                <span>Subscription</span>
              </Link>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem 
          onClick={handleLogout}
          className="text-destructive focus:text-destructive"
          data-testid="button-logout"
        >
          <span className="mr-2 h-4 w-4">🚪</span>
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
