import dotenv from 'dotenv';
dotenv.config();

interface DistanceMatrixResponse {
  rows: Array<{
    elements: Array<{
      distance: {
        text: string;
        value: number; // in meters
      };
      duration: {
        text: string;
        value: number; // in seconds
      };
      status: string;
    }>;
  }>;
}

interface DistanceResult {
  distanceKm: number;
  durationMinutes: number;
  distanceText: string;
  durationText: string;
  status: string;
}

export async function calculateDistance(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<DistanceResult> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    throw new Error('GOOGLE_MAPS_API_KEY missing in .env');
  }

  try {
    const origin = `${originLat},${originLng}`;
    const destination = `${destLat},${destLng}`;
    
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/distancematrix/json?` +
      `origins=${encodeURIComponent(origin)}&` +
      `destinations=${encodeURIComponent(destination)}&` +
      `key=${apiKey}&` +
      `units=metric&` +
      `language=en`
    );

    if (!response.ok) {
      throw new Error(`Google Maps API error: ${response.status}`);
    }

    const data = await response.json() as DistanceMatrixResponse;
    
    if (!data.rows || data.rows.length === 0) {
      throw new Error('No distance data returned');
    }

    const element = data.rows[0]?.elements[0];
    
    if (!element) {
      throw new Error('No distance element returned');
    }

    if (element.status !== 'OK') {
      throw new Error(`Distance calculation failed: ${element.status}`);
    }

    return {
      distanceKm: element.distance.value / 1000, // Convert meters to km
      durationMinutes: element.duration.value / 60, // Convert seconds to minutes
      distanceText: element.distance.text,
      durationText: element.duration.text,
      status: element.status
    };
  } catch (error: any) {
    console.error('Google Maps distance calculation error:', error);
    throw new Error(`Failed to calculate distance: ${error.message}`);
  }
}

// Batch distance calculation for multiple contractors
export async function calculateDistancesBatch(
  originLat: number,
  originLng: number,
  destinations: Array<{ lat: number; lng: number; id: string }>
): Promise<Array<{ id: string; result: DistanceResult | null }>> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    throw new Error('GOOGLE_MAPS_API_KEY missing in .env');
  }

  if (destinations.length === 0) {
    return [];
  }

  // Google Maps API allows up to 25 destinations per request
  const batchSize = 25;
  const results: Array<{ id: string; result: DistanceResult | null }> = [];

  for (let i = 0; i < destinations.length; i += batchSize) {
    const batch = destinations.slice(i, i + batchSize);
    const origin = `${originLat},${originLng}`;
    const destCoords = batch.map(d => `${d.lat},${d.lng}`).join('|');
    
    try {
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/distancematrix/json?` +
        `origins=${encodeURIComponent(origin)}&` +
        `destinations=${encodeURIComponent(destCoords)}&` +
        `key=${apiKey}&` +
        `units=metric&` +
        `language=en`
      );

      if (!response.ok) {
        throw new Error(`Google Maps API error: ${response.status}`);
      }

      const data = await response.json() as DistanceMatrixResponse;
      
      if (!data.rows || data.rows.length === 0) {
        throw new Error('No distance data returned');
      }

      const elements = data.rows[0]?.elements;
      
      if (!elements || elements.length !== batch.length) {
        throw new Error('Mismatch in batch distance results');
      }

      batch.forEach((dest, index) => {
        const element = elements[index];
        
        if (element.status === 'OK') {
          results.push({
            id: dest.id,
            result: {
              distanceKm: element.distance.value / 1000,
              durationMinutes: element.duration.value / 60,
              distanceText: element.distance.text,
              durationText: element.duration.text,
              status: element.status
            }
          });
        } else {
          results.push({
            id: dest.id,
            result: null
          });
        }
      });
    } catch (error: any) {
      console.error(`Batch distance calculation error for batch ${i}:`, error);
      
      // Add null results for this batch
      batch.forEach(dest => {
        results.push({
          id: dest.id,
          result: null
        });
      });
    }
  }

  return results;
}

// Fallback Haversine calculation for when Google Maps API fails
export function calculateDistanceHaversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
