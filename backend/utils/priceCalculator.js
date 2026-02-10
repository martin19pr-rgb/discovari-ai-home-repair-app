function round2(n) {
  return Math.round(n * 100) / 100;
}

// ai = { labor_hours, materials_zar: {min, max}, severity, insurance }
function calc(ai, options = {}) {
  const ratePerHour = options.ratePerHour ?? 450; // Limpopo 2026 avg
  const vat = options.vat ?? 0.15;
  const insurance = !!ai.insurance;

  const labor = (ai.labor_hours || 0) * ratePerHour;
  const matsMin = Number(ai.materials_zar?.min ?? 0);
  const matsMax = Number(ai.materials_zar?.max ?? matsMin);
  const matsAvg = (matsMin + matsMax) / 2;

  let total = (labor + matsAvg) * (1 + vat);
  if (insurance) total *= 0.8; // 20% off with cover

  const min = total * 0.9;
  const max = total * 1.1;

  return {
    currency: 'ZAR',
    min: round2(min),
    max: round2(max),
    avg: round2(total),
    breakdown: {
      labor: round2(labor),
      materials_avg: round2(matsAvg),
      vat: vat,
      insurance_discount_applied: insurance,
      rate_per_hour: ratePerHour,
    }
  };
}

module.exports = { calc };
