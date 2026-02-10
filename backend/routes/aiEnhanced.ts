import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";
import {
  parseWorkflowCommand,
  assessDamageSeverity,
  detectEmergency,
  isEmergencyDamage,
  generateDiagnosisExplanation,
  WorkflowCommand,
  AISeverityAssessment,
} from "../services/aiReasoningService";

const router = Router();

/**
 * POST /api/v1/workflow/parse-command
 * Parse natural language voice command into structured workflow
 */
router.post("/parse-command", async (req: Request, res: Response) => {
  try {
    const { transcript, userLocation, userId } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: "Transcript required" });
    }

    // Get user context for better parsing
    let userContext: any = { location: userLocation };

    if (userId) {
      try {
        // Get user's previous reports to inform command parsing
        const { data: previousReports } = await supabaseAdmin
          .from("damage_reports")
          .select("category, severity")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(3);

        if (previousReports) {
          userContext.previousReports = previousReports;
        }
      } catch (err) {
        console.error("Error fetching user context:", err);
      }
    }

    // Parse command using AI
    const command = await parseWorkflowCommand(transcript, userContext);

    console.log(
      `[workflow-command] Parsed command for user ${userId}:`,
      command,
    );

    // Save command to database
    if (userId) {
      try {
        const { data: savedCommand } = await supabaseAdmin
          .from("voice_commands")
          .insert({
            user_id: userId,
            transcribed_text: transcript,
            parsed_intent: command.intent,
            parameters: command.parameters,
            workflow_actions: command.chainedActions,
            status: "pending",
          })
          .select()
          .single();

        console.log("Voice command saved:", savedCommand?.id);
      } catch (err) {
        console.error("Error saving voice command:", err);
      }
    }

    return res.json({
      success: true,
      command,
      message: command.nextStep,
    });
  } catch (error: any) {
    console.error("[workflow-command] Error:", error);
    return res.status(500).json({
      error: "Failed to parse workflow command",
      message: error.message,
    });
  }
});

/**
 * POST /api/v1/diagnose/with-reasoning
 * Enhanced diagnosis with AI reasoning and severity assessment
 */
router.post("/with-reasoning", async (req: Request, res: Response) => {
  try {
    const {
      damageReportId,
      damageCategory,
      description,
      visionAnalysis,
      userLocation,
      userId,
    } = req.body;

    if (!damageCategory || !description) {
      return res.status(400).json({
        error: "Category and description required",
      });
    }

    console.log(`[diagnose-reasoning] Assessing ${damageCategory} damage`);

    // Get AI severity assessment with reasoning chain
    const assessment = await assessDamageSeverity(
      description,
      damageCategory,
      visionAnalysis,
      userLocation,
    );

    // Detect emergency conditions
    const emergencyDetection = detectEmergency(assessment);

    // Check if it's truly emergency damage
    const isEmergency = isEmergencyDamage(
      damageCategory,
      assessment.severityLevel,
      description,
    );

    // Generate human-readable explanation
    const explanation = await generateDiagnosisExplanation(
      damageCategory,
      assessment.severityLevel,
      description,
      assessment.estimatedCost,
    );

    console.log(
      `[diagnose-reasoning] Assessment complete. Severity: ${assessment.severityLevel}, Emergency: ${isEmergency}, Confidence: ${assessment.confidenceScore}`,
    );

    // Save assessment to database if damage report ID provided
    let savedDiagnosis: any = null;
    let emergencyAlert: any = null;

    if (damageReportId && userId) {
      try {
        // Save reasoning log
        const { data: reasoningLog } = await supabaseAdmin
          .from("ai_reasoning_logs")
          .insert({
            diagnosis_id: damageReportId,
            reasoning_chain: {
              steps: assessment.reasoningChain,
              emergencyDetected: isEmergency,
              assessmentDetails: assessment,
            },
            confidence_score: assessment.confidenceScore,
            model_used: "gpt-4-turbo",
            reasoning_time_ms: 0, // Will be calculated by system
          })
          .select()
          .single();

        console.log("Reasoning log saved:", reasoningLog?.id);

        // Update diagnosis with assessment results
        const { data: diagnosis } = await supabaseAdmin
          .from("diagnoses")
          .update({
            ai_reasoning_id: reasoningLog?.id,
            confidence_score: assessment.confidenceScore,
            immediate_action: assessment.immediateAction,
            is_emergency: isEmergency,
            reasoning_chain: assessment.reasoningChain,
          })
          .eq("damage_report_id", damageReportId)
          .select()
          .single();

        savedDiagnosis = diagnosis;

        // Create emergency alert if needed
        if (isEmergency || emergencyDetection.isEmergency) {
          console.log(
            `[emergency-alert] Creating emergency alert for damage report ${damageReportId}`,
          );

          const { data: alert } = await supabaseAdmin
            .from("emergency_alerts")
            .insert({
              diagnosis_id: damageReportId,
              damage_report_id: damageReportId,
              user_id: userId,
              severity_level: assessment.severityLevel,
              immediate_action: assessment.immediateAction,
              is_emergency: true,
              risk_factors: assessment.riskFactors,
              status: "active",
            })
            .select()
            .single();

          emergencyAlert = alert;

          // Notify nearby contractors
          if (userLocation) {
            try {
              const { data: nearbyContractors } = await supabaseAdmin
                .from("contractor_alert_subscriptions")
                .select("contractor_id")
                .contains("damage_categories", [damageCategory])
                .eq("is_active", true);

              if (nearbyContractors && nearbyContractors.length > 0) {
                const contractorIds = nearbyContractors.map(
                  (sub) => sub.contractor_id,
                );

                // Create notifications for each contractor
                const notifications = contractorIds.map((contractorId) => ({
                  alert_id: alert?.id,
                  contractor_id: contractorId,
                }));

                await supabaseAdmin
                  .from("alert_notifications")
                  .insert(notifications);

                console.log(
                  `[emergency-alert] Notified ${contractorIds.length} contractors`,
                );
              }
            } catch (err) {
              console.error("Error notifying contractors:", err);
            }
          }
        }
      } catch (err) {
        console.error("Error saving diagnosis assessment:", err);
      }
    }

    return res.json({
      success: true,
      assessment,
      emergencyDetection,
      isEmergency,
      explanation,
      savedDiagnosis: savedDiagnosis ? { id: savedDiagnosis.id } : null,
      emergencyAlert: emergencyAlert
        ? {
            id: emergencyAlert.id,
            immediateAction: emergencyAlert.immediate_action,
            riskFactors: emergencyAlert.risk_factors,
          }
        : null,
    });
  } catch (error: any) {
    console.error("[diagnose-reasoning] Error:", error);
    return res.status(500).json({
      error: "Failed to diagnose with reasoning",
      message: error.message,
    });
  }
});

/**
 * GET /api/v1/diagnose/:diagnosisId/reasoning
 * Get detailed reasoning for a diagnosis
 */
router.get("/:diagnosisId/reasoning", async (req: Request, res: Response) => {
  try {
    const { diagnosisId } = req.params;

    const { data: diagnosis, error: diagError } = await supabaseAdmin
      .from("diagnoses")
      .select(
        `
        *,
        ai_reasoning:ai_reasoning_logs(
          reasoning_chain,
          confidence_score,
          model_used,
          created_at
        ),
        emergency_alert:emergency_alerts(
          severity_level,
          immediate_action,
          risk_factors,
          is_emergency,
          status
        )
      `,
      )
      .eq("id", diagnosisId)
      .single();

    if (diagError || !diagnosis) {
      return res.status(404).json({ error: "Diagnosis not found" });
    }

    return res.json({
      success: true,
      diagnosis,
      reasoning: diagnosis.ai_reasoning || null,
      emergency: diagnosis.emergency_alert
        ? diagnosis.emergency_alert[0]
        : null,
    });
  } catch (error: any) {
    console.error("[get-reasoning] Error:", error);
    return res.status(500).json({
      error: "Failed to fetch reasoning",
      message: error.message,
    });
  }
});

/**
 * POST /api/v1/alerts/emergency
 * Create or update emergency alert
 */
router.post("/alerts/emergency", async (req: Request, res: Response) => {
  try {
    const {
      diagnosisId,
      damageReportId,
      userId,
      severity,
      riskFactors,
      immediateAction,
    } = req.body;

    if (!diagnosisId || !userId) {
      return res.status(400).json({
        error: "Diagnosis ID and user ID required",
      });
    }

    const { data: alert, error } = await supabaseAdmin
      .from("emergency_alerts")
      .insert({
        diagnosis_id: diagnosisId,
        damage_report_id: damageReportId,
        user_id: userId,
        severity_level: severity || "High",
        immediate_action:
          immediateAction || "Contact a professional immediately",
        risk_factors: riskFactors || [],
        is_emergency: true,
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;

    console.log(`[emergency-alert] Alert created: ${alert?.id}`);

    return res.json({
      success: true,
      alert,
    });
  } catch (error: any) {
    console.error("[emergency-alert] Error:", error);
    return res.status(500).json({
      error: "Failed to create emergency alert",
      message: error.message,
    });
  }
});

/**
 * GET /api/v1/alerts/emergency/:userId
 * Get active emergency alerts for a user
 */
router.get("/alerts/emergency/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data: alerts, error } = await supabaseAdmin
      .from("emergency_alerts")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) throw error;

    return res.json({
      success: true,
      alerts: alerts || [],
      count: alerts?.length || 0,
    });
  } catch (error: any) {
    console.error("[get-emergency-alerts] Error:", error);
    return res.status(500).json({
      error: "Failed to fetch emergency alerts",
      message: error.message,
    });
  }
});

/**
 * PATCH /api/v1/alerts/emergency/:alertId
 * Update emergency alert status
 */
router.patch(
  "/alerts/emergency/:alertId",
  async (req: Request, res: Response) => {
    try {
      const { alertId } = req.params;
      const { status, resolvedAt } = req.body;

      if (!status) {
        return res.status(400).json({ error: "Status required" });
      }

      const { data: alert, error } = await supabaseAdmin
        .from("emergency_alerts")
        .update({
          status,
          resolved_at:
            status === "resolved"
              ? resolvedAt || new Date().toISOString()
              : null,
        })
        .eq("id", alertId)
        .select()
        .single();

      if (error) throw error;

      console.log(`[emergency-alert] Updated ${alertId} to ${status}`);

      return res.json({
        success: true,
        alert,
      });
    } catch (error: any) {
      console.error("[update-emergency-alert] Error:", error);
      return res.status(500).json({
        error: "Failed to update emergency alert",
        message: error.message,
      });
    }
  },
);

export default router;
