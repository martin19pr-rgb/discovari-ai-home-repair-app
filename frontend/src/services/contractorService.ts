import { supabase } from '../lib/supabaseClient';
import { Contractor } from '../lib/supabaseClient';

export const contractorService = {
  // Get all available contractors
  async getContractors(): Promise<Contractor[]> {
    const { data, error } = await supabase
      .from('contractors')
      .select('*')
      .eq('available', true)
      .order('rating', { ascending: false });

    if (error) {
      console.error('Error fetching contractors:', error);
      throw error;
    }

    return data || [];
  },

  // Get a single contractor by ID
  async getContractorById(id: string): Promise<Contractor | null> {
    const { data, error } = await supabase
      .from('contractors')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`Error fetching contractor ${id}:`, error);
      throw error;
    }

    return data;
  },

  // Get contractors by specialty
  async getContractorsBySpecialty(specialty: string): Promise<Contractor[]> {
    const { data, error } = await supabase
      .from('contractors')
      .select('*')
      .eq('specialty', specialty)
      .eq('available', true)
      .order('rating', { ascending: false });

    if (error) {
      console.error(`Error fetching ${specialty} contractors:`, error);
      throw error;
    }

    return data || [];
  },

  // Update contractor availability
  async updateContractorAvailability(id: string, available: boolean): Promise<void> {
    const { error } = await supabase
      .from('contractors')
      .update({ available, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error(`Error updating contractor ${id} availability:`, error);
      throw error;
    }
  },

  // Rate a contractor
  async rateContractor(id: string, rating: number): Promise<void> {
    // Get current contractor data
    const { data: contractor } = await supabase
      .from('contractors')
      .select('rating, reviews')
      .eq('id', id)
      .single();

    if (!contractor) {
      throw new Error('Contractor not found');
    }

    // Calculate new average rating
    const newReviews = (contractor.reviews || 0) + 1;
    const newRating = ((contractor.rating || 0) * (newReviews - 1) + rating) / newReviews;

    // Update contractor with new rating
    const { error } = await supabase
      .from('contractors')
      .update({ 
        rating: parseFloat(newRating.toFixed(1)),
        reviews: newReviews,
        updated_at: new Date().toISOString() 
      })
      .eq('id', id);

    if (error) {
      console.error(`Error rating contractor ${id}:`, error);
      throw error;
    }
  }
};
