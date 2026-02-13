/**
 * Supported Trade Types and License Database
 * This database contains common trade types and their characteristics
 */

export const SUPPORTED_TRADE_LICENSES = [
  {
    id: "electrician",
    name: "Electrician License",
    aliases: ["Electrical Contractor", "Journeyman Electrician", "Master Electrician"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "High",
  },
  {
    id: "plumber",
    name: "Plumber License",
    aliases: ["Plumbing Contractor", "Journeyman Plumber", "Master Plumber"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "High",
  },
  {
    id: "hvac",
    name: "HVAC Certificate",
    aliases: ["Air Conditioning", "Heating & Cooling", "HVAC Technician"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits or HVAC-specific",
    renewal: "2-3 years",
    difficulty: "Medium",
  },
  {
    id: "carpenter",
    name: "Carpenter License",
    aliases: ["Carpentry", "General Carpentry", "Finish Carpenter"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "Medium",
  },
  {
    id: "roofer",
    name: "Roofer License",
    aliases: ["Roofing Contractor", "Roof Specialist", "Roofing"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "Medium",
  },
  {
    id: "general",
    name: "General Contractor License",
    aliases: ["GC", "General Contracting", "Construction Company"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "2-4 years",
    difficulty: "High",
  },
  {
    id: "mason",
    name: "Mason License",
    aliases: ["Masonry", "Brick Mason", "Stone Mason"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "Medium",
  },
  {
    id: "painter",
    name: "Painter License",
    aliases: ["Painting Contractor", "House Painter", "Commercial Painter"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-2 years",
    difficulty: "Low",
  },
  {
    id: "concrete",
    name: "Concrete Contractor",
    aliases: ["Concrete Specialist", "Concrete Work"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "State abbreviation + 5-8 digits",
    renewal: "1-3 years",
    difficulty: "Medium",
  },
  {
    id: "foundation",
    name: "Foundation Specialist",
    aliases: ["Foundation Repair", "Structural Repair"],
    states: ["CA", "TX", "FL", "NY", "PA", "OH", "IL", "MI", "NC", "GA"],
    licenseFormat: "Custom format per state",
    renewal: "2-3 years",
    difficulty: "High",
  },
];

/**
 * Verification confidence levels
 */
export const VERIFICATION_CONFIDENCE_LEVELS = {
  EXCELLENT: { min: 90, max: 100, label: "Excellent", color: "green" },
  GOOD: { min: 75, max: 89, label: "Good", color: "blue" },
  ACCEPTABLE: { min: 60, max: 74, label: "Acceptable", color: "yellow" },
  NEEDS_REVIEW: { min: 40, max: 59, label: "Needs Review", color: "orange" },
  SUSPICIOUS: { min: 0, max: 39, label: "Suspicious", color: "red" },
};

/**
 * Get recommended trade types based on keywords
 */
export function suggestedTradeTypesFromText(text: string): string[] {
  const textLower = text.toLowerCase();
  const suggestions: string[] = [];

  for (const trade of SUPPORTED_TRADE_LICENSES) {
    for (const alias of trade.aliases) {
      if (textLower.includes(alias.toLowerCase())) {
        suggestions.push(trade.id);
        break;
      }
    }
  }

  return [...new Set(suggestions)]; // Remove duplicates
}

/**
 * Get trade type by name
 */
export function getTradeTypeById(id: string) {
  return SUPPORTED_TRADE_LICENSES.find(
    (t) => t.id === id || t.aliases.some((a) => a.toLowerCase() === id.toLowerCase())
  );
}

/**
 * Calculate verification time estimate
 */
export function estimateVerificationTime(
  confidenceScore: number,
  tradeType: string
): number {
  const trade = getTradeTypeById(tradeType);
  const baseDifficulty = trade?.difficulty === "High" ? 10 : trade?.difficulty === "Medium" ? 5 : 1;

  if (confidenceScore >= 90) return Math.max(1, baseDifficulty - 9); // < 1 minute
  if (confidenceScore >= 75) return baseDifficulty; // Quick review
  if (confidenceScore >= 60) return baseDifficulty * 2; // Standard review
  return baseDifficulty * 5; // Extended manual review
}

/**
 * Get verification recommendation based on score
 */
export function getVerificationRecommendation(
  confidenceScore: number
): string {
  if (confidenceScore >= 90) {
    return "✓ APPROVED - Ready for immediate verification within 1 minute";
  } else if (confidenceScore >= 75) {
    return "✓ GOOD - Verification within 3-5 minutes";
  } else if (confidenceScore >= 60) {
    return "⚠ ACCEPTABLE - Verification within 10-15 minutes with manual review";
  } else if (confidenceScore >= 40) {
    return "⚠ NEEDS REVIEW - May require additional documentation, 15-30 minutes";
  } else {
    return "✗ SUSPICIOUS - Requires manual verification and documentation, may reject";
  }
}
