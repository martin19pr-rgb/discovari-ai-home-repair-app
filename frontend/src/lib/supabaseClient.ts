// src/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Supabase URL and Anon Key are required. Check .env file.');
  // Don't throw in dev - use dummies or alert
  alert('Supabase config missing - check console for details');
  throw new Error('Supabase configuration missing'); // Keep throw for now
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);