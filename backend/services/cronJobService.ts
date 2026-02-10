import cron from "node-cron";
import { supabaseAdmin } from "./supabaseAdmin";
import {
  analyzeMaintenanceHistory,
  createPredictiveAlert,
  getUnpushedAlerts,
  markAlertSent,
  detectSeasonalNeeds,
  shouldAlertUser,
} from "./predictiveMaintenanceService";
import { sendAlertNotification } from "./notificationService";

let scheduledJobs: Map<string, cron.ScheduledTask> = new Map();

export interface CronJobConfig {
  name: string;
  schedule: string; // cron expression
  handler: () => Promise<void>;
}

/**
 * Start the predictive maintenance cron job
 * Runs every day at 8 AM to analyze user history and generate alerts
 */
export function startPredictiveMaintenanceJob(): cron.ScheduledTask {
  const job = cron.schedule(
    "0 8 * * *", // Daily at 8 AM
    async () => {
      console.log("[CRON] Starting predictive maintenance analysis...");
      await runPredictiveMaintenanceAnalysis();
    },
    { timezone: "America/New_York" },
  );

  scheduledJobs.set("predictive-maintenance", job);
  console.log("[CRON] Predictive maintenance job scheduled");
  return job;
}

/**
 * Analyze all users' maintenance history and generate predictions
 */
export async function runPredictiveMaintenanceAnalysis(): Promise<{
  usersProcessed: number;
  alertsGenerated: number;
  alertsSent: number;
}> {
  try {
    let usersProcessed = 0;
    let alertsGenerated = 0;
    let alertsSent = 0;

    // Fetch all users
    const { data: users, error: usersError } = await supabaseAdmin
      .from("users")
      .select("id, email");

    // Handle table not found gracefully
    if (usersError) {
      if (usersError.code === "PGRST205") {
        console.warn(
          "[CRON] ℹ️  users table not found. Database migration may be incomplete.",
        );
        return { usersProcessed: 0, alertsGenerated: 0, alertsSent: 0 };
      }
      throw usersError;
    }

    if (!users || users.length === 0) {
      console.log("[CRON] No users found to analyze");
      return { usersProcessed: 0, alertsGenerated: 0, alertsSent: 0 };
    }

    console.log(`[CRON] 🔍 Processing ${users.length} users...`);

    for (const user of users) {
      try {
        usersProcessed++;

        // Analyze user's maintenance history
        const predictiveAlerts = await analyzeMaintenanceHistory(user.id);

        // Also get seasonal alerts
        const seasonalAlerts = detectSeasonalNeeds();

        // Combine all alerts
        const allAlerts = [...predictiveAlerts, ...seasonalAlerts];

        // Create alerts in database
        for (const alert of allAlerts) {
          // Check if we should send another alert for this category
          const shouldAlert = await shouldAlertUser(user.id, alert.category);

          if (shouldAlert) {
            const alertId = await createPredictiveAlert(user.id, alert);

            if (alertId) {
              alertsGenerated++;

              // Send notification immediately
              const summaryText = `${alert.category}: ${alert.riskDescription}`;
              await sendAlertNotification(alertId, user.id, summaryText, {
                alertType: alert.alertType,
                category: alert.category,
                riskDescription: alert.riskDescription,
                riskLevel: alert.riskLevel,
                predictedTimeframe: alert.predictedTimeframe,
                recommendedActions: alert.recommendedActions,
              });

              alertsSent++;
            }
          }
        }
      } catch (error) {
        console.error(`Error processing user ${user.id}:`, error);
      }
    }

    console.log(
      `[CRON] ✅ Completed: ${usersProcessed} users, ${alertsGenerated} alerts generated, ${alertsSent} notifications sent`,
    );
    return { usersProcessed, alertsGenerated, alertsSent };
  } catch (error) {
    console.error(
      "[CRON] ❌ Error running predictive maintenance analysis:",
      error,
    );
    return { usersProcessed: 0, alertsGenerated: 0, alertsSent: 0 };
  }
}

/**
 * Start the notification delivery job
 * Runs every hour to deliver pending alerts
 */
export function startNotificationDeliveryJob(): cron.ScheduledTask {
  const job = cron.schedule(
    "0 * * * *", // Every hour
    async () => {
      console.log("[CRON] Running notification delivery...");
      await deliverPendingNotifications();
    },
  );

  scheduledJobs.set("notification-delivery", job);
  console.log("[CRON] Notification delivery job scheduled");
  return job;
}

/**
 * Send pending notifications to users
 */
export async function deliverPendingNotifications(): Promise<{
  alertsProcessed: number;
  sentSuccessfully: number;
}> {
  try {
    let alertsProcessed = 0;
    let sentSuccessfully = 0;

    // Fetch unpushed alerts from all users
    const { data: alerts, error } = await supabaseAdmin
      .from("unpushed_alerts")
      .select("*")
      .limit(100); // Process up to 100 at a time

    // Handle table not found gracefully (PGRST205 error)
    if (error) {
      if (error.code === "PGRST205") {
        console.warn(
          "[CRON] ℹ️  unpushed_alerts table not found. Migration may not be applied yet.",
        );
        console.warn(
          "[CRON] Please run migrations in Supabase SQL Editor to enable notifications.",
        );
        return { alertsProcessed: 0, sentSuccessfully: 0 };
      }
      throw error;
    }

    if (!alerts || alerts.length === 0) {
      return { alertsProcessed: 0, sentSuccessfully: 0 };
    }

    console.log(`[CRON] 📨 Delivering ${alerts.length} pending notifications...`);

    for (const alert of alerts) {
      try {
        alertsProcessed++;

        const result = await sendAlertNotification(
          alert.id,
          alert.user_id,
          alert.risk_description,
          {
            alertType: alert.alert_type,
            category: alert.category,
            riskDescription: alert.risk_description,
            riskLevel: alert.risk_level,
            predictedTimeframe: alert.predicted_timeframe,
            recommendedActions: alert.recommended_actions,
          },
        );

        if (result.voiceSent || result.emailSent) {
          // Mark as sent
          await markAlertSent(alert.id);
          sentSuccessfully++;
        }
      } catch (notifyError) {
        console.error(`Error delivering alert ${alert.id}:`, notifyError);
      }
    }

    console.log(
      `[CRON] ✅ Notification delivery complete: ${sentSuccessfully}/${alertsProcessed} successful`,
    );
    return { alertsProcessed, sentSuccessfully };
  } catch (error) {
    console.error("[CRON] ❌ Error delivering pending notifications:", error);
    return { alertsProcessed: 0, sentSuccessfully: 0 };
  }
}

/**
 * Start the alert expiration job
 * Runs daily to delete expired alerts
 */
export function startAlertExpirationJob(): cron.ScheduledTask {
  const job = cron.schedule(
    "0 2 * * *", // Daily at 2 AM
    async () => {
      console.log("[CRON] Checking for expired alerts...");
      await expireOldAlerts();
    },
  );

  scheduledJobs.set("alert-expiration", job);
  console.log("[CRON] Alert expiration job scheduled");
  return job;
}

/**
 * Archive or delete expired alerts
 */
export async function expireOldAlerts(): Promise<number> {
  try {
    const { data: expiredAlerts, error: selectError } = await supabaseAdmin
      .from("predictive_alerts")
      .select("id")
      .lt("expires_at", new Date().toISOString())
      .eq("is_dismissed", false);

    // Handle table not found gracefully
    if (selectError) {
      if (selectError.code === "PGRST205") {
        console.warn(
          "[CRON] ℹ️  predictive_alerts table not found. Database migration may be incomplete.",
        );
        return 0;
      }
      throw selectError;
    }

    if (!expiredAlerts || expiredAlerts.length === 0) {
      return 0;
    }

    // Mark as dismissed instead of deleting (for audit trail)
    const { error: updateError } = await supabaseAdmin
      .from("predictive_alerts")
      .update({
        is_dismissed: true,
        dismissed_at: new Date().toISOString(),
      })
      .in(
        "id",
        expiredAlerts.map((a) => a.id),
      );

    if (updateError) throw updateError;

    console.log(`[CRON] ✅ Expired ${expiredAlerts.length} old alerts`);
    return expiredAlerts.length;
  } catch (error) {
    console.error("[CRON] ❌ Error expiring alerts:", error);
    return 0;
  }
}

/**
 * Start all cron jobs
 */
export function startAllCronJobs(): {
  maintenanceJob: cron.ScheduledTask;
  notificationJob: cron.ScheduledTask;
  expirationJob: cron.ScheduledTask;
} {
  console.log("[CRON] Initializing all scheduled jobs...");

  const maintenanceJob = startPredictiveMaintenanceJob();
  const notificationJob = startNotificationDeliveryJob();
  const expirationJob = startAlertExpirationJob();

  console.log("[CRON] All jobs initialized successfully");

  return { maintenanceJob, notificationJob, expirationJob };
}

/**
 * Stop all cron jobs
 */
export function stopAllCronJobs(): void {
  console.log("[CRON] Stopping all scheduled jobs...");
  scheduledJobs.forEach((job) => {
    job.stop();
  });
  scheduledJobs.clear();
  console.log("[CRON] All jobs stopped");
}

/**
 * Stop a specific cron job
 */
export function stopCronJob(jobName: string): boolean {
  const job = scheduledJobs.get(jobName);
  if (job) {
    job.stop();
    scheduledJobs.delete(jobName);
    console.log(`[CRON] Job '${jobName}' stopped`);
    return true;
  }
  return false;
}

/**
 * Get status of all cron jobs
 */
export function getCronJobStatus(): Record<string, boolean> {
  const status: Record<string, boolean> = {};
  scheduledJobs.forEach((job, name) => {
    // Check if job is in the map (active means in map, not stopped)
    status[name] = true;
  });
  return status;
}

/**
 * Run predictive analysis on demand (for testing/manual triggers)
 */
export async function triggerManualAnalysis(userId?: string): Promise<{
  success: boolean;
  message: string;
  stats?: any;
}> {
  try {
    console.log("[MANUAL] Triggering predictive maintenance analysis...");

    if (userId) {
      // Single user analysis
      const alerts = await analyzeMaintenanceHistory(userId);
      return {
        success: true,
        message: `Generated ${alerts.length} predictions for user`,
        stats: { alertsGenerated: alerts.length },
      };
    } else {
      // All users analysis
      const stats = await runPredictiveMaintenanceAnalysis();
      return {
        success: true,
        message: "Predictive maintenance analysis completed",
        stats,
      };
    }
  } catch (error) {
    console.error("[MANUAL] Error:", error);
    return {
      success: false,
      message: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}
