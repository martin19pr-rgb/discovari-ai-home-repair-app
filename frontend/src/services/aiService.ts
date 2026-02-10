/**
 * Enhanced AI Service - Improved logic for diagnosis, matching, and voice scheduling
 */

import type { Contractor } from './apiService';

export interface DiagnosisExplanation {
  empathetic: string;
  cause: string;
  risks: string[];
  recommendedFixes: string[];
  urgencyLevel: 'Low' | 'Medium' | 'High' | 'Emergency';
  confidence: number;
}

/**
 * Generate empathetic, detailed AI explanation
 */
export const generateDiagnosisExplanation = (
  category: string,
  severity: 'Low' | 'Medium' | 'High' | 'Emergency',
  description: string,
  location?: string
): DiagnosisExplanation => {
  const locationText = location ? ` in ${location}` : '';
  
  // Empathetic opening based on severity
  const empatheticOpenings: Record<string, string> = {
    Emergency: `I understand this is urgent and stressful${locationText}. Let's get this fixed quickly and safely.`,
    High: `I can see this is concerning${locationText}. This needs attention soon to prevent further damage.`,
    Medium: `This is a manageable issue${locationText}. With the right approach, we can resolve this effectively.`,
    Low: `This is a minor issue${locationText}. Good catch reporting it early - we can address this proactively.`,
  };

  // Category-specific causes
  const causes: Record<string, string> = {
    Plumbing: 'Common causes include worn seals, pipe corrosion, blockages, or temperature-related stress. In older homes, aging infrastructure is often a factor.',
    Electrical: 'Possible causes include faulty wiring, overloaded circuits, damaged outlets, or outdated electrical systems. Safety should be the top priority.',
    Roofing: 'Often caused by damaged tiles, worn flashing, structural shifts, or weather damage. Water infiltration can compound issues quickly.',
    HVAC: 'May be due to filter issues, refrigerant leaks, compressor problems, or ductwork damage. Regular maintenance helps prevent these.',
    Structural: 'Can result from foundation shifts, water damage, age-related settling, or impact damage. Professional assessment is critical.',
  };

  // Risk assessment based on severity
  const riskTemplates: Record<string, string[]> = {
    Emergency: [
      'Immediate safety hazard - do not delay',
      'Risk of further damage escalating rapidly',
      'Potential for water/fire/electric shock if left untreated',
      'May impact habitability of affected areas',
    ],
    High: [
      'Further damage likely within days if unaddressed',
      'Potential safety concerns developing',
      'Costs may increase significantly if delayed',
      'Could affect other systems or areas',
    ],
    Medium: [
      'Gradual deterioration if left unaddressed',
      'Minor inconvenience that could worsen',
      'May impact efficiency or comfort',
      'Best addressed within a reasonable timeframe',
    ],
    Low: [
      'Minimal immediate impact',
      'Preventive maintenance recommended',
      'May worsen slowly over time',
      'Planning ahead saves money and stress',
    ],
  };

  // Recommended fixes
  const fixes: Record<string, string[]> = {
    Emergency: [
      'Immediate professional assessment required',
      'Temporary containment if safe to do so',
      'Emergency contractor dispatch',
      'Follow-up permanent repair scheduled',
    ],
    High: [
      'Professional inspection within 24-48 hours',
      'Temporary fix to stabilize situation',
      'Detailed repair plan with contractor',
      'Priority scheduling for permanent solution',
    ],
    Medium: [
      'Professional assessment and quote',
      'Schedule repair at convenient time',
      'Consider insurance coverage options',
      'Plan for proper maintenance afterward',
    ],
    Low: [
      'Non-urgent professional consultation',
      'Schedule at your convenience',
      'Get multiple quotes if desired',
      'Consider bundling with other maintenance',
    ],
  };

  // Confidence calculation (simplified)
  const confidence = description.length > 50 
    ? Math.min(0.95, 0.7 + (description.length / 500) * 0.25)
    : 0.65;

  return {
    empathetic: empatheticOpenings[severity] || empatheticOpenings.Medium,
    cause: causes[category] || 'Requires professional assessment to determine exact cause.',
    risks: riskTemplates[severity] || riskTemplates.Medium,
    recommendedFixes: fixes[severity] || fixes.Medium,
    urgencyLevel: severity,
    confidence: Math.round(confidence * 100) / 100,
  };
};

/**
 * Enhanced contractor matching logic
 * Prioritizes: status > specialty > distance > rating
 */
export const matchContractors = (
  contractors: Contractor[],
  category: string,
  severity: 'Low' | 'Medium' | 'High' | 'Emergency',
  userLocation?: { lat: number; lng: number }
): Contractor[] => {
  if (!contractors || contractors.length === 0) {
    return [];
  }

  // Filter by status - only show available or on-site (not offline)
  const availableContractors = contractors.filter(
    c => c.status === 'available' || c.status === 'on-site'
  );

  // Filter by specialty match
  const specialtyMatches = availableContractors.filter(c =>
    c.specialties?.some(s => 
      s.toLowerCase().includes(category.toLowerCase()) ||
      category.toLowerCase().includes(s.toLowerCase())
    )
  );

  // Calculate scores
  const scored = (specialtyMatches.length > 0 ? specialtyMatches : availableContractors).map(contractor => {
    let score = 0;

    // Status bonus (available preferred over on-site)
    if (contractor.status === 'available') score += 100;
    else if (contractor.status === 'on-site') score += 50;

    // Specialty match bonus
    const hasSpecialtyMatch = contractor.specialties?.some(s =>
      s.toLowerCase().includes(category.toLowerCase())
    );
    if (hasSpecialtyMatch) score += 50;

    // Rating bonus (0-40 points)
    score += (contractor.rating || 0) * 8;

    // Distance bonus (closer is better, if location available)
    if (userLocation && contractor.current_location && contractor.distance_km !== undefined) {
      const distanceScore = Math.max(0, 30 - (contractor.distance_km / 10));
      score += distanceScore;
    }

    // Review count bonus (more reviews = more trustworthy)
    const reviewBonus = Math.min(20, (contractor.review_count || 0) / 5);
    score += reviewBonus;

    // Insurance verification bonus
    if (contractor.insurance_verified) score += 10;

    // Severity matching (emergency = prefer highest rated)
    if (severity === 'Emergency' && contractor.rating && contractor.rating >= 4.5) {
      score += 20;
    }

    return {
      contractor,
      score,
    };
  });

  // Sort by score (descending) and return top 5
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(item => item.contractor);
};

/**
 * Parse natural language appointment time
 */
export const parseAppointmentTime = (text: string): {
  date?: Date;
  time?: string;
  confidence: number;
} => {
  const lower = text.toLowerCase();
  const now = new Date();
  let date: Date | undefined;
  let time: string | undefined;
  let confidence = 0.5;

  // Date parsing
  if (lower.includes('tomorrow')) {
    date = new Date(now);
    date.setDate(date.getDate() + 1);
    confidence += 0.3;
  } else if (lower.includes('today')) {
    date = new Date(now);
    confidence += 0.2;
  } else if (lower.includes('monday') || lower.includes('tuesday') || 
             lower.includes('wednesday') || lower.includes('thursday') || 
             lower.includes('friday') || lower.includes('saturday') || 
             lower.includes('sunday')) {
    // Find next occurrence of day
    const dayMap: Record<string, number> = {
      'sunday': 0, 'monday': 1, 'tuesday': 2, 'wednesday': 3,
      'thursday': 4, 'friday': 5, 'saturday': 6,
    };
    for (const [day, dayNum] of Object.entries(dayMap)) {
      if (lower.includes(day)) {
        const daysUntil = (dayNum - now.getDay() + 7) % 7 || 7;
        date = new Date(now);
        date.setDate(date.getDate() + daysUntil);
        confidence += 0.3;
        break;
      }
    }
  } else if (lower.includes('next week')) {
    date = new Date(now);
    date.setDate(date.getDate() + 7);
    confidence += 0.2;
  }

  // Time parsing
  const timeRegex = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i;
  const timeMatch = lower.match(timeRegex);
  
  if (timeMatch) {
    let hours = parseInt(timeMatch[1]);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
    const period = timeMatch[3]?.toLowerCase();

    // Convert to 24-hour format
    if (period === 'pm' && hours !== 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;

    time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    confidence += 0.2;
  } else {
    // Time of day keywords
    if (lower.includes('morning')) {
      time = '09:00';
      confidence += 0.15;
    } else if (lower.includes('afternoon')) {
      time = '14:00';
      confidence += 0.15;
    } else if (lower.includes('evening')) {
      time = '17:00';
      confidence += 0.15;
    }
  }

  return {
    date: date || undefined,
    time,
    confidence: Math.min(1, confidence),
  };
};

/**
 * Generate natural voice response for scheduling
 */
export const generateSchedulingResponse = (
  parsedTime: ReturnType<typeof parseAppointmentTime>,
  availableSlots: string[]
): string => {
  if (parsedTime.confidence < 0.6) {
    return "I didn't quite catch that. Could you please specify a date and time? For example, 'tomorrow at 10 AM' or 'next Tuesday afternoon'.";
  }

  if (!parsedTime.date || !parsedTime.time) {
    return "I understand you'd like to schedule. Could you provide a specific date and time?";
  }

  // Check if time slot is available
  const isAvailable = availableSlots.includes(parsedTime.time);
  
  if (isAvailable) {
    const dateStr = parsedTime.date.toLocaleDateString('en-ZA', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    return `Perfect! I've scheduled your appointment for ${dateStr} at ${parsedTime.time}. Should I confirm this booking?`;
  } else {
    return `I see you'd like ${parsedTime.time}, but that slot isn't available. The closest available times are ${availableSlots.slice(0, 3).join(', ')}. Which would you prefer?`;
  }
};
