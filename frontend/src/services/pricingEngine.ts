/**
 * Real-world pricing engine for South African home repairs
 * Based on actual market rates in ZAR (South African Rand)
 */

export type DamageCategory = 
  | 'Plumbing' 
  | 'Electrical' 
  | 'Roofing' 
  | 'HVAC' 
  | 'Structural' 
  | 'Appliance'
  | 'Painting'
  | 'Security'
  | 'General'
  | 'Landscaping';

export type Severity = 'Low' | 'Medium' | 'High' | 'Emergency';

export interface PricingFactors {
  category: DamageCategory;
  severity: Severity;
  location?: string; // e.g., 'Limpopo', 'Gauteng'
  size?: 'Small' | 'Medium' | 'Large'; // Size of affected area
  complexity?: 'Simple' | 'Moderate' | 'Complex';
  urgency?: 'Low' | 'Medium' | 'High' | 'Emergency';
  materialsRequired?: boolean;
  description?: string; // For plumbing-specific analysis
}

export interface PriceEstimate {
  min: number;
  max: number;
  average: number;
  currency: 'ZAR';
  breakdown: {
    labor: number;
    materials: number;
    travel?: number;
    emergencyFee?: number;
  };
  confidence: 'Low' | 'Medium' | 'High';
  notes: string[];
}

// Base pricing data in ZAR - Updated 2026 South African rates
const BASE_PRICES: Record<DamageCategory, { labor: number; materials: number; base: number }> = {
  Plumbing: { labor: 650, materials: 250, base: 600 }, // Avg R650-700/hr, plus call-out
  Electrical: { labor: 550, materials: 300, base: 600 },
  Roofing: { labor: 600, materials: 500, base: 2000 },
  HVAC: { labor: 500, materials: 400, base: 800 },
  Structural: { labor: 700, materials: 800, base: 3000 },
  Appliance: { labor: 400, materials: 250, base: 400 },
  Painting: { labor: 350, materials: 300, base: 1500 },
  Security: { labor: 500, materials: 600, base: 400 },
  General: { labor: 350, materials: 150, base: 300 },
  Landscaping: { labor: 400, materials: 500, base: 500 },
};

// Plumbing-specific pricing (2026 ZA rates)
const PLUMBING_PRICES = {
  minorLeak: { min: 500, max: 800, hours: 1 },
  pipeInstallReplace: { min: 1500, max: 4000, hours: 2.5 },
  drainUnclog: { min: 500, max: 800, hours: 1.5 },
  geyserInstall: { min: 3000, max: 6000, hours: 4 },
  callOutFee: { min: 600, max: 900 },
  hourlyRate: { min: 400, max: 900, average: 650 },
};

// Severity multipliers
const SEVERITY_MULTIPLIERS: Record<Severity, { min: number; max: number }> = {
  Low: { min: 0.7, max: 1.0 },
  Medium: { min: 1.0, max: 1.5 },
  High: { min: 1.5, max: 2.5 },
  Emergency: { min: 2.0, max: 3.5 },
};

// Location adjustments (relative to base)
const LOCATION_ADJUSTMENTS: Record<string, number> = {
  'Limpopo': 0.85, // Slightly lower cost
  'Louis Trichardt': 0.85,
  'Polokwane': 0.90,
  'Tzaneen': 0.88,
  'Gauteng': 1.15, // Higher cost
  'Johannesburg': 1.20,
  'Pretoria': 1.15,
  'Cape Town': 1.10,
  'Durban': 1.05,
};

// Size multipliers
const SIZE_MULTIPLIERS: Record<string, number> = {
  Small: 1.0,
  Medium: 1.8,
  Large: 3.0,
};

// Complexity multipliers
const COMPLEXITY_MULTIPLIERS: Record<string, number> = {
  Simple: 1.0,
  Moderate: 1.5,
  Complex: 2.5,
};

export class PricingEngine {
  /**
   * Calculate price estimate based on factors
   * Updated with 2026 ZA plumbing rates
   */
  static calculateEstimate(factors: PricingFactors): PriceEstimate {
    const base = BASE_PRICES[factors.category];
    if (!base) {
      throw new Error(`Unknown category: ${factors.category}`);
    }

    // Special handling for Plumbing category with detailed rates
    if (factors.category === 'Plumbing') {
      return this.calculatePlumbingEstimate(factors);
    }

    // Start with base price
    let labor = base.labor;
    let materials = base.materials;
    let totalBase = base.base;

    // Apply severity multiplier
    const severityMult = SEVERITY_MULTIPLIERS[factors.severity];
    const severityFactor = (severityMult.min + severityMult.max) / 2;

    // Apply size multiplier
    const sizeFactor = factors.size ? SIZE_MULTIPLIERS[factors.size] : 1.0;

    // Apply complexity multiplier
    const complexityFactor = factors.complexity 
      ? COMPLEXITY_MULTIPLIERS[factors.complexity] 
      : 1.0;

    // Apply location adjustment (Limpopo rural areas +10-20%)
    const locationFactor = factors.location 
      ? (LOCATION_ADJUSTMENTS[factors.location] || 1.0) * 
        (factors.location.includes('Limpopo') || factors.location.includes('Louis Trichardt') ? 1.15 : 1.0)
      : 1.0;

    // Calculate labor cost (per hour estimate)
    const hours = this.estimateHours(factors);
    labor = labor * hours * severityFactor * complexityFactor * locationFactor;

    // Calculate materials cost
    materials = materials * sizeFactor * severityFactor;
    if (!factors.materialsRequired) {
      materials *= 0.3; // Minimal materials if not required
    }

    // Call-out fee for plumbing (R600-900)
    let callOutFee = 0;
    if (factors.category === 'Plumbing') {
      callOutFee = factors.severity === 'Emergency' ? 900 : 700;
    }

    // Travel cost (based on location)
    let travel = 0;
    if (factors.location && (factors.location.includes('Limpopo') || factors.location.includes('Louis Trichardt'))) {
      travel = 200; // Extra travel cost for rural Limpopo
    } else if (factors.location && factors.location !== 'Gauteng') {
      travel = 150;
    }

    // Emergency fee
    let emergencyFee = 0;
    if (factors.urgency === 'Emergency' || factors.severity === 'Emergency') {
      emergencyFee = 500;
    }

    // Calculate totals
    const subtotal = totalBase + labor + materials + travel + emergencyFee + callOutFee;
    
    // Add VAT (15% in South Africa)
    const vat = subtotal * 0.15;
    const total = subtotal + vat;

    // Calculate min/max range (±20%)
    const range = total * 0.2;
    const min = Math.max(300, total - range); // Minimum R300
    const max = total + range;

    // Determine confidence
    let confidence: 'Low' | 'Medium' | 'High' = 'Medium';
    if (factors.size && factors.complexity && factors.location) {
      confidence = 'High';
    } else if (!factors.size && !factors.complexity) {
      confidence = 'Low';
    }

    // Generate notes
    const notes: string[] = [];
    if (callOutFee > 0) {
      notes.push(`Call-out fee: ${this.formatPrice(callOutFee)}`);
    }
    if (factors.urgency === 'Emergency') {
      notes.push('Emergency service fee applies');
    }
    if (travel > 0) {
      notes.push('Travel costs included');
    }
    notes.push('Prices include 15% VAT');
    notes.push('Final quote may vary based on on-site inspection');
    if (factors.location) {
      notes.push(`Pricing adjusted for ${factors.location} region`);
    }

    return {
      min: Math.round(min),
      max: Math.round(max),
      average: Math.round(total),
      currency: 'ZAR',
      breakdown: {
        labor: Math.round(labor),
        materials: Math.round(materials),
        travel: travel > 0 ? Math.round(travel) : undefined,
        emergencyFee: emergencyFee > 0 ? Math.round(emergencyFee) : undefined,
      },
      confidence,
      notes,
    };
  }

  /**
   * Calculate plumbing-specific estimate with detailed 2026 ZA rates
   */
  private static calculatePlumbingEstimate(factors: PricingFactors): PriceEstimate {
    const description = factors.description?.toLowerCase() || '';
    const isOutdoor = description.includes('outdoor') || description.includes('outside') || description.includes('garden');
    const isGeyser = description.includes('geyser') || description.includes('water heater');
    const isDrain = description.includes('drain') || description.includes('clog') || description.includes('blocked');
    const isPipeReplace = description.includes('replace') || description.includes('install') || description.includes('new pipe');
    
    let basePrice = 0;
    let hours = 1;
    let labor = 0;
    let materials = 0;

    // Determine base price based on issue type
    if (isGeyser) {
      basePrice = (PLUMBING_PRICES.geyserInstall.min + PLUMBING_PRICES.geyserInstall.max) / 2;
      hours = PLUMBING_PRICES.geyserInstall.hours;
      materials = 1500; // Geyser unit cost not included, but installation materials
    } else if (isDrain) {
      basePrice = (PLUMBING_PRICES.drainUnclog.min + PLUMBING_PRICES.drainUnclog.max) / 2;
      hours = PLUMBING_PRICES.drainUnclog.hours;
      materials = 200;
    } else if (isPipeReplace) {
      basePrice = (PLUMBING_PRICES.pipeInstallReplace.min + PLUMBING_PRICES.pipeInstallReplace.max) / 2;
      hours = PLUMBING_PRICES.pipeInstallReplace.hours;
      materials = factors.size === 'Large' ? 1200 : 600;
    } else {
      // Minor leak
      basePrice = (PLUMBING_PRICES.minorLeak.min + PLUMBING_PRICES.minorLeak.max) / 2;
      hours = PLUMBING_PRICES.minorLeak.hours;
      materials = 200;
    }

    // Apply severity adjustments
    const severityMult = SEVERITY_MULTIPLIERS[factors.severity];
    const severityFactor = (severityMult.min + severityMult.max) / 2;
    basePrice *= severityFactor;
    hours *= severityFactor;

    // Location adjustment (Limpopo rural +10-20%)
    const locationFactor = factors.location 
      ? (factors.location.includes('Limpopo') || factors.location.includes('Louis Trichardt') ? 1.15 : 1.0)
      : 1.0;

    // Calculate labor (hourly rate)
    const hourlyRate = PLUMBING_PRICES.hourlyRate.average;
    labor = hourlyRate * hours * locationFactor;

    // Materials with size multiplier
    if (factors.size) {
      materials *= SIZE_MULTIPLIERS[factors.size];
    }

    // Call-out fee (always applies)
    const callOutFee = factors.severity === 'Emergency' 
      ? PLUMBING_PRICES.callOutFee.max 
      : (PLUMBING_PRICES.callOutFee.min + PLUMBING_PRICES.callOutFee.max) / 2;

    // Travel cost for Limpopo
    let travel = 0;
    if (factors.location && (factors.location.includes('Limpopo') || factors.location.includes('Louis Trichardt'))) {
      travel = 200;
    }

    // Emergency fee
    let emergencyFee = 0;
    if (factors.urgency === 'Emergency' || factors.severity === 'Emergency') {
      emergencyFee = 500;
    }

    // Calculate totals
    const subtotal = basePrice + labor + materials + callOutFee + travel + emergencyFee;
    const vat = subtotal * 0.15;
    const total = subtotal + vat;

    // Min/max range
    const range = total * 0.2;
    const min = Math.max(500, Math.round(total - range));
    const max = Math.round(total + range);

    const notes: string[] = [
      `Call-out fee: ${this.formatPrice(callOutFee)}`,
      `Hourly rate: ${this.formatPrice(hourlyRate)}/hr`,
      isOutdoor ? 'Outdoor plumbing work' : 'Indoor plumbing work',
      'Prices include 15% VAT',
      'Materials estimate included',
      factors.location ? `Limpopo location adjustment: +15%` : '',
    ].filter(Boolean);

    return {
      min,
      max,
      average: Math.round(total),
      currency: 'ZAR',
      breakdown: {
        labor: Math.round(labor),
        materials: Math.round(materials),
        travel: travel > 0 ? Math.round(travel) : undefined,
        emergencyFee: emergencyFee > 0 ? Math.round(emergencyFee) : undefined,
      },
      confidence: 'High',
      notes,
    };
  }

  /**
   * Estimate hours required for repair
   */
  private static estimateHours(factors: PricingFactors): number {
    const baseHours: Record<DamageCategory, number> = {
      Plumbing: 2,
      Electrical: 3,
      Roofing: 4,
      HVAC: 3,
      Structural: 6,
      Appliance: 1.5,
      Painting: 4,
      Security: 2.5,
      General: 2,
      Landscaping: 3,
    };

    let hours = baseHours[factors.category] || 2;

    // Adjust based on size
    if (factors.size === 'Large') hours *= 2;
    else if (factors.size === 'Medium') hours *= 1.5;

    // Adjust based on complexity
    if (factors.complexity === 'Complex') hours *= 2;
    else if (factors.complexity === 'Moderate') hours *= 1.5;

    // Adjust based on severity
    if (factors.severity === 'Emergency') hours *= 1.3;
    else if (factors.severity === 'High') hours *= 1.2;

    return Math.ceil(hours);
  }

  /**
   * Format price for display
   */
  static formatPrice(amount: number): string {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Format price range
   */
  static formatRange(min: number, max: number): string {
    return `${this.formatPrice(min)} - ${this.formatPrice(max)}`;
  }
}
