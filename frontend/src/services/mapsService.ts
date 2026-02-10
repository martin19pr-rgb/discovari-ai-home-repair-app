/**
 * Google Maps API Service
 * Handles geolocation, distance calculations, and real-time tracking
 */

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export interface Location {
  lat: number;
  lng: number;
}

export interface DistanceResult {
  distance: number; // in kilometers
  duration: number; // in minutes
  route?: string; // Route description
}

/**
 * Calculate distance between two points using Haversine formula
 */
export function calculateDistance(point1: Location, point2: Location): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(point2.lat - point1.lat);
  const dLon = toRad(point2.lng - point1.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) *
      Math.cos(toRad(point2.lat)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Get distance and ETA using Google Maps Distance Matrix API
 */
export async function getDistanceAndETA(
  origin: Location,
  destination: Location
): Promise<DistanceResult> {
  if (!GOOGLE_MAPS_API_KEY) {
    // Fallback to Haversine calculation
    const distance = calculateDistance(origin, destination);
    return {
      distance,
      duration: Math.round(distance * 2), // Estimate 2 min per km
    };
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/distancematrix/json?` +
      `origins=${origin.lat},${origin.lng}&` +
      `destinations=${destination.lat},${destination.lng}&` +
      `key=${GOOGLE_MAPS_API_KEY}&` +
      `units=metric`
    );

    const data = await response.json();

    if (data.status === 'OK' && data.rows[0]?.elements[0]?.status === 'OK') {
      const element = data.rows[0].elements[0];
      return {
        distance: element.distance.value / 1000, // Convert to km
        duration: Math.round(element.duration.value / 60), // Convert to minutes
        route: element.distance.text,
      };
    }
  } catch (error) {
    console.error('Google Maps API error:', error);
  }

  // Fallback
  const distance = calculateDistance(origin, destination);
  return {
    distance,
    duration: Math.round(distance * 2),
  };
}

/**
 * Watch user's current position
 */
export function watchPosition(
  onUpdate: (location: Location) => void,
  onError?: (error: GeolocationPositionError) => void
): number | null {
  if (!navigator.geolocation) {
    onError?.(new GeolocationPositionError('Geolocation not supported'));
    return null;
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      onUpdate({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    },
    (error) => {
      console.error('Geolocation error:', error);
      onError?.(error);
    },
    {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 30000, // 30 seconds
    }
  );

  return watchId;
}

/**
 * Get current position once
 */
export function getCurrentPosition(): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
      }
    );
  });
}

/**
 * Format address from coordinates (reverse geocoding)
 */
export async function reverseGeocode(location: Location): Promise<string> {
  if (!GOOGLE_MAPS_API_KEY) {
    return `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?` +
      `latlng=${location.lat},${location.lng}&` +
      `key=${GOOGLE_MAPS_API_KEY}`
    );

    const data = await response.json();
    if (data.status === 'OK' && data.results[0]) {
      return data.results[0].formatted_address;
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error);
  }

  return `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
}

function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// GeolocationPositionError polyfill for TypeScript
class GeolocationPositionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeolocationPositionError';
  }
}
