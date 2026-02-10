import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";
import { analyzeWithOpenAI } from "../services/openaiService";
import { reasonWithGroq } from "../services/groqService";
import { grokReasoning } from "../services/xaiGrokService";
import { calculatePlumbingPrice } from "../utils/priceCalc";
import {
  parseVoiceWorkflowCommand,
  executeWorkflowCommand,
} from "../services/voiceWorkflowService";
import {
  assessDamageSeverity,
  detectEmergencyHazards,
  logAIReasoning,
  createEmergencyAlert,
} from "../services/reasoningService";
import fs from "fs";
import path from "path";
import multer from "multer";
import OpenAI from "openai";

const router = Router();
const upload = multer({ dest: path.join(process.cwd(), "uploads") });

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// OpenAI Voice & Scan Processing
router.post(
  "/ai-process",
  upload.single("audio"),
  async (req: Request, res: Response) => {
    try {
      const type = req.body.type || "voice"; // 'voice' or 'scan'
      const audioPath = req.file?.path;

      if (!process.env.OPENAI_API_KEY) {
        return res.status(500).json({ error: "OpenAI API key not configured" });
      }

      if (type === "voice" && audioPath) {
        // VOICE MODE: STT → LLM → TTS

        // Step 1: Speech to Text using Whisper
        const fileStream = fs.createReadStream(audioPath);
        const transcription = await openai.audio.transcriptions.create({
          file: fileStream as any,
          model: "whisper-1",
          language: "en",
        });

        const transcript = transcription.text;
        console.log("Transcribed:", transcript);

        // Step 2: Process with LLM
        const systemPrompt = `You are Discovari AI, a helpful home repair assistant. 
      Help users with:
      - Reporting home damage (suggest damage report)
      - Finding contractors (keyword: "find", "book", "contractor")
      - Tracking bookings (keyword: "track", "booking", "status")
      - Making payments (keyword: "pay", "payment")
      - Chat support
      
      Respond naturally and suggest next steps. If user mentions damage types, acknowledge and suggest they use the damage report feature.
      Keep responses concise (under 100 words).`;

        const gptResponse = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: transcript },
          ],
          temperature: 0.7,
          max_tokens: 200,
        });

        const aiText =
          gptResponse.choices[0].message.content ||
          "I understood your request.";
        console.log("AI Response:", aiText);

        // Step 3: Text to Speech
        const speech = await openai.audio.speech.create({
          model: "tts-1",
          voice: "alloy",
          input: aiText,
        });

        // Clean up temp file
        if (fs.existsSync(audioPath)) {
          fs.unlinkSync(audioPath);
        }

        res.set("Content-Type", "audio/mpeg");
        res.send(Buffer.from(await speech.arrayBuffer()));
      } else if (type === "scan" && audioPath) {
        // SCAN MODE: Vision analysis for damage
        if (!fs.existsSync(audioPath)) {
          return res.status(400).json({ error: "No image file provided" });
        }

        // Read image as base64
        const imageBuffer = fs.readFileSync(audioPath);
        const base64Image = imageBuffer.toString("base64");
        const mimeType = "image/jpeg";

        // Vision analysis using GPT-4 Vision
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-4-vision-preview",
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this image of potential home damage. Provide:
                1. Type of damage (plumbing, electrical, structural, etc.)
                2. Severity (low, medium, high, critical)
                3. Recommended actions
                4. Estimated urgency (days to fix)
                Keep response concise and actionable.`,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${mimeType};base64,${base64Image}`,
                  },
                },
              ],
            },
          ],
          max_tokens: 300,
        });

        const analysis = visionResponse.choices[0].message.content;

        // Clean up temp file
        if (fs.existsSync(audioPath)) {
          fs.unlinkSync(audioPath);
        }

        res.json({
          success: true,
          analysis,
          type: "scan",
          timestamp: new Date().toISOString(),
        });
      } else {
        return res
          .status(400)
          .json({ error: "Invalid request: missing audio file or type" });
      }
    } catch (error: any) {
      console.error("AI process error:", error);
      // Clean up file if it exists
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: error.message || "AI processing failed" });
    }
  },
);

router.post("/analyze", async (req: Request, res: Response) => {
  try {
    const {
      user_id,
      imageDataUrl,
      description,
      hasInsurance,
      useGrok = true,
    } = req.body;

    if (!user_id || !imageDataUrl) {
      return res
        .status(400)
        .json({ error: "Missing required fields: user_id, imageDataUrl" });
    }

    // Look up the actual database user ID from the Clerk user ID
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("clerk_user_id", user_id)
      .single();

    if (userError || !userData) {
      console.error("User lookup error:", userError);
      return res.status(404).json({ error: "User not found" });
    }

    const dbUserId = userData.id;

    // Upload image to Supabase Storage
    const buffer = Buffer.from(imageDataUrl.split(",")[1], "base64");
    const fileName = `${dbUserId}/${Date.now()}.jpg`;

    const { data: upload, error: uploadErr } = await supabaseAdmin.storage
      .from("damage-images")
      .upload(fileName, buffer, { contentType: "image/jpeg" });

    if (uploadErr) {
      console.error("Storage upload error:", uploadErr);
      return res.status(500).json({ error: "Failed to upload image" });
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabaseAdmin.storage.from("damage-images").getPublicUrl(fileName);

    // OpenAI Vision analysis
    const visionResult = await analyzeWithOpenAI(publicUrl, description || "");

    let reasoningResult;

    // Try xAI Grok reasoning first (if enabled)
    if (useGrok && process.env.XAI_API_KEY) {
      try {
        reasoningResult = await grokReasoning(visionResult, description || "");
        console.log("Used xAI Grok for reasoning");
      } catch (grokErr: any) {
        console.error(
          "Grok reasoning failed, falling back to Groq:",
          grokErr.message,
        );
        // Fallback to original Groq service
        reasoningResult = await reasonWithGroq(visionResult);
      }
    } else {
      // Use original Groq service
      reasoningResult = await reasonWithGroq(visionResult);
    }

    // Calculate final pricing
    const finalPrice = calculatePlumbingPrice(
      reasoningResult,
      hasInsurance || false,
    );

    // Save report to database
    const { data: report, error: reportError } = await supabaseAdmin
      .from("reports")
      .insert({
        user_id: dbUserId,
        image_url: publicUrl,
        description: description || "",
        ai_analysis: {
          vision: visionResult,
          reasoning: reasoningResult,
          reasoning_source:
            useGrok && process.env.XAI_API_KEY ? "grok" : "groq",
        },
        price_calc: finalPrice,
      })
      .select()
      .single();

    if (reportError) {
      console.error("Report save error:", reportError);
      return res.status(500).json({ error: "Failed to save report" });
    }

    res.json({
      success: true,
      report,
      finalPrice,
      imageUrl: publicUrl,
      reasoningSource: useGrok && process.env.XAI_API_KEY ? "grok" : "groq",
    });
  } catch (error: any) {
    console.error("AI analysis error:", error);
    res
      .status(500)
      .json({ error: error.message || "Failed to analyze damage" });
  }
});

// Get user's reports
router.get("/reports/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const { data: reports, error } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ reports });
  } catch (error: any) {
    console.error("Get reports error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ===== ENHANCED AI ROUTES =====

// Parse voice command with workflow automation
router.post("/parse-workflow-command", async (req: Request, res: Response) => {
  try {
    const { transcript, userId, userLocation, previousDamageReport } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: "Missing transcript" });
    }

    const parsedCommand = await parseVoiceWorkflowCommand(transcript, {
      userId,
      previousDamageReport,
      userLocation,
    });

    res.json({
      success: true,
      command: parsedCommand,
    });
  } catch (error: any) {
    console.error("Error parsing workflow command:", error);
    res.status(500).json({ error: error.message || "Failed to parse command" });
  }
});

// Execute workflow command with orchestration
router.post("/execute-workflow", async (req: Request, res: Response) => {
  try {
    const { command, userId, damageReportId, images } = req.body;

    if (!command || !userId) {
      return res.status(400).json({ error: "Missing command or userId" });
    }

    const result = await executeWorkflowCommand(command, userId, {
      damageReportId,
      images,
    });

    res.json({
      success: true,
      execution: result,
    });
  } catch (error: any) {
    console.error("Error executing workflow:", error);
    res
      .status(500)
      .json({ error: error.message || "Failed to execute workflow" });
  }
});

// Advanced damage severity assessment with AI reasoning
router.post("/diagnose-with-reasoning", async (req: Request, res: Response) => {
  try {
    const {
      damageReportId,
      userId,
      description,
      category,
      detectedType,
      estimatedExtent,
      location,
      userAddress,
    } = req.body;

    if (!description || !category) {
      return res.status(400).json({ error: "Missing description or category" });
    }

    // Perform severity assessment
    const assessment = await assessDamageSeverity(
      {
        category,
        description,
        detectedType,
        estimatedExtent,
        location,
      },
      {
        address: userAddress,
      },
    );

    // Log the reasoning
    if (damageReportId) {
      await logAIReasoning(
        damageReportId,
        "severity",
        assessment.reasoningChain,
        assessment.confidenceScore,
      );
    }

    // Detect emergency hazards
    const emergencyDetection = await detectEmergencyHazards(
      description,
      category,
      detectedType,
    );

    // Create emergency alert if needed
    let alertId = null;
    if (assessment.isEmergency && damageReportId && userId) {
      alertId = await createEmergencyAlert(
        damageReportId,
        userId,
        emergencyDetection,
        assessment,
      );
    }

    // Update diagnosis with assessment results if database ID provided
    if (damageReportId) {
      const { error } = await supabaseAdmin
        .from("diagnoses")
        .update({
          ai_reasoning: assessment.reasoningChain,
          confidence_score: assessment.confidenceScore,
          immediate_action: assessment.immediateAction,
          risk_factors: assessment.riskFactors,
          is_emergency: assessment.isEmergency,
        })
        .eq("damage_report_id", damageReportId);

      if (error) {
        console.error("Error updating diagnosis:", error);
      }

      // Store triage in damage_assessments for contractor realtime alerts and AI matching
      const severityMap: Record<string, string> = {
        Low: "low",
        Medium: "medium",
        High: "high",
        Emergency: "critical",
      };
      const riskMap: Record<string, string> = {
        none: "safe",
        low: "caution",
        moderate: "caution",
        high: "urgent",
        critical: "emergency",
      };
      const immediateActions = [
        assessment.immediateAction,
        ...(emergencyDetection?.immediateActions || []),
      ].filter(Boolean);
      const payload = {
        report_id: damageReportId,
        damage_type: category,
        severity: severityMap[assessment.level] || "medium",
        ai_confidence: assessment.confidenceScore,
        immediate_actions: immediateActions,
        risk_level: riskMap[emergencyDetection?.riskLevel || "none"] || "caution",
        ai_analysis_data: {
          reasoningChain: assessment.reasoningChain,
          riskFactors: assessment.riskFactors,
          recommendedActions: assessment.recommendedActions,
          isEmergency: assessment.isEmergency,
        },
        updated_at: new Date().toISOString(),
      };
      const { data: existing } = await supabaseAdmin
        .from("damage_assessments")
        .select("id")
        .eq("report_id", damageReportId)
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        await supabaseAdmin.from("damage_assessments").update(payload).eq("id", existing.id);
      } else {
        await supabaseAdmin.from("damage_assessments").insert(payload);
      }
    }

    res.json({
      success: true,
      assessment,
      emergencyDetection,
      alertId,
      isEmergency: assessment.isEmergency,
    });
  } catch (error: any) {
    console.error("Error in diagnose-with-reasoning:", error);
    res
      .status(500)
      .json({ error: error.message || "Failed to diagnose damage" });
  }
});

// Detect emergency hazards
router.post("/detect-emergency", async (req: Request, res: Response) => {
  try {
    const { description, category, damageType } = req.body;

    if (!description || !category) {
      return res.status(400).json({ error: "Missing description or category" });
    }

    const detection = await detectEmergencyHazards(
      description,
      category,
      damageType,
    );

    res.json({
      success: true,
      detection,
    });
  } catch (error: any) {
    console.error("Error detecting emergency:", error);
    res
      .status(500)
      .json({ error: error.message || "Failed to detect emergency" });
  }
});

// Create emergency alert and notify contractors
router.post("/create-emergency-alert", async (req: Request, res: Response) => {
  try {
    const { damageReportId, userId, assessment, emergencyDetection } = req.body;

    if (!damageReportId || !userId) {
      return res
        .status(400)
        .json({ error: "Missing damageReportId or userId" });
    }

    const alertId = await createEmergencyAlert(
      damageReportId,
      userId,
      emergencyDetection,
      assessment,
    );

    res.json({
      success: true,
      alertId,
      message: "Emergency alert created and contractors notified",
    });
  } catch (error: any) {
    console.error("Error creating emergency alert:", error);
    res.status(500).json({ error: error.message || "Failed to create alert" });
  }
});

// ===== PREDICTIVE MAINTENANCE ROUTES =====

// Analyze user's maintenance history and generate predictions
router.post(
  "/maintenance/analyze-history",
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "Missing userId" });
      }

      const { analyzeMaintenanceHistory } =
        await import("../services/predictiveMaintenanceService");
      const alerts = await analyzeMaintenanceHistory(userId);

      res.json({
        success: true,
        alertsGenerated: alerts.length,
        alerts,
      });
    } catch (error: any) {
      console.error("Error analyzing maintenance history:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to analyze history" });
    }
  },
);

// Get unpushed alerts for a user
router.get(
  "/maintenance/alerts/:userId",
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;

      if (!userId) {
        return res.status(400).json({ error: "Missing userId" });
      }

      const { getUnpushedAlerts } =
        await import("../services/predictiveMaintenanceService");
      const alerts = await getUnpushedAlerts(userId);

      res.json({
        success: true,
        count: alerts.length,
        alerts,
      });
    } catch (error: any) {
      console.error("Error fetching alerts:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to fetch alerts" });
    }
  },
);

// Dismiss an alert
router.post(
  "/maintenance/dismiss-alert",
  async (req: Request, res: Response) => {
    try {
      const { alertId } = req.body;

      if (!alertId) {
        return res.status(400).json({ error: "Missing alertId" });
      }

      const { error } = await supabaseAdmin
        .from("predictive_alerts")
        .update({
          is_dismissed: true,
          dismissed_at: new Date().toISOString(),
        })
        .eq("id", alertId);

      if (error) throw error;

      res.json({
        success: true,
        message: "Alert dismissed",
      });
    } catch (error: any) {
      console.error("Error dismissing alert:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to dismiss alert" });
    }
  },
);

// Mark alert as read and track engagement
router.post(
  "/maintenance/mark-alert-read",
  async (req: Request, res: Response) => {
    try {
      const { alertId, userId } = req.body;

      if (!alertId || !userId) {
        return res.status(400).json({ error: "Missing alertId or userId" });
      }

      // Mark as read
      const { error: updateError } = await supabaseAdmin
        .from("predictive_alerts")
        .update({ is_read: true })
        .eq("id", alertId);

      if (updateError) throw updateError;

      // Log engagement
      const { error: engageError } = await supabaseAdmin
        .from("alert_engagement")
        .insert({
          alert_id: alertId,
          user_id: userId,
          engagement_type: "viewed",
        });

      if (engageError) throw engageError;

      res.json({
        success: true,
        message: "Alert marked as read",
      });
    } catch (error: any) {
      console.error("Error marking alert as read:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to update alert" });
    }
  },
);

// Log alert action (book contractor, todo, etc)
router.post(
  "/maintenance/log-alert-action",
  async (req: Request, res: Response) => {
    try {
      const { alertId, userId, actionType, actionData } = req.body;

      if (!alertId || !userId || !actionType) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const { error } = await supabaseAdmin.from("alert_engagement").insert({
        alert_id: alertId,
        user_id: userId,
        engagement_type: actionType, // "clicked": "book_contractor", "added_todo", "dismissed", etc
        action_data: actionData,
      });

      if (error) throw error;

      res.json({
        success: true,
        message: "Action logged",
      });
    } catch (error: any) {
      console.error("Error logging alert action:", error);
      res.status(500).json({ error: error.message || "Failed to log action" });
    }
  },
);

// Get maintenance schedule recommendations for a user
router.get(
  "/maintenance/schedule/:userId",
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;

      if (!userId) {
        return res.status(400).json({ error: "Missing userId" });
      }

      const { data: schedule, error } = await supabaseAdmin
        .from("maintenance_schedule")
        .select("*")
        .eq("user_id", userId);

      if (error) throw error;

      res.json({
        success: true,
        schedule: schedule || [],
      });
    } catch (error: any) {
      console.error("Error fetching maintenance schedule:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to fetch schedule" });
    }
  },
);

// Trigger manual predictive analysis (for testing/admin)
router.post(
  "/maintenance/trigger-analysis",
  async (req: Request, res: Response) => {
    try {
      // Check if this is an admin request
      const { userId } = req.body;

      const { triggerManualAnalysis } =
        await import("../services/cronJobService");
      const result = await triggerManualAnalysis(userId);

      res.json(result);
    } catch (error: any) {
      console.error("Error triggering manual analysis:", error);
      res
        .status(500)
        .json({ error: error.message || "Failed to trigger analysis" });
    }
  },
);

// Get cron job status
router.get("/maintenance/cron-status", async (req: Request, res: Response) => {
  try {
    const { getCronJobStatus } = await import("../services/cronJobService");
    const status = getCronJobStatus();

    res.json({
      success: true,
      status,
    });
  } catch (error: any) {
    console.error("Error getting cron status:", error);
    res.status(500).json({ error: error.message || "Failed to get status" });
  }
});

export default router;
