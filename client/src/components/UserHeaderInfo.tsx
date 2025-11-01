import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Settings, LogOut, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { formatInTimeZone } from "date-fns-tz";
import type { UserPreferences } from "@shared/schema";

export function UserHeaderInfo() {
  const { user } = useAuth();
  const [currentTime, setCurrentTime] = useState(new Date());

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

  if (!user) return null;

  const timezone = preferences?.timezone || "America/New_York";
  const formattedTime = formatInTimeZone(currentTime, timezone, "h:mm a");
  const formattedDate = formatInTimeZone(currentTime, timezone, "MMM dd, yyyy EEEE");
  const location = preferences?.sessionLocation || "Unknown";
  
  // Calculate session duration
  const sessionDuration = preferences?.sessionStartedAt 
    ? (() => {
        const start = new Date(preferences.sessionStartedAt);
        const diffMs = currentTime.getTime() - start.getTime();
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        if (hours > 0) return `${hours}h ${minutes}m`;
        if (minutes > 0) return `${minutes}m`;
        return "Just now";
      })()
    : "Unknown";
  
  const initials = user.firstName && user.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : user.email?.[0]?.toUpperCase() || "U";

  return (
    <div className="flex items-center gap-3" data-testid="user-header-info">
      {/* Date and Time Display */}
      <div className="hidden lg:flex flex-col items-end text-xs">
        <div className="font-semibold text-foreground" data-testid="text-current-time">
          {formattedTime}
        </div>
        <div className="text-muted-foreground" data-testid="text-current-date">
          {formattedDate}
        </div>
      </div>

      {/* Settings Icon */}
      <Button
        variant="ghost"
        size="icon"
        asChild
        className="hover-elevate active-elevate-2"
        data-testid="button-settings"
      >
        <Link href="/settings">
          <Settings className="h-5 w-5" />
        </Link>
      </Button>

      {/* User Avatar with Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="ghost" 
            size="icon"
            className="hover-elevate active-elevate-2"
            data-testid="button-user-menu"
          >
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
          <div className="px-2 py-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Location:</span>
              <span className="font-medium" data-testid="text-location">{location}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Session:</span>
              <span className="font-medium" data-testid="text-session-duration">{sessionDuration}</span>
            </div>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild>
              <Link href="/settings">
                <User className="mr-2 h-4 w-4" />
                <span>My Profile</span>
              </Link>
            </DropdownMenuItem>
            {user.isAdmin && (
              <DropdownMenuItem asChild>
                <Link href="/admin">
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Admin Panel</span>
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
            <LogOut className="mr-2 h-4 w-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
