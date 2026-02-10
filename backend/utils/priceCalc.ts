import { GroqReasoningResult } from '../services/groqService';

// Grok reasoning result interface
interface GrokAnalysis {
  interpreted_issue: string;
  severity_level: 'low' | 'medium' | 'high';
  recommended_trade: string;
  insurance_recommended: boolean;
  insurance_reason: string;
  estimated_labor_hours: number;
  base_cost_zar: {
    min: number;
    max: number;
    avg: number;
  };
  notes: string;
}

// Union type for both reasoning services
type ReasoningResult = GroqReasoningResult | GrokAnalysis;

export interface PriceCalculation {
  basePrice: number;
  materialsCost: number;
  laborCost: number;
  totalPrice: number;
  insuranceCoverage: number;
  outOfPocket: number;
  currency: string;
}

export function calculatePlumbingPrice(
  reasoningResult: ReasoningResult,
  hasInsurance: boolean
): PriceCalculation {
  // Base rates in ZAR
  const hourlyRate = 450; // R450 per hour
  const urgencyMultiplier = {
    low: 1.0,
    medium: 1.3,
    high: 1.8
  };
  
  const complexityMultiplier = {
    simple: 1.0,
    moderate: 1.4,
    complex: 2.0
  };

  let laborHours: number;
  let severity: 'low' | 'medium' | 'high';
  let materialsCost: number;
  let baseCostRange: { min: number; max: number; avg: number };

  // Check if it's Grok result (has estimated_labor_hours)
  if ('estimated_labor_hours' in reasoningResult) {
    const grokResult = reasoningResult as GrokAnalysis;
    laborHours = grokResult.estimated_labor_hours;
    severity = grokResult.severity_level;
    baseCostRange = grokResult.base_cost_zar;
    materialsCost = 200; // Default materials cost for Grok
  } else {
    // It's Groq result
    const groqResult = reasoningResult as GroqReasoningResult;
    laborHours = groqResult.estimatedHours;
    severity = groqResult.urgency;
    materialsCost = groqResult.materials.length * 150; // R150 avg per material
    baseCostRange = {
      min: laborHours * hourlyRate + materialsCost,
      max: laborHours * hourlyRate * 1.5 + materialsCost * 1.3,
      avg: laborHours * hourlyRate * 1.2 + materialsCost * 1.15
    };
  }

  // Calculate labor cost
  const baseLaborCost = laborHours * hourlyRate;
  const laborCost = baseLaborCost * urgencyMultiplier[severity];

  // Use Grok's base cost if available, otherwise calculate
  const finalBasePrice = 'estimated_labor_hours' in reasoningResult 
    ? baseCostRange.avg 
    : laborCost + materialsCost;

  const totalPrice = Math.round(finalBasePrice);

  // Insurance calculation (assuming 80% coverage for plumbing issues)
  const insuranceCoverage = hasInsurance ? Math.round(totalPrice * 0.8) : 0;
  const outOfPocket = totalPrice - insuranceCoverage;

  return {
    basePrice: finalBasePrice,
    materialsCost,
    laborCost,
    totalPrice,
    insuranceCoverage,
    outOfPocket,
    currency: 'ZAR'
  };
}
