import express, { Router, Request, Response } from "express";
import {
  getWarrantyPlans,
  purchaseWarranty,
  fileWarrantyClaim,
  getCustomerWarranties,
} from "../services/warrantyService";
import {
  getInsurancePlans,
  getInsurancePlansByCoverage,
  enrollInInsurance,
  fileInsuranceClaim,
  getUserInsurancePolicies,
  getPolicyClaims,
  processInsuranceClaim,
} from "../services/insuranceService";

const router: Router = express.Router();

// ============ WARRANTY ROUTES ============

/**
 * GET /api/warranty/plans
 * Get all available warranty plans
 */
router.get("/warranty/plans", async (req: Request, res: Response) => {
  try {
    console.log("[warranty-routes] 📋 Fetching warranty plans");
    const plans = await getWarrantyPlans();
    res.json(plans);
  } catch (error) {
    console.error("[warranty-routes] ❌ Error fetching plans:", error);
    res.status(500).json({ error: "Failed to fetch warranty plans" });
  }
});

/**
 * POST /api/warranty/purchase
 * Purchase warranty for a booking
 */
router.post("/warranty/purchase", async (req: Request, res: Response) => {
  try {
    console.log("[warranty-routes] 🛒 Processing warranty purchase");
    const { booking_id, plan_id, customer_id } = req.body;

    if (!booking_id || !plan_id || !customer_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const warranty = await purchaseWarranty(booking_id, plan_id, customer_id);
    if (!warranty) {
      return res.status(500).json({ error: "Failed to purchase warranty" });
    }

    res.json(warranty);
  } catch (error) {
    console.error("[warranty-routes] ❌ Error purchasing warranty:", error);
    res.status(500).json({ error: "Failed to purchase warranty" });
  }
});

/**
 * POST /api/warranty/claim
 * File a warranty claim
 */
router.post("/warranty/claim", async (req: Request, res: Response) => {
  try {
    console.log("[warranty-routes] 📝 Filing warranty claim");
    const { warranty_id, claim_type, issue_description } = req.body;

    if (!warranty_id || !claim_type || !issue_description) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const claimId = await fileWarrantyClaim(
      warranty_id,
      claim_type,
      issue_description,
    );
    if (!claimId) {
      return res.status(500).json({ error: "Failed to file claim" });
    }

    res.json({ claim_id: claimId, status: "submitted" });
  } catch (error) {
    console.error("[warranty-routes] ❌ Error filing claim:", error);
    res.status(500).json({ error: "Failed to file warranty claim" });
  }
});

/**
 * GET /api/warranty/customer/:customerId
 * Get all warranties for a customer
 */
router.get(
  "/warranty/customer/:customerId",
  async (req: Request, res: Response) => {
    try {
      const { customerId } = req.params;
      console.log(
        "[warranty-routes] 📦 Fetching warranties for customer:",
        customerId,
      );

      const warranties = await getCustomerWarranties(customerId);
      res.json(warranties);
    } catch (error) {
      console.error("[warranty-routes] ❌ Error fetching warranties:", error);
      res.status(500).json({ error: "Failed to fetch warranties" });
    }
  },
);

// ============ INSURANCE ROUTES ============

/**
 * GET /api/insurance/plans
 * Get all available insurance plans
 */
router.get("/insurance/plans", async (req: Request, res: Response) => {
  try {
    console.log("[insurance-routes] 📋 Fetching insurance plans");
    const { coverage_type } = req.query;

    let plans;
    if (coverage_type && typeof coverage_type === "string") {
      plans = await getInsurancePlansByCoverage(coverage_type);
    } else {
      plans = await getInsurancePlans();
    }

    res.json(plans);
  } catch (error) {
    console.error("[insurance-routes] ❌ Error fetching plans:", error);
    res.status(500).json({ error: "Failed to fetch insurance plans" });
  }
});

/**
 * POST /api/insurance/enroll
 * Enroll user in an insurance plan
 */
router.post("/insurance/enroll", async (req: Request, res: Response) => {
  try {
    console.log("[insurance-routes] 📝 Processing insurance enrollment");
    const { user_id, plan_id } = req.body;

    if (!user_id || !plan_id) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const policy = await enrollInInsurance(user_id, plan_id);
    if (!policy) {
      return res.status(500).json({ error: "Failed to enroll" });
    }

    res.json(policy);
  } catch (error) {
    console.error("[insurance-routes] ❌ Error enrolling:", error);
    res.status(500).json({ error: "Failed to enroll in insurance" });
  }
});

/**
 * POST /api/insurance/claim
 * File an insurance claim
 */
router.post("/insurance/claim", async (req: Request, res: Response) => {
  try {
    console.log("[insurance-routes] 🏥 Filing insurance claim");
    const { policy_id, claim_type, claim_amount, description, booking_id } =
      req.body;

    if (!policy_id || !claim_type || !claim_amount || !description) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const claim = await fileInsuranceClaim(
      policy_id,
      claim_type,
      claim_amount,
      description,
      booking_id,
    );
    if (!claim) {
      return res.status(500).json({ error: "Failed to file claim" });
    }

    res.json(claim);
  } catch (error) {
    console.error("[insurance-routes] ❌ Error filing claim:", error);
    res.status(500).json({ error: "Failed to file insurance claim" });
  }
});

/**
 * GET /api/insurance/user/:userId/policies
 * Get user's active insurance policies
 */
router.get(
  "/insurance/user/:userId/policies",
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      console.log("[insurance-routes] 📦 Fetching policies for user:", userId);

      const policies = await getUserInsurancePolicies(userId);
      res.json(policies);
    } catch (error) {
      console.error("[insurance-routes] ❌ Error fetching policies:", error);
      res.status(500).json({ error: "Failed to fetch policies" });
    }
  },
);

/**
 * GET /api/insurance/policy/:policyId/claims
 * Get claims for a policy
 */
router.get(
  "/insurance/policy/:policyId/claims",
  async (req: Request, res: Response) => {
    try {
      const { policyId } = req.params;
      console.log(
        "[insurance-routes] 📋 Fetching claims for policy:",
        policyId,
      );

      const claims = await getPolicyClaims(policyId);
      res.json(claims);
    } catch (error) {
      console.error("[insurance-routes] ❌ Error fetching claims:", error);
      res.status(500).json({ error: "Failed to fetch claims" });
    }
  },
);

/**
 * POST /api/insurance/admin/process-claim
 * Admin function to approve/deny claims
 */
router.post(
  "/insurance/admin/process-claim",
  async (req: Request, res: Response) => {
    try {
      console.log("[insurance-routes] ⚖️  Processing claim");
      const { claim_id, approved, approval_notes } = req.body;

      if (!claim_id || approved === undefined) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const success = await processInsuranceClaim(
        claim_id,
        approved,
        approval_notes,
      );
      if (!success) {
        return res.status(500).json({ error: "Failed to process claim" });
      }

      res.json({ status: approved ? "approved" : "denied" });
    } catch (error) {
      console.error("[insurance-routes] ❌ Error processing claim:", error);
      res.status(500).json({ error: "Failed to process claim" });
    }
  },
);

export default router;
