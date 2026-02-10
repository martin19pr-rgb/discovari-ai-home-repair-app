import { NextApiRequest, NextApiResponse } from 'next';
import { createClient } from '@supabase/supabase-js';
import { createApiHandler } from '@/lib/api/api-utils';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// GET /api/jobs/[id] - Get a specific job by ID
async function getJobById(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const { data: job, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching job:', error);
    return res.status(404).json({ error: 'Job not found' });
  }

  // Check if user has permission to view this job
  if (job.user_id !== user.id && job.contractor_id !== user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  return res.status(200).json(job);
}

// PUT /api/jobs/[id] - Update a job
async function updateJob(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Get the existing job to check permissions
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    return res.status(404).json({ error: 'Job not found' });
  }

  // Check if user has permission to update this job
  if (existingJob.user_id !== user.id && existingJob.contractor_id !== user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Prepare update data
  const updateData = { ...req.body, updated_at: new Date().toISOString() };

  // If user is not the owner, they can only update certain fields
  if (existingJob.user_id !== user.id) {
    const allowedUpdates = ['status', 'scheduled_date', 'scheduled_time', 'estimated_duration'];
    for (const key in updateData) {
      if (!allowedUpdates.includes(key)) {
        delete updateData[key];
      }
    }
  }

  const { data: job, error: updateError } = await supabase
    .from('jobs')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (updateError) {
    console.error('Error updating job:', updateError);
    return res.status(500).json({ error: 'Failed to update job' });
  }

  return res.status(200).json(job);
}

// DELETE /api/jobs/[id] - Delete a job
async function deleteJob(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  
  const { data: { user }, error: authError } = await supabase.auth.getUser(
    req.headers.authorization?.split(' ')[1] || ''
  );

  if (authError || !user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // Get the existing job to check permissions
  const { data: existingJob, error: fetchError } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchError || !existingJob) {
    return res.status(404).json({ error: 'Job not found' });
  }

  // Only the job owner can delete the job
  if (existingJob.user_id !== user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  // Don't allow deletion if job is in progress or completed
  if (['in_progress', 'completed'].includes(existingJob.status)) {
    return res.status(400).json({ error: 'Cannot delete a job that is in progress or completed' });
  }

  const { error: deleteError } = await supabase
    .from('jobs')
    .delete()
    .eq('id', id);

  if (deleteError) {
    console.error('Error deleting job:', deleteError);
    return res.status(500).json({ error: 'Failed to delete job' });
  }

  return res.status(204).end();
}

const handler = createApiHandler({
  GET: getJobById,
  PUT: updateJob,
  DELETE: deleteJob,
});

export default handler;
