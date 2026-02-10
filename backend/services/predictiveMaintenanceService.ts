import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface MaintenanceHistory {
  id: string;
  category: string;
  repair_date: string;
  repair_cost: number;
  contractor_notes?: string;
  resolution_notes?: string;
}

export interface PredictiveAlert {
  alertType: "preventive" | "seasonal" | "history_based" | "pattern_detected";
  category: string;
  riskDescription: string;
  riskLevel: "low" | "medium" | "high" | "critical";
  predictedTimeframe: string;
  recommendedActions: string[];
  confidenceScore: number;
  expiresAt?: Date;
}

/**
 * Analyze user's maintenance history and/or past damage reports and generate predictive alerts
 */
export async function analyzeMaintenanceHistory(
  userId: string,
): Promise<PredictiveAlert[]> {
  try {
    // Fetch user's maintenance history
    const { data: history, error: historyError } = await supabaseAdmin
      .from("maintenance_history")
      .select("*")
      .eq("user_id", userId)
      .order("repair_date", { ascending: false })
      .limit(20);

    if (historyError) throw historyError;

    // If no maintenance_history, try past damage reports (Supabase) for AI analysis
    let sourceData: Record<string, any> = {};
    if (!history || history.length === 0) {
      const { data: reports } = await supabaseAdmin
        .from("reports")
        .select("id, description, category, created_at, price_calc")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(20);

      if (reports && reports.length > 0) {
        sourceData = groupReportsByCategory(reports);
      }
    } else {
      sourceData = groupByCategory(history);
    }

    if (Object.keys(sourceData).length === 0) {
      return generatePreventiveAlerts();
    }

    const alerts: PredictiveAlert[] = [];

    const systemPrompt = `You are a home maintenance AI advisor. Analyze the user's repair/damage history and predict upcoming maintenance needs.

Consider:
1. Frequency of repairs by category (e.g., roof repairs every 2-3 years)
2. Seasonal patterns (e.g., HVAC issues in summer/winter)
3. Escalation patterns (small issues becoming big ones)
4. Common failure sequences (roof → water damage → structural)
5. Age and condition indicators
6. If input is damage reports: categories and dates indicate recurring issues (e.g. plumbing, electrical).

For each prediction, provide:
- Alert type (preventive, seasonal, history_based, pattern_detected)
- Risk level (low, medium, high, critical)
- Predicted timeframe (e.g., "within 3 months")
- Specific recommended actions
- Confidence score (0-1)

Output as JSON array.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: `Analyze this maintenance/damage history and predict upcoming needs:\n\n${JSON.stringify(sourceData, null, 2)}`,
        },
      ],
      temperature: 0.6,
      max_tokens: 1500,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("No response from OpenAI");

    // Extract JSON from response
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error("Could not extract JSON from response");

    const predictions = JSON.parse(jsonMatch[0]) as Array<{
      alertType: string;
      category: string;
      riskDescription: string;
      riskLevel: string;
      predictedTimeframe: string;
      recommendedActions: string[];
      confidenceScore: number;
    }>;

    // Convert to PredictiveAlert format
    predictions.forEach((pred) => {
      // Set expiration based on timeframe
      let expiresAt: Date | undefined;
      if (pred.predictedTimeframe.includes("week")) {
        expiresAt = addDays(new Date(), 7);
      } else if (pred.predictedTimeframe.includes("month")) {
        expiresAt = addDays(new Date(), 30);
      } else if (pred.predictedTimeframe.includes("3")) {
        expiresAt = addDays(new Date(), 90);
      } else if (pred.predictedTimeframe.includes("6")) {
        expiresAt = addDays(new Date(), 180);
      } else {
        expiresAt = addDays(new Date(), 365);
      }

      alerts.push({
        alertType: pred.alertType as any,
        category: pred.category,
        riskDescription: pred.riskDescription,
        riskLevel: pred.riskLevel as any,
        predictedTimeframe: pred.predictedTimeframe,
        recommendedActions: pred.recommendedActions,
        confidenceScore: pred.confidenceScore,
        expiresAt,
      });
    });

    return alerts;
  } catch (error) {
    console.error("Error analyzing maintenance history:", error);
    return [];
  }
}

/**
 * Generate generic preventive maintenance alerts for new users
 */
export function generatePreventiveAlerts(): PredictiveAlert[] {
  return [
    {
      alertType: "preventive",
      category: "HVAC",
      riskDescription:
        "Schedule your annual HVAC maintenance to prevent mid-season breakdowns",
      riskLevel: "low",
      predictedTimeframe: "within 2 months",
      recommendedActions: [
        "Schedule HVAC inspection",
        "Replace air filters",
        "Check refrigerant levels",
      ],
      confidenceScore: 0.9,
      expiresAt: addDays(new Date(), 60),
    },
    {
      alertType: "preventive",
      category: "Plumbing",
      riskDescription: "Preventive drain cleaning can avoid costly clogs",
      riskLevel: "low",
      predictedTimeframe: "within 3 months",
      recommendedActions: [
        "Professional drain inspection",
        "Preventive cleaning",
      ],
      confidenceScore: 0.8,
      expiresAt: addDays(new Date(), 90),
    },
    {
      alertType: "seasonal",
      category: "Roofing",
      riskDescription:
        "Spring inspection recommended after winter weather to check for damage",
      riskLevel: "medium",
      predictedTimeframe: "within 1 month",
      recommendedActions: [
        "Roof inspection",
        "Check for loose shingles",
        "Clear debris",
      ],
      confidenceScore: 0.85,
      expiresAt: addDays(new Date(), 30),
    },
  ];
}

/**
 * Create predictive alert in database
 */
export async function createPredictiveAlert(
  userId: string,
  alert: PredictiveAlert,
): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("predictive_alerts")
      .insert({
        user_id: userId,
        alert_type: alert.alertType,
        category: alert.category,
        risk_description: alert.riskDescription,
        risk_level: alert.riskLevel,
        predicted_timeframe: alert.predictedTimeframe,
        recommended_actions: alert.recommendedActions,
        confidence_score: alert.confidenceScore,
        expires_at: alert.expiresAt?.toISOString(),
        notification_method: "all",
      })
      .select("id")
      .single();

    if (error) throw error;
    return data?.id || null;
  } catch (error) {
    console.error("Error creating predictive alert:", error);
    return null;
  }
}

/**
 * Get unpushed alerts for user
 */
export async function getUnpushedAlerts(userId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from("predictive_alerts")
      .select("*")
      .eq("user_id", userId)
      .eq("is_dismissed", false)
      .is("sent_at", null)
      .order("risk_level", { ascending: false })
      .order("created_at", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("Error fetching unpushed alerts:", error);
    return [];
  }
}

/**
 * Mark alert as sent
 */
export async function markAlertSent(alertId: string): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin
      .from("predictive_alerts")
      .update({ sent_at: new Date().toISOString() })
      .eq("id", alertId);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error marking alert as sent:", error);
    return false;
  }
}

/**
 * Check if user should get reminders (avoid alert fatigue)
 */
export async function shouldAlertUser(
  userId: string,
  category: string,
): Promise<boolean> {
  try {
    // Check if user already has an active alert for this category
    const { data, error } = await supabaseAdmin
      .from("predictive_alerts")
      .select("id")
      .eq("user_id", userId)
      .eq("category", category)
      .eq("is_dismissed", false)
      .gte("created_at", addDays(new Date(), -30).toISOString())
      .limit(1);

    if (error) throw error;
    // Allow new alert only if no recent alerts exist
    return !data || data.length === 0;
  } catch (error) {
    console.error("Error checking alert frequency:", error);
    return true; // Default to allowing alert
  }
}

/**
 * Detect seasonal maintenance needs
 */
export function detectSeasonalNeeds(): PredictiveAlert[] {
  const season = getCurrentSeason();
  const alerts: PredictiveAlert[] = [];

  if (season === "spring") {
    alerts.push({
      alertType: "seasonal",
      category: "Roofing",
      riskDescription:
        "Spring is ideal time to inspect roof after winter weather",
      riskLevel: "medium",
      predictedTimeframe: "this month",
      recommendedActions: [
        "Schedule roof inspection",
        "Check for winter damage",
      ],
      confidenceScore: 0.9,
      expiresAt: addDays(new Date(), 30),
    });

    alerts.push({
      alertType: "seasonal",
      category: "HVAC",
      riskDescription: "Prepare AC for summer cooling season",
      riskLevel: "low",
      predictedTimeframe: "within 2 weeks",
      recommendedActions: ["AC tune-up", "Filter replacement"],
      confidenceScore: 0.85,
      expiresAt: addDays(new Date(), 14),
    });
  } else if (season === "summer") {
    alerts.push({
      alertType: "seasonal",
      category: "HVAC",
      riskDescription: "Monitor AC performance during peak cooling season",
      riskLevel: "medium",
      predictedTimeframe: "ongoing",
      recommendedActions: ["Regular filter checks", "Maintain temperature"],
      confidenceScore: 0.8,
      expiresAt: addDays(new Date(), 30),
    });
  } else if (season === "fall") {
    alerts.push({
      alertType: "seasonal",
      category: "Plumbing",
      riskDescription: "Prepare for winter - inspect pipes and heating.",
      riskLevel: "medium",
      predictedTimeframe: "within 3 weeks",
      recommendedActions: [
        "Winterize pipes",
        "Check heating system",
        "Inspect water heater",
      ],
      confidenceScore: 0.85,
      expiresAt: addDays(new Date(), 21),
    });
  } else if (season === "winter") {
    alerts.push({
      alertType: "seasonal",
      category: "Structural",
      riskDescription:
        "Winter weather can cause ice dams and water infiltration",
      riskLevel: "high",
      predictedTimeframe: "within 1 week",
      recommendedActions: [
        "Monitor for ice dams",
        "Check water damage",
        "Inspect gutters",
      ],
      confidenceScore: 0.8,
      expiresAt: addDays(new Date(), 7),
    });
  }

  return alerts;
}

function groupReportsByCategory(reports: any[]): Record<string, any> {
  const grouped: Record<string, any[]> = {};
  reports.forEach((r) => {
    const cat = r.category || "general";
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(r);
  });
  const analysis: Record<string, any> = {};
  Object.entries(grouped).forEach(([category, items]) => {
    const dates = items.map((i) => new Date(i.created_at).getTime());
    const intervals: number[] = [];
    for (let i = 1; i < dates.length; i++) {
      intervals.push((dates[i - 1] - dates[i]) / (1000 * 60 * 60 * 24));
    }
    analysis[category] = {
      reportCount: items.length,
      averageIntervalDays: intervals.length ? Math.round(intervals.reduce((a, b) => a + b, 0) / intervals.length) : null,
      lastReportDate: items[0]?.created_at,
      descriptions: items.slice(0, 3).map((i) => i.description),
    };
  });
  return analysis;
}

// Helper functions
function groupByCategory(history: MaintenanceHistory[]): Record<string, any> {
  const grouped: Record<string, MaintenanceHistory[]> = {};

  history.forEach((item) => {
    if (!grouped[item.category]) {
      grouped[item.category] = [];
    }
    grouped[item.category].push(item);
  });

  // Calculate frequency for each category
  const analysis: Record<string, any> = {};
  Object.entries(grouped).forEach(([category, items]) => {
    const dates = items.map((i) => new Date(i.repair_date).getTime());
    const intervals = [];
    for (let i = 1; i < dates.length; i++) {
      intervals.push((dates[i - 1] - dates[i]) / (1000 * 60 * 60 * 24));
    }

    const avgInterval =
      intervals.length > 0
        ? intervals.reduce((a, b) => a + b) / intervals.length
        : null;
    const totalCost = items.reduce((sum, i) => sum + (i.repair_cost || 0), 0);

    analysis[category] = {
      repairCount: items.length,
      averageIntervalDays: avgInterval ? Math.round(avgInterval) : null,
      totalCost,
      lastRepairDate: items[0]?.repair_date,
      repairNotes: items
        .slice(0, 3)
        .map((i) => i.contractor_notes || i.resolution_notes),
    };
  });

  return analysis;
}

function getCurrentSeason(): "spring" | "summer" | "fall" | "winter" {
  const month = new Date().getMonth();
  if (month >= 2 && month <= 4) return "spring";
  if (month >= 5 && month <= 7) return "summer";
  if (month >= 8 && month <= 10) return "fall";
  return "winter";
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
