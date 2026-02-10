import { NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { createApiHandler, ApiRequest } from '@/lib/api/api-utils';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

async function getNearby(req: ApiRequest, res: NextApiResponse) {
  const lat = parseFloat(String(req.query.lat ?? ''));
  const lng = parseFloat(String(req.query.lng ?? ''));
  const radiusKm = parseFloat(String(req.query.radiusKm ?? '50'));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'lat and lng are required query params' });
  }

  const { data: contractors, error } = await supabase
    .from('contractors')
    .select('*')
    .in('status', ['available', 'on-site']);

  if (error) {
    console.error('Error fetching contractors:', error);
    return res.status(500).json({ error: 'Failed to fetch contractors' });
  }

  const origin = { lat, lng };
  const withDistance = (contractors || [])
    .map((c: any) => {
      const loc = c.current_location || {};
      const target = { lat: Number(loc.lat), lng: Number(loc.lng) };
      const distance_km = Number.isFinite(target.lat) && Number.isFinite(target.lng)
        ? haversineKm(origin, target)
        : undefined;
      return { ...c, distance_km };
    })
    .filter((c) => c.distance_km === undefined || c.distance_km <= radiusKm)
    .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));

  return res.status(200).json(withDistance);
}

export default createApiHandler({ GET: getNearby });
