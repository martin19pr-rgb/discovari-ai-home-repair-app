import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";

const router = Router();

// POST /api/pricing/estimate
router.post("/estimate", async (req: Request, res: Response) => {
  try {
    const { damageType, severity, location } = req.body;

    if (!damageType || !severity || !location) {
      return res.status(400).json({
        error: "Missing required fields: damageType, severity, location",
      });
    }

    // Calculate base cost (labor: 450 ZAR/hour for typical 2-3 hour job)
    const baseCost = 450 * 2.5;
    const severityMultiplier =
      severity === "high" ? 1.5 : severity === "medium" ? 1.2 : 1.0;
    const finalEstimate = baseCost * severityMultiplier;

    // Insurance discount (20% off)
    const insuranceDiscount = finalEstimate * 0.2;
    const insuranceAdjustedPrice = finalEstimate - insuranceDiscount;

    res.json({
      success: true,
      baseCost: Math.round(baseCost),
      severityMultiplier,
      finalEstimate: Math.round(finalEstimate),
      insuranceDiscount: Math.round(insuranceDiscount),
      insuranceAdjustedPrice: Math.round(insuranceAdjustedPrice),
      currency: "ZAR",
    });
  } catch (error: any) {
    console.error("Pricing estimate error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
