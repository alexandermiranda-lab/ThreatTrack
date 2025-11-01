import type { Request } from 'express';

export interface LocationInfo {
  city: string;
  country: string;
  formatted: string;
  ip: string;
}

/**
 * Get user's IP address from request
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'Unknown';
}

/**
 * Get location information from IP address using free IP geolocation API
 */
export async function getLocationFromIp(ip: string): Promise<LocationInfo | null> {
  try {
    // Skip for localhost/private IPs
    if (ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip === 'Unknown') {
      return {
        city: 'Local',
        country: 'Development',
        formatted: 'Local Development',
        ip,
      };
    }

    // Use ip-api.com (free, no API key required)
    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,city,country`);
    
    if (!response.ok) {
      console.warn(`IP location lookup failed: ${response.status}`);
      return null;
    }

    const data = await response.json();
    
    if (data.status === 'success') {
      return {
        city: data.city || 'Unknown',
        country: data.country || 'Unknown',
        formatted: `${data.city || 'Unknown'}, ${data.country || 'Unknown'}`,
        ip,
      };
    }

    return null;
  } catch (error) {
    console.warn('Failed to get IP location:', error);
    return null;
  }
}

/**
 * Get location info from request
 */
export async function getLocationFromRequest(req: Request): Promise<LocationInfo | null> {
  const ip = getClientIp(req);
  return await getLocationFromIp(ip);
}
