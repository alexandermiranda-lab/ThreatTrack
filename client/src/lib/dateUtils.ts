import { format as formatDate, formatDistanceToNow } from 'date-fns';
import { toZonedTime, format as formatTZ } from 'date-fns-tz';

export interface FormatOptions {
  timezone?: string;
  format?: string;
}

export function formatTimestamp(
  timestamp: Date | string | null | undefined,
  options?: FormatOptions
): string {
  if (!timestamp) return 'N/A';
  
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const timezone = options?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const formatStr = options?.format || 'MMM d, yyyy h:mm a';
  
  try {
    const zonedDate = toZonedTime(date, timezone);
    return formatTZ(zonedDate, formatStr, { timeZone: timezone });
  } catch (error) {
    return formatDate(date, formatStr);
  }
}

export function formatTimestampWithTimezone(
  timestamp: Date | string | null | undefined,
  timezone?: string
): string {
  if (!timestamp) return 'N/A';
  
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const tz = timezone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  
  try {
    const zonedDate = toZonedTime(date, tz);
    const tzAbbr = formatTZ(zonedDate, 'zzz', { timeZone: tz });
    return `${formatTZ(zonedDate, 'MMM d, yyyy h:mm a', { timeZone: tz })} ${tzAbbr}`;
  } catch (error) {
    return formatDate(date, 'MMM d, yyyy h:mm a');
  }
}

export function formatDuration(startTime: Date | string | null | undefined, endTime: Date | string | null | undefined): string {
  if (!startTime || !endTime) return 'N/A';
  
  const start = typeof startTime === 'string' ? new Date(startTime) : startTime;
  const end = typeof endTime === 'string' ? new Date(endTime) : endTime;
  
  const durationMs = end.getTime() - start.getTime();
  
  if (durationMs < 0) return 'N/A';
  
  const seconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    const remainingSeconds = seconds % 60;
    return `${hours}h ${remainingMinutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${seconds}s`;
  }
}

export function formatRelativeTime(timestamp: Date | string | null | undefined): string {
  if (!timestamp) return 'N/A';
  
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  return formatDistanceToNow(date, { addSuffix: true });
}
