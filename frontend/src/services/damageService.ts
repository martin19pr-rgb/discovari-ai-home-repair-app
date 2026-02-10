import { supabase } from '@/lib/supabase';

export interface DamageReport {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
  images?: string[];
  location?: {
    address: string;
    city?: string;
    province?: string;
    coordinates?: { lat: number; lng: number };
  };
  created_at: string;
  updated_at: string;
}

export interface DamageDiagnosis {
  id: string;
  damage_report_id: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  estimated_cost_min: number;
  estimated_cost_max: number;
  urgency: string;
  description: string;
  confidence: number;
  recommended_solutions: string[];
  risks: string[];
  created_at: string;
}

export interface PricingEstimate {
  base_price: number;
  labor_cost: number;
  materials_cost: number;
  total_min: number;
  total_max: number;
  currency: string;
  breakdown: {
    item: string;
    cost: number;
  }[];
}

// Real-world South African pricing data
const PRICING_MATRIX: Record<string, { base: number; labor_per_hour: number; materials_multiplier: number }> = {
  'Plumbing': { base: 500, labor_per_hour: 300, materials_multiplier: 1.2 },
  'Electrical': { base: 600, labor_per_hour: 400, materials_multiplier: 1.3 },
  'Roofing': { base: 2000, labor_per_hour: 500, materials_multiplier: 1.5 },
  'HVAC': { base: 800, labor_per_hour: 350, materials_multiplier: 1.4 },
  'Structural': { base: 5000, labor_per_hour: 600, materials_multiplier: 2.0 },
  'Appliance': { base: 300, labor_per_hour: 250, materials_multiplier: 1.1 },
  'Painting': { base: 1500, labor_per_hour: 200, materials_multiplier: 1.3 },
  'Security': { base: 400, labor_per_hour: 300, materials_multiplier: 1.5 },
  'General': { base: 300, labor_per_hour: 250, materials_multiplier: 1.1 },
};

export const damageService = {
  // Create a damage report
  async createReport(reportData: Omit<DamageReport, 'id' | 'created_at' | 'updated_at'>): Promise<DamageReport> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('damage_reports')
      .insert([
        {
          ...reportData,
          user_id: user.id,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error creating damage report:', error);
      throw error;
    }

    return data;
  },

  // Upload images to Supabase Storage
  async uploadImages(reportId: string, images: File[]): Promise<string[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const uploadedUrls: string[] = [];

    for (const image of images) {
      const fileName = `${reportId}/${Date.now()}_${image.name}`;
      const { data, error } = await supabase.storage
        .from('damage-images')
        .upload(fileName, image, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.error('Error uploading image:', error);
        continue;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('damage-images')
        .getPublicUrl(fileName);

      uploadedUrls.push(publicUrl);
    }

    return uploadedUrls;
  },

  // Analyze damage using AI (calls backend API)
  async analyzeDamage(
    reportId: string,
    description: string,
    category: string,
    images?: string[]
  ): Promise<DamageDiagnosis> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Call backend API for AI diagnosis
    const response = await fetch(`${import.meta.env.VITE_API_URL || ''}/api/v1/diagnose`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
      },
      body: JSON.stringify({
        report_id: reportId,
        description,
        category,
        images,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to analyze damage');
    }

    const diagnosis = await response.json();

    // Save diagnosis to database
    const { data, error } = await supabase
      .from('damage_diagnoses')
      .insert([
        {
          ...diagnosis,
          damage_report_id: reportId,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error('Error saving diagnosis:', error);
      throw error;
    }

    return data;
  },

  // Calculate pricing based on South African market rates
  calculatePricing(
    category: string,
    severity: 'Low' | 'Medium' | 'High' | 'Critical',
    estimatedHours: number = 2
  ): PricingEstimate {
    const pricing = PRICING_MATRIX[category] || PRICING_MATRIX['General'];
    
    const severityMultiplier = {
      'Low': 0.8,
      'Medium': 1.0,
      'High': 1.5,
      'Critical': 2.0,
    }[severity];

    const base_price = pricing.base * severityMultiplier;
    const labor_cost = pricing.labor_per_hour * estimatedHours;
    const materials_cost = base_price * pricing.materials_multiplier * severityMultiplier;

    const total_min = Math.round((base_price + labor_cost * 0.9 + materials_cost * 0.9) / 100) * 100;
    const total_max = Math.round((base_price + labor_cost * 1.1 + materials_cost * 1.1) / 100) * 100;

    return {
      base_price: Math.round(base_price),
      labor_cost: Math.round(labor_cost),
      materials_cost: Math.round(materials_cost),
      total_min,
      total_max,
      currency: 'ZAR',
      breakdown: [
        { item: 'Base service fee', cost: Math.round(base_price) },
        { item: 'Labor', cost: Math.round(labor_cost) },
        { item: 'Materials', cost: Math.round(materials_cost) },
      ],
    };
  },

  // Get diagnosis by report ID
  async getDiagnosis(reportId: string): Promise<DamageDiagnosis | null> {
    const { data, error } = await supabase
      .from('damage_diagnoses')
      .select('*')
      .eq('damage_report_id', reportId)
      .single();

    if (error) {
      console.error('Error fetching diagnosis:', error);
      return null;
    }

    return data;
  },

  // Get user's damage reports
  async getUserReports(): Promise<DamageReport[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('damage_reports')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching damage reports:', error);
      throw error;
    }

    return data || [];
  },
};
