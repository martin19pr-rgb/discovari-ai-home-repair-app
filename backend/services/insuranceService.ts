import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Insurance service - manage insurance plans, policies, and claims
 */

export interface InsurancePlan {
  id: string;
  plan_name: string;
  coverage_type: string;
  coverage_items: string[];
  max_claim_amount: number;
  deductible_cents: number;
  monthly_premium_cents: number;
  coverage_areas: string[];
  description: string;
}

export interface InsurancePolicy {
  id: string;
  user_id: string;
  insurance_plan_id: string;
  policy_number: string;
  start_date: string;
  renewal_date: string;
  premium_amount: number;
  status: "active" | "suspended" | "cancelled" | "expired";
}

export interface InsuranceClaim {
  id: string;
  policy_id: string;
  claim_type: string;
  claim_amount: number;
  status: "submitted" | "under_review" | "approved" | "denied" | "paid";
  description: string;
}

/**
 * Get available insurance plans
 */
export async function getInsurancePlans(): Promise<InsurancePlan[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("insurance_plans")
      .select("*")
      .eq("is_active", true)
      .order("monthly_premium_cents", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[insurance] Error fetching insurance plans:", error);
    return [];
  }
}

/**
 * Get insurance plans by coverage type (appliances, plumbing, electrical, etc.)
 */
export async function getInsurancePlansByCoverage(
  coverageType: string,
): Promise<InsurancePlan[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("insurance_plans")
      .select("*")
      .eq("coverage_type", coverageType)
      .eq("is_active", true);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[insurance] Error fetching insurance plans:", error);
    return [];
  }
}

/**
 * Enroll user in insurance plan
 */
export async function enrollInInsurance(
  userId: string,
  planId: string,
): Promise<InsurancePolicy | null> {
  try {
    // Get the plan details
    const { data: plan, error: planError } = await supabaseAdmin
      .from("insurance_plans")
      .select("*")
      .eq("id", planId)
      .single();

    if (planError) throw planError;

    const startDate = new Date();
    const renewalDate = new Date();
    renewalDate.setMonth(renewalDate.getMonth() + 12);

    const policyNumber = `POL-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    const { data, error } = await supabaseAdmin
      .from("insurance_policies")
      .insert({
        user_id: userId,
        insurance_plan_id: planId,
        policy_number: policyNumber,
        start_date: startDate.toISOString().split("T")[0],
        renewal_date: renewalDate.toISOString().split("T")[0],
        premium_amount: plan.monthly_premium_cents,
        status: "active",
        coverage_items: plan.coverage_items,
      })
      .select()
      .single();

    if (error) throw error;

    console.log(
      `[insurance] ✅ User enrolled in ${plan.plan_name}`,
      data.policy_number,
    );
    return data;
  } catch (error) {
    console.error("[insurance] ❌ Error enrolling in insurance:", error);
    return null;
  }
}

/**
 * File an insurance claim
 */
export async function fileInsuranceClaim(
  policyId: string,
  claimType: string,
  claimAmount: number,
  description: string,
  bookingId?: string,
): Promise<InsuranceClaim | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("insurance_claims")
      .insert({
        policy_id: policyId,
        booking_id: bookingId || null,
        claim_type: claimType,
        claim_amount: claimAmount,
        description: description,
        status: "submitted",
      })
      .select()
      .single();

    if (error) throw error;

    console.log(`[insurance] ✅ Claim filed: ${data.id}`);
    return data;
  } catch (error) {
    console.error("[insurance] ❌ Error filing claim:", error);
    return null;
  }
}

/**
 * Get active policies for a user
 */
export async function getUserInsurancePolicies(userId: string): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("insurance_policies")
      .select(
        `
        id,
        policy_number,
        status,
        start_date,
        renewal_date,
        premium_amount,
        coverage_items,
        insurance_plans (
          plan_name,
          coverage_type,
          max_claim_amount,
          description
        )
      `,
      )
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[insurance] Error fetching user policies:", error);
    return [];
  }
}

/**
 * Get claims for a policy
 */
export async function getPolicyClaims(
  policyId: string,
): Promise<InsuranceClaim[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("insurance_claims")
      .select("*")
      .eq("policy_id", policyId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[insurance] Error fetching claims:", error);
    return [];
  }
}

/**
 * Approve/deny a claim (admin function)
 */
export async function processInsuranceClaim(
  claimId: string,
  approved: boolean,
  approvalNotes: string = "",
): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin
      .from("insurance_claims")
      .update({
        status: approved ? "approved" : "denied",
        approval_notes: approvalNotes,
        approved_at: new Date().toISOString(),
      })
      .eq("id", claimId);

    if (error) throw error;

    console.log(
      `[insurance] ✅ Claim ${approved ? "approved" : "denied"}: ${claimId}`,
    );
    return true;
  } catch (error) {
    console.error("[insurance] ❌ Error processing claim:", error);
    return false;
  }
}
