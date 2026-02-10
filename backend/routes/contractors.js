const express = require('express');
const router = express.Router();
const { supabase } = require('../supabase');
const { requireAuth } = require('../middleware/auth');

function toRad(deg) { return (deg * Math.PI) / 180; }
function haversineKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

// GET /api/contractors/nearby?lat&lng&radiusKm&role
router.get('/nearby', async (req, res) => {
  const lat = parseFloat(String(req.query.lat ?? ''));
  const lng = parseFloat(String(req.query.lng ?? ''));
  const radiusKm = parseFloat(String(req.query.radiusKm ?? '50'));
  const role = req.query.role;

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'lat and lng required' });
  }

  let query = supabase.from('contractors').select('*').in('status', ['available', 'on-site']);
  if (role) {
    query = query.contains('specialties', [String(role)]);
  }
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: 'Failed to fetch contractors' });

  const origin = { lat, lng };
  const withDistance = (data || [])
    .map((c) => {
      const loc = c.current_location || {};
      const target = { lat: Number(loc.lat), lng: Number(loc.lng) };
      const distance_km = Number.isFinite(target.lat) && Number.isFinite(target.lng)
        ? haversineKm(origin, target)
        : undefined;
      return { ...c, distance_km };
    })
    .filter((c) => c.distance_km === undefined || c.distance_km <= radiusKm)
    .sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));

  return res.json(withDistance);
});

// POST /api/contractors/update { lat, lng, status? }
router.post('/update', requireAuth, async (req, res) => {
  const { lat, lng, status } = req.body || {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'lat and lng required' });
  }

  // ensure contractor profile exists
  const { data: contractor, error: cErr } = await supabase
    .from('contractors').select('id').eq('id', req.user.id).single();
  if (cErr || !contractor) return res.status(404).json({ error: 'Contractor not found' });

  const updates = {
    current_location: { lat: Number(lat), lng: Number(lng), updated_at: new Date().toISOString() },
    last_status_update: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  if (status && ['offline', 'available', 'on-site'].includes(String(status))) {
    updates.status = status;
  }

  const { error: updErr } = await supabase.from('contractors').update(updates).eq('id', req.user.id);
  if (updErr) return res.status(500).json({ error: 'Failed to update' });
  return res.json({ success: true });
});

module.exports = router;
