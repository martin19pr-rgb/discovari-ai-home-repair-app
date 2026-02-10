import { NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { createApiHandler, ApiRequest } from '@/lib/api/api-utils';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

async function updateLocation(req: ApiRequest, res: NextApiResponse) {
  const { lat, lng, status } = req.body || {};

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'lat and lng are required in body' });
  }

  // Identify contractor from auth token (support Node and Fetch headers)
  const authHeader = (req as any).headers?.authorization || (req.headers as any)?.get?.('authorization');
  const token = authHeader?.split(' ')[1] || '';
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Ensure contractor exists
  const { data: contractor, error: contractorErr } = await supabase
    .from('contractors')
    .select('id, status')
    .eq('id', user.id)
    .single();

  if (contractorErr || !contractor) {
    return res.status(404).json({ error: 'Contractor profile not found' });
  }

  const updates: any = {
    current_location: { lat: Number(lat), lng: Number(lng), updated_at: new Date().toISOString() },
    last_status_update: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (status && ['offline', 'available', 'on-site'].includes(String(status))) {
    updates.status = status;
  }

  const { error: updateError } = await supabase
    .from('contractors')
    .update(updates)
    .eq('id', user.id);

  if (updateError) {
    console.error('Error updating contractor location:', updateError);
    return res.status(500).json({ error: 'Failed to update location' });
  }

  return res.status(200).json({ success: true });
}

export default createApiHandler({ POST: updateLocation });
