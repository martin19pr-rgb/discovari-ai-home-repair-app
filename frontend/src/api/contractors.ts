import { supabase } from '@/lib/supabase';

export async function getNearbyContractors(location: string, category?: string) {
  const response = await fetch('/api/contractors/nearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ location, category }),
  });
  if (!response.ok) throw new Error('Failed to fetch contractors');
  return response.json();
}

export async function getContractorProfile(contractorId: string) {
  const response = await fetch(`/api/contractors/${contractorId}`);
  if (!response.ok) throw new Error('Failed to fetch contractor profile');
  return response.json();
}

export async function updateContractorStatus(contractorId: string, status: string) {
  const response = await fetch(`/api/contractors/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contractorId, status }),
  });
  if (!response.ok) throw new Error('Failed to update contractor status');
  return response.json();
}

export async function getContractorSlots(contractorId: string) {
  const response = await fetch(`/api/contractors/slots?contractorId=${contractorId}`);
  if (!response.ok) throw new Error('Failed to fetch contractor slots');
  return response.json();
}
