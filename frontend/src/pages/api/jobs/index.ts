import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { createApiHandler } from '@/lib/api/api-utils';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// GET /api/jobs - Get all jobs for the authenticated user
export async function getJobs(req: NextApiRequest, res: NextApiResponse) {
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Check if user is a contractor
  const { data: contractor } = await supabase
    .from('contractors')
    .select('id')
    .eq('id', user.id)
    .single();

  let query = supabase
    .from('jobs')
    .select('*')
    .order('created_at', { ascending: false });

  if (contractor) {
    // If user is a contractor, get jobs assigned to them
    query = query.eq('contractor_id', user.id);
  } else {
    // Otherwise, get jobs created by the user
    query = query.eq('user_id', user.id);
  }

  const { data: jobs, error } = await query;

  if (error) {
    console.error('Error fetching jobs:', error);
    return res.status(500).json({ error: 'Failed to fetch jobs' });
  }

  return res.status(200).json(jobs);
}

// POST /api/jobs - Create a new job
export async function createJob(req: NextApiRequest, res: NextApiResponse) {
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const jobData = {
    ...req.body,
    user_id: user.id,
    status: 'pending',
  };

  const { data: job, error } = await supabase
    .from('jobs')
    .insert([jobData])
    .select()
    .single();

  if (error) {
    console.error('Error creating job:', error);
    return res.status(500).json({ error: 'Failed to create job' });
  }

  return res.status(201).json(job);
}

const handler = createApiHandler({
  GET: getJobs,
  POST: createJob,
});

export default handler;
