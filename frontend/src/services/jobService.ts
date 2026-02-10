import { supabase } from '../lib/supabaseClient';
import { Job } from '../lib/supabaseClient';

export const jobService = {
  // Create a new job
  async createJob(jobData: Omit<Job, 'id' | 'created_at' | 'updated_at' | 'status'>): Promise<Job> {
    const { data, error } = await supabase
      .from('jobs')
      .insert([
        {
          ...jobData,
          status: 'pending',
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating job:', error);
      throw error;
    }

    return data;
  },

  // Get a job by ID
  async getJobById(id: string): Promise<Job | null> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*, contractor:contractors(*)')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`Error fetching job ${id}:`, error);
      throw error;
    }

    return data;
  },

  // Get jobs for a specific user
  async getUserJobs(userId: string): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*, contractor:contractors(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error(`Error fetching jobs for user ${userId}:`, error);
      throw error;
    }

    return data || [];
  },

  // Update job status
  async updateJobStatus(jobId: string, status: Job['status']): Promise<void> {
    const { error } = await supabase
      .from('jobs')
      .update({ 
        status,
        updated_at: new Date().toISOString() 
      })
      .eq('id', jobId);

    if (error) {
      console.error(`Error updating job ${jobId} status:`, error);
      throw error;
    }
  },

  // Assign a contractor to a job
  async assignContractor(jobId: string, contractorId: string): Promise<void> {
    const { error } = await supabase
      .from('jobs')
      .update({ 
        contractor_id: contractorId,
        status: 'assigned',
        updated_at: new Date().toISOString() 
      })
      .eq('id', jobId);

    if (error) {
      console.error(`Error assigning contractor to job ${jobId}:`, error);
      throw error;
    }
  },

  // Get jobs for a specific contractor
  async getContractorJobs(contractorId: string): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*, user:users(*)')
      .eq('contractor_id', contractorId)
      .order('scheduled_date', { ascending: true });

    if (error) {
      console.error(`Error fetching jobs for contractor ${contractorId}:`, error);
      throw error;
    }

    return data || [];
  },

  // Cancel a job
  async cancelJob(jobId: string, reason?: string): Promise<void> {
    const { error } = await supabase
      .from('jobs')
      .update({ 
        status: 'cancelled',
        cancellation_reason: reason,
        updated_at: new Date().toISOString() 
      })
      .eq('id', jobId);

    if (error) {
      console.error(`Error cancelling job ${jobId}:`, error);
      throw error;
    }
  },
};
