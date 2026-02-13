/**
 * API Service Layer - Centralized API calls to backend
 * Handles authentication, error handling, and data transformation
 */

import { supabase } from '@/lib/supabase';
import { PricingEngine, PricingFactors, PriceEstimate } from './pricingEngine';
import { getDistanceAndETA, Location as LocationType } from './mapsService';
import { generateDiagnosisExplanation, matchContractors as enhancedMatch } from './aiService';

export interface DamageReport {
  id?: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  urgency: string;
  severity?: 'Low' | 'Medium' | 'High' | 'Emergency';
  location?: string;
  images?: string[]; // URLs or base64 data
  status?: 'pending' | 'diagnosed' | 'matched' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  created_at?: string;
  updated_at?: string;
}

export interface DiagnosisResult {
  id: string;
  damage_report_id: string;
  category: string;
  severity: 'Low' | 'Medium' | 'High' | 'Emergency';
  description: string;
  cause?: string;
  risks?: string[];
  recommended_fixes?: string[];
  price_estimate: PriceEstimate;
  confidence: number;
  ai_analysis?: string;
  created_at: string;
}

export type AppointmentSlot = {
  start_time: string;
  end_time?: string;
  status?: 'available' | 'booked' | 'held';
  notes?: string;
};

export interface Contractor {
  id: string;
  business_name: string;
  description?: string;
  phone_number: string;
  address?: any;
  service_areas: string[];
  specialties: string[];
  license_number?: string;
  insurance_verified: boolean;
  rating: number;
  review_count: number;
  hourly_rate?: number;
  appointment_slots?: AppointmentSlot[];
  status: 'offline' | 'on-site' | 'available';
  current_location?: { lat: number; lng: number };
  distance_km?: number;
  eta_minutes?: number;
  created_at: string;
}

export interface Booking {
  id?: string;
  damage_report_id: string;
  contractor_id: string;
  scheduled_date: string;
  scheduled_time: string;
  status: 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  notes?: string;
  created_at?: string;
}

class ApiService {
  private baseUrl = import.meta.env.VITE_API_URL || '';

  /**
   * Get authentication headers
   */
  private async getAuthHeaders(): Promise<HeadersInit> {
    const { data: { session } } = await supabase.auth.getSession();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }

    return headers;
  }

  /**
   * Get contractor details by id
   */
  async getContractorById(contractorId: string): Promise<Contractor | null> {
    try {
      const { data, error } = await supabase
        .from('contractors')
        .select('*')
        .eq('id', contractorId)
        .single();

      if (error) throw error;
      return data || null;
    } catch (error: any) {
      console.error('Error fetching contractor:', error);
      throw new Error('Failed to fetch contractor: ' + error.message);
    }
  }

  /**
   * Upload image to storage
   */
  async uploadImage(file: Blob, filename: string): Promise<string> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const fileExt = filename.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('damage-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('damage-images')
        .getPublicUrl(data.path);

      return publicUrl;
    } catch (error: any) {
      console.error('Error uploading image:', error);
      throw new Error('Failed to upload image: ' + error.message);
    }
  }

  /**
   * Create damage report
   */
  async createDamageReport(report: DamageReport, imageFiles: File[]): Promise<DamageReport> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Upload images
      const imageUrls: string[] = [];
      for (const file of imageFiles) {
        const url = await this.uploadImage(file, file.name);
        imageUrls.push(url);
      }

      // Create report in database
      const { data, error } = await supabase
        .from('damage_reports')
        .insert({
          user_id: user.id,
          title: report.title,
          description: report.description,
          category: report.category,
          urgency: report.urgency,
          location: report.location,
          images: imageUrls,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Error creating damage report:', error);
      throw new Error('Failed to create damage report: ' + error.message);
    }
  }

  /**
   * Diagnose damage using AI (OpenAI Vision + enhanced analysis)
   */
  async diagnoseDamage(
    reportId: string,
    description: string,
    images: string[] | File[],
    category: string
  ): Promise<DiagnosisResult> {
    try {
      // Analyze images with OpenAI Vision if available
      let visionAnalysis: any = null;
      if (images && images.length > 0) {
        try {
          const { analyzeDamagePhoto, fileToBase64 } = await import('./openaiService');
          // Get first image and analyze
          const firstImage = images[0];
          let imageBase64: string;
          
          if (typeof firstImage === 'string') {
            imageBase64 = firstImage.startsWith('data:')
              ? firstImage.split(',')[1]
              : firstImage;
          } else {
            imageBase64 = await fileToBase64(firstImage);
          }

          visionAnalysis = await analyzeDamagePhoto(imageBase64, description);
        } catch (error) {
          console.warn('Vision API error, using fallback:', error);
        }
      }

      // Use vision analysis or fallback to description analysis
      let severity: 'Low' | 'Medium' | 'High' | 'Emergency' = 'Medium';
      let detectedCategory = category;
      
      if (visionAnalysis) {
        severity = visionAnalysis.severity;
        if (visionAnalysis.category === 'Indoor Plumbing' || visionAnalysis.category === 'Outdoor Plumbing') {
          detectedCategory = 'Plumbing';
        }
      } else {
        // Fallback analysis
        const lowerDesc = description.toLowerCase();
        if (lowerDesc.includes('emergency') || lowerDesc.includes('urgent') || lowerDesc.includes('flooding')) {
          severity = 'Emergency';
        } else if (lowerDesc.includes('severe') || lowerDesc.includes('major') || lowerDesc.includes('broken')) {
          severity = 'High';
        } else if (lowerDesc.includes('minor') || lowerDesc.includes('small') || lowerDesc.includes('slight')) {
          severity = 'Low';
        }
      }

      // Get user location for pricing
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = user 
        ? await supabase.from('profiles').select('address').eq('id', user.id).single()
        : { data: null };

      // Calculate price estimate
      const pricingFactors: PricingFactors = {
        category: category as any,
        severity,
        location: profile?.address?.province || 'Gauteng',
        size: 'Medium', // Could be determined from images
        complexity: 'Moderate',
        urgency: 'Medium',
        materialsRequired: true,
      };

      const priceEstimate = PricingEngine.calculateEstimate(pricingFactors);

      // Get user location for better AI analysis
      let userProvince: string | undefined;
      if (user) {
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('address')
          .eq('id', user.id)
          .single();
        userProvince = userProfile?.address?.province || undefined;
      }

      const aiAnalysis = this.generateAIAnalysis(
        category, 
        severity, 
        description,
        userProvince
      );

      // Save diagnosis to database
      const { data, error } = await supabase
        .from('diagnoses')
        .insert({
          damage_report_id: reportId,
          category: detectedCategory,
          severity,
          description: aiAnalysis.description,
          cause: aiAnalysis.cause,
          risks: aiAnalysis.risks,
          recommended_fixes: aiAnalysis.fixes,
          price_estimate: priceEstimate,
          confidence: visionAnalysis?.confidence || 0.85,
          ai_analysis: aiAnalysis.fullAnalysis,
          vision_analysis: visionAnalysis || null,
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error: any) {
      console.error('Error diagnosing damage:', error);
      throw new Error('Failed to diagnose damage: ' + error.message);
    }
  }

  /**
   * Generate AI analysis using enhanced AI service
   */
  private generateAIAnalysis(
    category: string,
    severity: string,
    description: string,
    location?: string,
    visionAnalysis?: any
  ): {
    description: string;
    cause: string;
    risks: string[];
    fixes: string[];
    fullAnalysis: string;
  } {
    const explanation = generateDiagnosisExplanation(
      category,
      severity as 'Low' | 'Medium' | 'High' | 'Emergency',
      description,
      location
    );

    // Enhance with vision analysis if available
    const detectedIssues = visionAnalysis?.detectedIssues || [];
    const recommendations = visionAnalysis?.recommendations || explanation.recommendedFixes;
    const confidence = visionAnalysis?.confidence || explanation.confidence;

    return {
      description: `${explanation.empathetic} ${visionAnalysis?.description || description}`,
      cause: detectedIssues.length > 0 
        ? `${explanation.cause} Detected issues: ${detectedIssues.join(', ')}.`
        : explanation.cause,
      risks: explanation.risks,
      fixes: recommendations,
      fullAnalysis: `AI Vision Analysis (Confidence: ${(confidence * 100).toFixed(0)}%): ${explanation.empathetic} This ${category} issue has been classified as ${severity}. ${detectedIssues.length > 0 ? `Detected: ${detectedIssues.join(', ')}. ` : ''}${explanation.cause}`,
    };
  }

  /**
   * Match contractors for a damage report
   */
  async matchContractors(
    reportId: string,
    location?: { lat: number; lng: number },
    category?: string
  ): Promise<Contractor[]> {
    try {
      // Query contractors by specialty and status
      let query = supabase
        .from('contractors')
        .select('*')
        .in('status', ['available', 'on-site']); // Only available or on-site contractors

      if (category) {
        query = query.contains('specialties', [category]);
      }

      const { data: contractors, error } = await query;

      if (error) throw error;

      const matched = enhancedMatch(
        contractors || [],
        category || '',
        'Medium' as any, // Will be improved with actual severity from diagnosis
        location
      );

      // Calculate distance and ETA for each contractor
      const contractorsWithDistance = await Promise.all(
        matched.map(async (c) => {
          if (location && c.current_location) {
            try {
              const result = await getDistanceAndETA(location, c.current_location);
              return {
                ...c,
                distance_km: result.distance,
                eta_minutes: result.duration,
              };
            } catch (error) {
              // Fallback to Haversine
              const distance = this.calculateDistance(location, c.current_location);
              return {
                ...c,
                distance_km: distance,
                eta_minutes: Math.round(distance * 2),
              };
            }
          }
          return c;
        })
      );

      return contractorsWithDistance;
    } catch (error: any) {
      console.error('Error matching contractors:', error);
      throw new Error('Failed to match contractors: ' + error.message);
    }
  }

  /**
   * Update contractor status
   */
  async updateContractorStatus(
    contractorId: string,
    status: 'offline' | 'on-site' | 'available',
    location?: { lat: number; lng: number }
  ): Promise<void> {
    try {
      const updateData: any = { status, updated_at: new Date().toISOString() };
      
      if (location) {
        updateData.current_location = location;
      }

      const { error } = await supabase
        .from('contractors')
        .update(updateData)
        .eq('id', contractorId);

      if (error) throw error;
    } catch (error: any) {
      console.error('Error updating contractor status:', error);
      throw new Error('Failed to update contractor status: ' + error.message);
    }
  }

  /**
   * Create booking
   */
  async createBooking(booking: Booking): Promise<Booking> {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          damage_report_id: booking.damage_report_id,
          contractor_id: booking.contractor_id,
          scheduled_date: booking.scheduled_date,
          scheduled_time: booking.scheduled_time,
          status: 'scheduled',
          notes: booking.notes,
        })
        .select()
        .single();

      if (error) throw error;

      // Update contractor status to 'on-site' if scheduled for today
      const scheduledDateTime = new Date(`${booking.scheduled_date}T${booking.scheduled_time}`);
      const now = new Date();
      if (scheduledDateTime <= new Date(now.getTime() + 2 * 60 * 60 * 1000)) { // Within 2 hours
        await this.updateContractorStatus(booking.contractor_id, 'on-site');
      }

      return data;
    } catch (error: any) {
      console.error('Error creating booking:', error);
      throw new Error('Failed to create booking: ' + error.message);
    }
  }

  /**
   * Get booking details by id
   */
  async getBookingById(bookingId: string): Promise<Booking | null> {
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (error) throw error;
      return data || null;
    } catch (error: any) {
      console.error('Error fetching booking:', error);
      throw new Error('Failed to fetch booking: ' + error.message);
    }
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(
    point1: { lat: number; lng: number },
    point2?: { lat: number; lng: number } | LocationType
  ): number | undefined {
    if (!point2) return undefined;

    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLon = this.toRad(point2.lng - point1.lng);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(point1.lat)) *
        Math.cos(this.toRad(point2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Get user profile from backend
   */
  async getProfile(): Promise<{ role: string; profileStep?: number } | null> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${this.baseUrl}/api/auth/profile`, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error('Failed to fetch profile');
      }

      return await response.json();
    } catch (error: any) {
      console.error('Error fetching profile:', error);
      return null;
    }
  }

  /**
   * Create or update user profile
   */
  async createProfile(data: { role: string; profileStep?: number }): Promise<void> {
    try {
      const headers = await this.getAuthHeaders();
      const response = await fetch(`${this.baseUrl}/api/auth/profile`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to create profile');
      }
    } catch (error: any) {
      console.error('Error creating profile:', error);
      throw error;
    }
  }

  /**
   * Get real-time contractor status (for WebSocket or polling)
   */
  async subscribeToContractorStatus(
    contractorId: string,
    callback: (status: Contractor['status'], location?: { lat: number; lng: number }) => void
  ): Promise<() => void> {
    // Set up Supabase real-time subscription
    const subscription = supabase
      .channel(`contractor:${contractorId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'contractors',
          filter: `id=eq.${contractorId}`,
        },
        (payload) => {
          const contractor = payload.new as Contractor;
          callback(contractor.status, contractor.current_location);
        }
      )
      .subscribe();

    // Return unsubscribe function
    return () => {
      subscription.unsubscribe();
    };
  }
}

export const apiService = new ApiService();
