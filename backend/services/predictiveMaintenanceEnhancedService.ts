import OpenAI from "openai";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Predictive Maintenance Service
 * Analyzes user's service history to predict future maintenance needs
 */

export interface MaintenancePrediction {
  prediction_category: string;
  confidence_score: number;
  predicted_timeline: string;
  recommended_action: string;
  estimated_cost: number;
  urgency_level: "low" | "medium" | "high" | "critical";
}

/**
 * Analyze user's service history and generate predictions
 */
export async function generateMaintenancePredictions(
  userId: string,
): Promise<MaintenancePrediction[]> {
  try {
    console.log(
      "[predictive-maintenance] 🔮 Generating predictions for user:",
      userId,
    );

    // Get user's service history
    const { data: serviceHistory, error: historyError } = await supabaseAdmin
      .from("service_history")
      .select("*")
      .eq("customer_id", userId)
      .order("service_date", { ascending: false })
      .limit(20);

    if (historyError) throw historyError;

    if (!serviceHistory || serviceHistory.length === 0) {
      console.log("[predictive-maintenance] ℹ️  No service history found");
      return [];
    }

    // Get user's damage reports
    const { data: reports, error: reportsError } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (reportsError) throw reportsError;

    // Use AI to analyze patterns and predict future needs
    const predictions = await analyzePatterns(userId, serviceHistory, reports);

    // Store predictions
    for (const prediction of predictions) {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90); // Predictions valid for 90 days

      await supabaseAdmin.from("maintenance_predictions").insert({
        customer_id: userId,
        prediction_category: prediction.prediction_category,
        confidence_score: prediction.confidence_score,
        predicted_timeline: prediction.predicted_timeline,
        recommended_action: prediction.recommended_action,
        estimated_cost: prediction.estimated_cost,
        urgency_level: prediction.urgency_level,
        basis_analysis: "AI analysis of service history and damage patterns",
        expires_at: expiresAt.toISOString(),
      });
    }

    console.log(
      `[predictive-maintenance] ✅ Generated ${predictions.length} predictions`,
    );
    return predictions;
  } catch (error) {
    console.error(
      "[predictive-maintenance] ❌ Error generating predictions:",
      error,
    );
    return [];
  }
}

/**
 * Analyze service history patterns using AI
 */
async function analyzePatterns(
  userId: string,
  serviceHistory: any[],
  reports: any[],
): Promise<MaintenancePrediction[]> {
  try {
    // Prepare service history summary
    const serviceTypes = serviceHistory
      .map((s) => s.service_type)
      .reduce(
        (acc: any, type: string) => {
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

    const averageInterval = calculateAverageInterval(serviceHistory);
    const recentIssues = reports.slice(0, 5);

    // Use GPT to analyze trends and make predictions
    const gptResponse = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "user",
          content: `You are a home maintenance expert. Based on this user's service history, predict upcoming maintenance needs:

Service History Summary:
${JSON.stringify(serviceTypes, null, 2)}

Average days between services: ${averageInterval}

Recent Issues:
${recentIssues.map((r) => r.description).join("\n")}

Provide 3-5 predictions in JSON format:
[
  {
    "prediction_category": "system/appliance being predicted (e.g., HVAC, Plumbing)",
    "confidence_score": 0.0-1.0,
    "predicted_timeline": "e.g., 'Next 30 days', 'In 2-3 months'",
    "recommended_action": "Action to take",
    "estimated_cost": 500-5000,
    "urgency_level": "low|medium|high|critical"
  }
]

Focus on patterns from the service history to make realistic predictions.`,
        },
      ],
      max_tokens: 500,
    });

    const predictionsJson = JSON.parse(
      gptResponse.choices[0].message.content || "[]",
    );
    return predictionsJson as MaintenancePrediction[];
  } catch (error) {
    console.error("[predictive-maintenance] Error analyzing patterns:", error);
    return [];
  }
}

/**
 * Calculate average interval between services
 */
function calculateAverageInterval(serviceHistory: any[]): number {
  if (serviceHistory.length < 2) return 0;

  let totalDays = 0;
  for (let i = 0; i < serviceHistory.length - 1; i++) {
    const currentDate = new Date(serviceHistory[i].service_date);
    const nextDate = new Date(serviceHistory[i + 1].service_date);
    const daysDiff = Math.floor(
      (currentDate.getTime() - nextDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    totalDays += daysDiff;
  }

  return Math.round(totalDays / (serviceHistory.length - 1));
}

/**
 * Get active predictions for a user
 */
export async function getUserPredictions(userId: string): Promise<any[]> {
  try {
    const now = new Date();

    const { data, error } = await supabaseAdmin
      .from("maintenance_predictions")
      .select("*")
      .eq("customer_id", userId)
      .gt("expires_at", now.toISOString())
      .order("urgency_level", {
        ascending: false,
      });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error(
      "[predictive-maintenance] Error fetching predictions:",
      error,
    );
    return [];
  }
}

/**
 * Send predictive maintenance alert notification
 */
export async function sendMaintenanceAlert(
  userId: string,
  prediction: MaintenancePrediction,
): Promise<boolean> {
  try {
    // Create alert in unpushed_alerts table
    const { error } = await supabaseAdmin.from("unpushed_alerts").insert({
      user_id: userId,
      alert_type: "predictive_maintenance",
      message: `🔧 Predictive Alert: ${prediction.recommended_action}. Estimated cost: $${(prediction.estimated_cost / 100).toFixed(2)}`,
      priority: prediction.urgency_level,
      status: "pending",
    });

    if (error) throw error;

    console.log(
      `[predictive-maintenance] ✅ Alert sent for ${prediction.prediction_category}`,
    );
    return true;
  } catch (error) {
    console.error("[predictive-maintenance] Error sending alert:", error);
    return false;
  }
}
