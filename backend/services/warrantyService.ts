import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Warranty service - manage warranty plans and purchases
 */

export interface WarrantyPlan {
  id: string;
  plan_name: string;
  plan_type: "basic" | "premium" | "extended";
  duration_days: number;
  coverage_scope: string;
  price_cents: number;
  description: string;
  included_services: string[];
}

export interface WarrantyPurchase {
  id: string;
  booking_id: string;
  warranty_plan_id: string;
  customer_id: string;
  start_date: string;
  end_date: string;
  status: "active" | "expired" | "claimed" | "redeemed";
  claim_count: number;
}

/**
 * Get available warranty plans
 */
export async function getWarrantyPlans(): Promise<WarrantyPlan[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("warranty_plans")
      .select("*")
      .eq("is_active", true)
      .order("price_cents", { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[warranty] Error fetching warranty plans:", error);
    return [];
  }
}

/**
 * Purchase warranty for a booking
 */
export async function purchaseWarranty(
  bookingId: string,
  planId: string,
  customerId: string,
): Promise<WarrantyPurchase | null> {
  try {
    // Get the warranty plan
    const { data: plan, error: planError } = await supabaseAdmin
      .from("warranty_plans")
      .select("*")
      .eq("id", planId)
      .single();

    if (planError) throw planError;

    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + plan.duration_days);

    const { data, error } = await supabaseAdmin
      .from("warranty_purchases")
      .insert({
        booking_id: bookingId,
        warranty_plan_id: planId,
        customer_id: customerId,
        start_date: startDate.toISOString().split("T")[0],
        end_date: endDate.toISOString().split("T")[0],
        status: "active",
      })
      .select()
      .single();

    if (error) throw error;

    console.log(
      `[warranty] ✅ Warranty purchased for booking ${bookingId}`,
      plan.plan_name,
    );
    return data;
  } catch (error) {
    console.error("[warranty] ❌ Error purchasing warranty:", error);
    return null;
  }
}

/**
 * File a warranty claim
 */
export async function fileWarrantyClaim(
  warrantyId: string,
  claimType: string,
  issueDescription: string,
): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin
      .from("warranty_claims")
      .insert({
        warranty_id: warrantyId,
        claim_type: claimType,
        issue_description: issueDescription,
        status: "submitted",
      })
      .select("id")
      .single();

    if (error) throw error;

    console.log(`[warranty] ✅ Claim filed: ${data.id}`);
    return data.id;
  } catch (error) {
    console.error("[warranty] ❌ Error filing claim:", error);
    return null;
  }
}

/**
 * Get warranty status for a customer
 */
export async function getCustomerWarranties(
  customerId: string,
): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("warranty_purchases")
      .select(
        `
        id,
        status,
        start_date,
        end_date,
        booking_id,
        warranty_plans (
          plan_name,
          plan_type,
          duration_days,
          included_services
        )
      `,
      )
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error("[warranty] Error fetching customer warranties:", error);
    return [];
  }
}
