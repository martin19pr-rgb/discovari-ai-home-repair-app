import OpenAI from "openai";
import nodemailer from "nodemailer";
import { supabaseAdmin } from "./supabaseAdmin";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Email configuration
const emailTransporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

export interface NotificationPreferences {
  enableVoice: boolean;
  enableEmail: boolean;
  enableInApp: boolean;
  quietHours?: {
    start: string; // "22:00"
    end: string; // "08:00"
  };
}

/**
 * Send alert via voice (text-to-speech)
 */
export async function sendVoiceNotification(
  alertId: string,
  alertText: string,
  userId: string,
): Promise<boolean> {
  try {
    // Generate voice using OpenAI TTS
    const response = await openai.audio.speech.create({
      model: "tts-1",
      voice: "alloy",
      input: `Important home maintenance alert: ${alertText}`,
      speed: 1.0,
    });

    // Convert to buffer
    const buffer = Buffer.from(await response.arrayBuffer());

    // Store audio file reference
    const fileName = `alerts/${userId}/${alertId}/audio.mp3`;

    const { error } = await supabaseAdmin.storage
      .from("notifications")
      .upload(fileName, buffer, {
        contentType: "audio/mpeg",
        upsert: true,
      });

    if (error) {
      console.error("Error uploading voice notification:", error);
      return false;
    }

    // Get public URL
    const { data: urlData } = supabaseAdmin.storage
      .from("notifications")
      .getPublicUrl(fileName);

    // Log notification sent
    await logNotification(alertId, "voice", urlData.publicUrl);

    return true;
  } catch (error) {
    console.error("Error generating voice notification:", error);
    return false;
  }
}

/**
 * Send alert via email
 */
export async function sendEmailNotification(
  alertId: string,
  userEmail: string,
  alertData: {
    alertType: string;
    category: string;
    riskDescription: string;
    riskLevel: string;
    predictedTimeframe: string;
    recommendedActions: string[];
  },
): Promise<boolean> {
  try {
    const riskColor = getRiskLevelColor(alertData.riskLevel);
    const alertIcon = getAlertIcon(alertData.riskLevel);

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin: 0;">${alertIcon} Home Maintenance Alert</h2>
        </div>
        
        <div style="padding: 20px; background: #f9fafb; border: 1px solid #e5e7eb;">
          <div style="background: ${riskColor}20; border-left: 4px solid ${riskColor}; padding: 12px; margin-bottom: 16px; border-radius: 4px;">
            <h3 style="margin: 0 0 8px 0; color: ${riskColor};">${alertData.category}</h3>
            <p style="margin: 0; color: #333;">${alertData.riskDescription}</p>
          </div>

          <div style="margin: 16px 0;">
            <p><strong>Risk Level:</strong> <span style="background: ${riskColor}20; color: ${riskColor}; padding: 4px 8px; border-radius: 4px;">${alertData.riskLevel.toUpperCase()}</span></p>
            <p><strong>Predicted Timeframe:</strong> ${alertData.predictedTimeframe}</p>
          </div>

          <div style="background: white; padding: 12px; border-radius: 4px; margin: 16px 0;">
            <h4 style="margin: 0 0 8px 0;">Recommended Actions:</h4>
            <ul style="margin: 0; padding-left: 20px;">
              ${alertData.recommendedActions.map((action) => `<li>${action}</li>`).join("")}
            </ul>
          </div>

          <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #e5e7eb; text-align: center;">
            <a href="${process.env.APP_URL}/alerts/${alertId}" style="background: #667eea; color: white; padding: 10px 20px; border-radius: 4px; text-decoration: none; display: inline-block;">
              View Full Details
            </a>
          </div>
        </div>

        <div style="padding: 16px; background: #f3f4f6; font-size: 12px; color: #666; border-radius: 0 0 8px 8px;">
          <p style="margin: 0;">You're receiving this alert because we detected a potential maintenance need based on your home's repair history.</p>
          <p style="margin: 8px 0 0 0;"><a href="${process.env.APP_URL}/settings/notifications" style="color: #667eea; text-decoration: none;">Manage notification preferences</a></p>
        </div>
      </div>
    `;

    const info = await emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: `⚠️ Home Maintenance Alert: ${alertData.category}`,
      html: htmlContent,
    });

    // Log notification sent
    await logNotification(alertId, "email", info.messageId);

    return true;
  } catch (error) {
    console.error("Error sending email notification:", error);
    return false;
  }
}

/**
 * Get user email from Supabase
 */
export async function getUserEmail(userId: string): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("email")
      .eq("id", userId)
      .single();

    if (error) throw error;
    return data?.email || null;
  } catch (error) {
    console.error("Error fetching user email:", error);
    return null;
  }
}

/**
 * Get user notification preferences
 */
export async function getUserNotificationPreferences(
  userId: string,
): Promise<NotificationPreferences> {
  try {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("notification_preferences")
      .eq("id", userId)
      .single();

    if (error) throw error;
    return (
      data?.notification_preferences || {
        enableVoice: true,
        enableEmail: true,
        enableInApp: true,
      }
    );
  } catch (error) {
    console.error("Error fetching notification preferences:", error);
    return {
      enableVoice: true,
      enableEmail: true,
      enableInApp: true,
    };
  }
}

/**
 * Check if current time is within quiet hours
 */
export function isQuietHours(quietHours?: {
  start: string;
  end: string;
}): boolean {
  if (!quietHours) return false;

  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const startTime = quietHours.start;
  const endTime = quietHours.end;

  // Handle cases where quiet hours cross midnight
  if (startTime < endTime) {
    return currentTime >= startTime && currentTime < endTime;
  } else {
    return currentTime >= startTime || currentTime < endTime;
  }
}

/**
 * Send comprehensive notification for an alert
 */
export async function sendAlertNotification(
  alertId: string,
  userId: string,
  alertText: string,
  alertData: {
    alertType: string;
    category: string;
    riskDescription: string;
    riskLevel: string;
    predictedTimeframe: string;
    recommendedActions: string[];
  },
): Promise<{ voiceSent: boolean; emailSent: boolean }> {
  const prefs = await getUserNotificationPreferences(userId);
  const quietHours = prefs.quietHours;
  const inQuietHours = isQuietHours(quietHours);
  let voiceSent = false;
  let emailSent = false;

  // Send voice notification if enabled and not in quiet hours
  if (prefs.enableVoice && !inQuietHours) {
    voiceSent = await sendVoiceNotification(alertId, alertText, userId);
  }

  // Send email notification if enabled
  if (prefs.enableEmail) {
    const email = await getUserEmail(userId);
    if (email) {
      emailSent = await sendEmailNotification(alertId, email, alertData);
    }
  }

  // Create in-app notification if enabled
  if (prefs.enableInApp) {
    await createInAppNotification(alertId, userId);
  }

  return { voiceSent, emailSent };
}

/**
 * Create in-app notification
 */
export async function createInAppNotification(
  alertId: string,
  userId: string,
): Promise<boolean> {
  try {
    // In-app notifications can be stored as simple records linked to alerts
    // The frontend will query for unseen alerts
    const { error } = await supabaseAdmin.from("alert_notifications").insert({
      alert_id: alertId,
      user_id: userId,
      notification_type: "predictive_alert",
      is_read: false,
    });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error creating in-app notification:", error);
    return false;
  }
}

/**
 * Log notification sent
 */
export async function logNotification(
  alertId: string,
  method: "voice" | "email" | "in-app",
  deliveryReference: string,
): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from("notification_logs").insert({
      alert_id: alertId,
      notification_method: method,
      sent_at: new Date().toISOString(),
      delivery_reference: deliveryReference,
    });

    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Error logging notification:", error);
    return false;
  }
}

/**
 * Get risk level color for UI
 */
export function getRiskLevelColor(riskLevel: string): string {
  switch (riskLevel.toLowerCase()) {
    case "critical":
      return "#dc2626"; // red
    case "high":
      return "#ea580c"; // orange
    case "medium":
      return "#eab308"; // yellow
    case "low":
      return "#22c55e"; // green
    default:
      return "#6b7280"; // gray
  }
}

/**
 * Get alert icon based on risk level
 */
export function getAlertIcon(riskLevel: string): string {
  switch (riskLevel.toLowerCase()) {
    case "critical":
      return "🚨";
    case "high":
      return "⚠️";
    case "medium":
      return "⚡";
    case "low":
      return "ℹ️";
    default:
      return "📢";
  }
}

/**
 * Batch send notifications for multiple alerts
 */
export async function sendBatchNotifications(
  alerts: Array<{
    id: string;
    user_id: string;
    risk_description: string;
    alert_type: string;
    category: string;
    risk_level: string;
    predicted_timeframe: string;
    recommended_actions: string[];
  }>,
): Promise<{ successful: number; failed: number }> {
  let successful = 0;
  let failed = 0;

  for (const alert of alerts) {
    try {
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
        successful++;
      } else {
        failed++;
      }
    } catch (error) {
      console.error(`Failed to send alert ${alert.id}:`, error);
      failed++;
    }
  }

  return { successful, failed };
}
