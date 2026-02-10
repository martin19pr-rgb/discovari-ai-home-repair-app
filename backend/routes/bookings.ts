import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";

const router = Router();

// Create quote request
router.post("/quote", async (req: Request, res: Response) => {
  try {
    const { homeownerId, contractorId, reportId, message } = req.body;

    if (!homeownerId || !contractorId || !reportId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Check if report exists and belongs to homeowner
    const { data: report, error: reportError } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("id", reportId)
      .eq("user_id", homeownerId)
      .single();

    if (reportError || !report) {
      return res
        .status(404)
        .json({ error: "Report not found or unauthorized" });
    }

    // Create booking with 'quoting' status (awaiting quote from contractor)
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .insert({
        homeowner_id: homeownerId,
        contractor_id: contractorId,
        report_id: reportId,
        homeowner_notes: message || "Quote request",
        status: "quoting", // Status indicates waiting for contractor quote
      })
      .select(
        `
        *,
        homeowner:users(name, phone),
        contractor:users(name, phone),
        report:reports(description, price_calc, image_url)
      `,
      )
      .single();

    if (bookingError) throw bookingError;

    res.json({ booking });
  } catch (error: any) {
    console.error("Quote request error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Create new booking
router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      homeownerId,
      contractorId,
      reportId,
      appointmentTime,
      insuranceSelected,
    } = req.body;

    if (!homeownerId || !contractorId || !reportId || !appointmentTime) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    // Check if report exists and belongs to homeowner
    const { data: report, error: reportError } = await supabaseAdmin
      .from("reports")
      .select("*")
      .eq("id", reportId)
      .eq("user_id", homeownerId)
      .single();

    if (reportError || !report) {
      return res
        .status(404)
        .json({ error: "Report not found or unauthorized" });
    }

    // Create booking
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .insert({
        homeowner_id: homeownerId,
        contractor_id: contractorId,
        report_id: reportId,
        appointment_time: appointmentTime,
        insurance_selected: insuranceSelected || false,
        status: "requested",
      })
      .select(
        `
        *,
        homeowner:users(name, phone),
        contractor:users(name, phone),
        report:reports(description, price_calc, image_url)
      `,
      )
      .single();

    if (bookingError) throw bookingError;

    // Update contractor status to 'on_site' (simulate they're going)
    await supabaseAdmin
      .from("contractor_profiles")
      .update({
        status: "on_site",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", contractorId);

    res.json({ booking });
  } catch (error: any) {
    console.error("Create booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Accept booking (contractor action)
router.patch("/:bookingId/accept", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { contractorId } = req.body;

    if (!contractorId) {
      return res.status(400).json({ error: "Contractor ID required" });
    }

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .update({
        status: "accepted",
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId)
      .eq("contractor_id", contractorId)
      .eq("status", "requested")
      .select(
        `
        *,
        homeowner:users(name, phone, email),
        contractor:users(name, phone),
        report:reports(description, price_calc)
      `,
      )
      .single();

    if (error) throw error;

    if (!booking) {
      return res
        .status(404)
        .json({ error: "Booking not found or cannot be accepted" });
    }

    res.json({ booking });
  } catch (error: any) {
    console.error("Accept booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update booking status
router.patch("/:bookingId/status", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { status, userId } = req.body;

    if (!status || !userId) {
      return res.status(400).json({ error: "Status and user ID required" });
    }

    const validStatuses = [
      "requested",
      "accepted",
      "in_progress",
      "completed",
      "cancelled",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId)
      .or(`homeowner_id.eq.${userId},contractor_id.eq.${userId}`)
      .select(
        `
        *,
        homeowner:users(name, phone),
        contractor:users(name, phone),
        report:reports(description, price_calc)
      `,
      )
      .single();

    if (error) throw error;

    if (!booking) {
      return res
        .status(404)
        .json({ error: "Booking not found or unauthorized" });
    }

    // If completed, update contractor status back to available
    if (status === "completed") {
      await supabaseAdmin
        .from("contractor_profiles")
        .update({
          status: "available",
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", booking.contractor_id);
    }

    res.json({ booking });
  } catch (error: any) {
    console.error("Update booking status error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get user's bookings (both homeowner and contractor)
router.get("/user/:userId", async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { role } = req.query; // 'homeowner' or 'contractor'

    let query = supabaseAdmin
      .from("bookings")
      .select(
        `
        *,
        homeowner:users(name, phone),
        contractor:users(name, phone),
        report:reports(description, price_calc, image_url, created_at)
      `,
      )
      .order("created_at", { ascending: false });

    if (role === "homeowner") {
      query = query.eq("homeowner_id", userId);
    } else if (role === "contractor") {
      query = query.eq("contractor_id", userId);
    } else {
      // Get all bookings for this user (either homeowner or contractor)
      query = query.or(`homeowner_id.eq.${userId},contractor_id.eq.${userId}`);
    }

    const { data: bookings, error } = await query;

    if (error) throw error;

    res.json({ bookings: bookings || [] });
  } catch (error: any) {
    console.error("Get user bookings error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get single booking details
router.get("/:bookingId", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .select(
        `
        *,
        homeowner:users(name, phone, email),
        contractor:users(name, phone, email),
        report:reports(*)
      `,
      )
      .eq("id", bookingId)
      .single();

    if (error) throw error;

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({ booking });
  } catch (error: any) {
    console.error("Get booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Contractor responds with quote (PUT /api/bookings/:bookingId/quote)
router.put("/:bookingId/quote", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { contractorId, quoteAmount, estimatedDays } = req.body;

    if (!contractorId || !quoteAmount) {
      return res
        .status(400)
        .json({ error: "Quote amount and contractor ID required" });
    }

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .update({
        contractor_notes: `Quote: R${quoteAmount}. Estimated time: ${estimatedDays} days.`,
        status: "quoted",
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId)
      .eq("contractor_id", contractorId)
      .select("*")
      .single();

    if (error) throw error;

    if (!booking) {
      return res
        .status(404)
        .json({ error: "Booking not found or unauthorized" });
    }

    res.json({ booking });
  } catch (error: any) {
    console.error("Quote response error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Contractor marks job as complete (PUT /api/bookings/:bookingId/complete)
router.put("/:bookingId/complete", async (req: Request, res: Response) => {
  try {
    const { bookingId } = req.params;
    const { contractorId } = req.body;

    if (!contractorId) {
      return res.status(400).json({ error: "Contractor ID required" });
    }

    const { data: booking, error } = await supabaseAdmin
      .from("bookings")
      .update({
        status: "completed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", bookingId)
      .eq("contractor_id", contractorId)
      .select("*")
      .single();

    if (error) throw error;

    if (!booking) {
      return res
        .status(404)
        .json({ error: "Booking not found or unauthorized" });
    }

    // Update contractor status back to 'available'
    await supabaseAdmin
      .from("contractor_profiles")
      .update({
        status: "available",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", contractorId);

    res.json({ booking });
  } catch (error: any) {
    console.error("Complete booking error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
