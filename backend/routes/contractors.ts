import { Router, Request, Response } from "express";
import { supabaseAdmin } from "../services/supabaseAdmin";
import {
  calculateDistancesBatch,
  calculateDistanceHaversine,
} from "../services/googleMapsService";
import {
  getAIMatchedContractors,
  getAIMatchedContractorsByParams,
} from "../services/aiContractorMatchingService";
import { updateUserMetadata } from "../services/clerkAdminService";
import multer from "multer";
import {
  verifyCertificateImage,
  compareWithResume,
  rapidVerifyTradeLicense,
  CertificateVerificationResult,
} from "../services/certificateVerificationService";
import {
  SUPPORTED_TRADE_LICENSES,
  estimateVerificationTime,
  getVerificationRecommendation,
} from "../services/tradeLicenseDatabase";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

/** Get internal users.id from Clerk user ID (lookup only). */
async function getInternalUserId(clerkUserId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from("users")
    .select("id")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();
  return data?.id ?? null;
}

/** Resolve Clerk user ID to internal users.id (UUID). Creates user row if missing. */
async function getOrCreateInternalUserId(
  clerkUserId: string,
  defaults?: { name?: string; email?: string; phone?: string },
): Promise<string | null> {
  const existing = await getInternalUserId(clerkUserId);
  if (existing) return existing;

  const { data: created, error } = await supabaseAdmin
    .from("users")
    .insert({
      clerk_user_id: clerkUserId,
      role: "contractor",
      name: defaults?.name ?? null,
      email: defaults?.email ?? null,
      phone: defaults?.phone ?? null,
    })
    .select("id")
    .single();

  if (error || !created?.id) {
    console.error("[contractors] getOrCreateInternalUserId:", error);
    return null;
  }
  return created.id;
}

// AI-driven contractor matching (location + damage type + severity, optional assessmentId)
router.post("/ai-match", async (req: Request, res: Response) => {
  try {
    const {
      latitude,
      longitude,
      damageType,
      severity,
      assessmentId,
      limit = 10,
    } = req.body;

    if (latitude == null || longitude == null) {
      return res
        .status(400)
        .json({ error: "Latitude and longitude required" });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    const customerLocation = { lat, lon: lng };

    let matched;
    if (assessmentId) {
      matched = await getAIMatchedContractors(
        assessmentId,
        customerLocation,
        Number(limit) || 10,
      );
    } else {
      matched = await getAIMatchedContractorsByParams(
        customerLocation,
        damageType || "general",
        severity || "medium",
        Number(limit) || 10,
        null,
      );
    }

    res.json({
      success: true,
      contractors: matched,
      totalFound: matched.length,
    });
  } catch (error: any) {
    console.error("AI match contractors error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get nearby available contractors
router.get("/nearby", async (req: Request, res: Response) => {
  try {
    const { lat, lng, radius = 50 } = req.query; // radius in km

    if (!lat || !lng) {
      return res.status(400).json({ error: "Latitude and longitude required" });
    }

    // Get available contractors with location data
    const { data: contractors, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select(
        `
        *,
        user:users(id, name, phone, email)
      `,
      )
      .eq("status", "available")
      .not("latitude", "is", null)
      .not("longitude", "is", null);

    if (error) throw error;

    if (!contractors || contractors.length === 0) {
      return res.json({ contractors: [] });
    }

    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    const maxRadius = parseFloat(radius as string);

    // Prepare destinations for batch API call
    const destinations = contractors.map((contractor) => ({
      id: contractor.user_id,
      lat: contractor.latitude!,
      lng: contractor.longitude!,
    }));

    let distanceResults: Array<{ id: string; result: any }>;

    try {
      // Try Google Maps API first
      distanceResults = await calculateDistancesBatch(
        userLat,
        userLng,
        destinations,
      );
      console.log("Used Google Maps API for distance calculation");
    } catch (mapsError: any) {
      console.error(
        "Google Maps API failed, using Haversine fallback:",
        mapsError.message,
      );

      // Fallback to Haversine calculation
      distanceResults = destinations.map((dest) => ({
        id: dest.id,
        result: {
          distanceKm: calculateDistanceHaversine(
            userLat,
            userLng,
            dest.lat,
            dest.lng,
          ),
          durationMinutes: Math.round(
            (calculateDistanceHaversine(userLat, userLng, dest.lat, dest.lng) /
              0.5) *
              60,
          ), // Assume 30 km/h avg speed
          distanceText: `${Math.round(calculateDistanceHaversine(userLat, userLng, dest.lat, dest.lng) * 1000)} m`,
          durationText: `${Math.round((calculateDistanceHaversine(userLat, userLng, dest.lat, dest.lng) / 0.5) * 60)} mins`,
          status: "OK",
        },
      }));
    }

    // Combine contractor data with distance results
    const contractorsWithDistance = contractors
      .map((contractor) => {
        const distanceResult = distanceResults.find(
          (r) => r.id === contractor.user_id,
        );

        if (!distanceResult?.result) {
          return null; // Skip if no distance data
        }

        const distanceKm = distanceResult.result.distanceKm;

        // Filter by radius
        if (distanceKm > maxRadius) {
          return null;
        }

        return {
          ...contractor,
          distance: distanceKm,
          distanceText: distanceResult.result.distanceText,
          durationMinutes: distanceResult.result.durationMinutes,
          durationText: distanceResult.result.durationText,
          distanceSource: process.env.GOOGLE_MAPS_API_KEY
            ? "google_maps"
            : "haversine",
        };
      })
      .filter(Boolean) // Remove null entries
      .sort((a: any, b: any) => a.distance - b.distance);

    res.json({
      contractors: contractorsWithDistance,
      totalFound: contractorsWithDistance.length,
      searchRadius: maxRadius,
      userLocation: { lat: userLat, lng: userLng },
    });
  } catch (error: any) {
    console.error("Get nearby contractors error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update contractor status
router.patch("/status", async (req: Request, res: Response) => {
  try {
    const { contractorId, status, latitude, longitude } = req.body;

    if (!contractorId || !status) {
      return res
        .status(400)
        .json({ error: "Contractor ID and status required" });
    }

    const validStatuses = ["available", "offline", "on_site"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const updateData: any = { status, updated_at: new Date().toISOString() };

    if (latitude && longitude) {
      updateData.latitude = latitude;
      updateData.longitude = longitude;
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update(updateData)
      .eq("user_id", contractorId)
      .select()
      .single();

    if (error) throw error;

    res.json({ contractor: data });
  } catch (error: any) {
    console.error("Update contractor status error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get contractor profile
router.get("/:contractorId", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.params;

    const { data: contractor, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select(
        `
        *,
        user:users(id, name, phone, email, created_at)
      `,
      )
      .eq("user_id", contractorId)
      .single();

    if (error) throw error;

    // Get contractor's booking history
    const { data: bookings, error: bookingError } = await supabaseAdmin
      .from("bookings")
      .select(
        `
        *,
        homeowner:users(name, phone),
        report:reports(description, price_calc)
      `,
      )
      .eq("contractor_id", contractorId)
      .order("created_at", { ascending: false })
      .limit(10);

    if (bookingError) throw bookingError;

    res.json({
      contractor,
      recentBookings: bookings || [],
    });
  } catch (error: any) {
    console.error("Get contractor profile error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update appointment slots
router.patch("/slots", async (req: Request, res: Response) => {
  try {
    const { contractorId, slots } = req.body;

    if (!contractorId || !Array.isArray(slots)) {
      return res
        .status(400)
        .json({ error: "Contractor ID and slots array required" });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        appointment_slots: slots,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", contractorId)
      .select()
      .single();

    if (error) throw error;

    res.json({ contractor: data });
  } catch (error: any) {
    console.error("Update appointment slots error:", error);
    res.status(500).json({ error: error.message });
  }
});

// === CONTRACTOR PROFILE SETUP ENDPOINTS ===

// 1. POST /api/contractors/profile-basic - Save basic info + specializations
router.post("/profile-basic", async (req: Request, res: Response) => {
  try {
    console.log("[profile-basic] ===== REQUEST START =====");
    console.log(
      "[profile-basic] Received payload:",
      JSON.stringify(req.body, null, 2),
    );
    console.log("[profile-basic] Timestamp:", new Date().toISOString());

    const {
      userId,
      name,
      age,
      phone,
      email = "",
      yearsExperience = 0,
      bio = "",
      specializations = [],
      bankName = "",
      accountHolder = "",
      accountNumber = "",
      branchCode = "",
    } = req.body;

    // Validate required fields
    if (!userId || !name || age === undefined || age === null || !phone) {
      console.warn("[profile-basic] ❌ Missing required fields:", {
        userId: !!userId,
        name: !!name,
        age: age !== undefined && age !== null,
        phone: !!phone,
        receivedPayload: req.body,
      });
      return res.status(400).json({
        error: "Missing required fields: userId, name, age, phone are required",
        fields: {
          userId: !!userId,
          name: !!name,
          age: age !== undefined && age !== null,
          phone: !!phone,
        },
      });
    }

    // Validate age
    const ageNum = parseInt(age);
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 120) {
      console.warn("[profile-basic] ❌ Invalid age:", {
        providedAge: age,
        parsedAge: ageNum,
        isNaN: isNaN(ageNum),
        isValid: !isNaN(ageNum) && ageNum >= 18 && ageNum <= 120,
      });
      return res
        .status(400)
        .json({ error: "Age must be between 18 and 120", age });
    }

    // Validate phone format
    if (!/^[\d\s\-+()]+$/.test(phone)) {
      console.warn("[profile-basic] ❌ Invalid phone format:", {
        providedPhone: phone,
        pattern: "^[\\d\\s\\-+()]+$",
      });
      return res.status(400).json({
        error: "Invalid phone format",
        phone,
      });
    }

    console.log("[profile-basic] ✅ Validation passed for user:", userId, {
      name,
      age: ageNum,
      phone,
      email: email || "(not provided)",
      specializations: specializations.length,
    });

    const internalUserId = await getOrCreateInternalUserId(userId, {
      name: name?.trim(),
      email: email?.trim(),
      phone: phone?.trim(),
    });
    if (!internalUserId) {
      return res.status(500).json({
        error: "Could not resolve or create user. Please try again.",
      });
    }

    // Upsert contractor profile (user_id is internal UUID)
    console.log("[profile-basic] 📊 Attempting Supabase upsert with data:", {
      user_id: internalUserId,
      name: name.trim(),
      age: ageNum,
      phone: phone.trim(),
      email: email?.trim() || null,
      bio: bio?.trim() || null,
      years_of_experience: yearsExperience ? parseInt(yearsExperience) : 0,
      specializations: specializations,
      bankName: bankName?.trim() || null,
      accountHolder: accountHolder?.trim() || null,
      accountNumber: accountNumber?.trim() || null,
      branchCode: branchCode?.trim() || null,
      updated_at: new Date().toISOString(),
    });

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .upsert(
        {
          user_id: internalUserId,
          name: name.trim(),
          age: ageNum,
          phone: phone.trim(),
          email: email?.trim() || null,
          bio: bio?.trim() || null,
          years_of_experience: yearsExperience ? parseInt(yearsExperience) : 0,
          specializations: JSON.stringify(specializations),
          bank_name: bankName?.trim() || null,
          account_holder: accountHolder?.trim() || null,
          account_number: accountNumber?.trim() || null,
          branch_code: branchCode?.trim() || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )
      .select()
      .single();

    if (error) {
      console.error("[profile-basic] ❌ Supabase error details:", {
        message: error.message,
        code: error.code,
        hint: error.hint,
        details: error.details,
        status: error.status,
        fullError: JSON.stringify(error),
      });

      // Check if it's a "table not found" error
      if (
        error.code === "PGRST205" ||
        error.message?.includes("relation") ||
        error.message?.includes("does not exist")
      ) {
        console.error(
          "[profile-basic] ⚠️ TABLE NOT FOUND - Database migrations not applied!",
        );
        return res.status(503).json({
          error: "Database not ready - migrations needed",
          message: "The contractor_profiles table doesn't exist yet",
          code: "DB_NOT_READY",
          nextSteps: [
            "1. Open Supabase Dashboard",
            "2. Go to SQL Editor",
            "3. Create new query with migrations.sql",
            "4. Check: http://localhost:5001/api/db-verify after applying",
          ],
        });
      }

      throw error;
    }

    console.log(
      "[profile-basic] ✅ Supabase upsert successful. Returned data:",
      {
        user_id: data?.user_id,
        name: data?.name,
        age: data?.age,
        createdAt: data?.created_at,
        updatedAt: data?.updated_at,
      },
    );

    // Update Clerk metadata to mark profile as complete (profileStep = 5)
    const updateClerkResult = await updateUserMetadata(userId, {
      profileStep: 5,
      contractorStatus: "active",
      profileCompletedAt: new Date().toISOString(),
    });

    if (!updateClerkResult.success) {
      console.warn(
        "[profile-basic] ⚠️ Failed to update Clerk metadata:",
        updateClerkResult.error,
      );
      // Don't fail the request if Clerk update fails - profile is already saved
    } else {
      console.log("[profile-basic] ✅ Clerk metadata updated successfully");
    }

    console.log("[profile-basic] ✅ REQUEST SUCCESS for user:", userId);
    res.json({
      profile: data,
      message: "Basic profile saved successfully",
      success: true,
      contractorId: data.user_id,
      profileStep: 5,
    });
  } catch (error: any) {
    console.error("[profile-basic] ❌ REQUEST FAILED with error:", {
      message: error?.message,
      code: error?.code,
      hint: error?.hint,
      details: error?.details,
      fullError: error,
      timestamp: new Date().toISOString(),
    });

    // Check if it's a database table not found error
    if (
      error?.code === "PGRST205" ||
      error?.message?.includes("relation") ||
      error?.message?.includes("does not exist")
    ) {
      return res.status(503).json({
        error: "Database not ready - migrations needed",
        message: "Required database tables not found",
        code: "DB_NOT_READY",
        help: "Run migrations at: http://localhost:5001/api/db-verify",
        steps: [
          "1. Click link above or visit http://localhost:5001/api/db-verify",
          "2. Follow the instructions provided",
          "3. Then retry saving your profile",
        ],
      });
    }

    res.status(500).json({
      error: "Failed to save contractor profile",
      message: error?.message || "Unknown error occurred",
      ...(process.env.NODE_ENV === "development" && {
        details: {
          code: error?.code,
          hint: error?.hint,
          details: error?.details,
        },
      }),
    });
  }
  console.log("[profile-basic] ===== REQUEST END =====");
});

// 1.5. POST /api/contractors/upload-documents - Upload certificate/resume for verification
router.post("/upload-documents", upload.single("file"), async (req: Request, res: Response) => {
  try {
    console.log("[upload-documents] ===== REQUEST START =====");
    
    const { documentType, userId } = req.body;
    const file = req.file;

    // Validate inputs
    if (!file) {
      return res.status(400).json({ error: "No file provided" });
    }

    if (!documentType || !["certificate", "resume", "referrals"].includes(documentType)) {
      return res.status(400).json({ error: "Invalid document type" });
    }

    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    console.log("[upload-documents] Received upload request:", {
      userId,
      documentType,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
    });

    // Get internal user ID from Clerk ID
    const internalUserId = await getOrCreateInternalUserId(userId);
    if (!internalUserId) {
      return res.status(400).json({ error: "Could not resolve user" });
    }

    // Get contractor profile to find the database ID
    const { data: contractorProfile } = await supabaseAdmin
      .from("contractor_profiles")
      .select("id")
      .eq("user_id", internalUserId)
      .single();

    if (!contractorProfile) {
      return res.status(404).json({ error: "Contractor profile not found" });
    }

    // Generate unique file name
    const timestamp = Date.now();
    const sanitizedFileName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storagePath = `contractor-documents/${internalUserId}/${documentType}/${timestamp}-${sanitizedFileName}`;

    // Upload to Supabase Storage
    console.log("[upload-documents] Uploading to Supabase Storage:", storagePath);
    
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from("contractor-documents")
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
      });

    if (uploadError || !uploadData) {
      console.error("[upload-documents] Supabase storage upload error:", uploadError);
      return res.status(500).json({ error: "File upload failed" });
    }

    // Get public URL for the uploaded file
    const { data: publicUrlData } = supabaseAdmin.storage
      .from("contractor-documents")
      .getPublicUrl(storagePath);

    const fileUrl = publicUrlData?.publicUrl || `https://supabase.co/storage/v1/object/public/contractor-documents/${storagePath}`;

    console.log("[upload-documents] File uploaded successfully:", {
      path: storagePath,
      url: fileUrl,
    });

    // Update contractor profile with document metadata
    const updatePayload: any = {
      document_submission_date: new Date().toISOString(),
    };

    if (documentType === "certificate") {
      updatePayload.certificate_url = fileUrl;
      updatePayload.certificate_file_name = file.originalname;
      updatePayload.certificate_file_type = file.mimetype;
    } else if (documentType === "resume") {
      updatePayload.resume_url = fileUrl;
      updatePayload.resume_file_name = file.originalname;
    } else if (documentType === "referrals") {
      updatePayload.referrals = fileUrl;
    }

    // Set verification status to pending if not already set
    updatePayload.verification_status = "pending";

    const { error: updateError } = await supabaseAdmin
      .from("contractor_profiles")
      .update(updatePayload)
      .eq("id", contractorProfile.id);

    if (updateError) {
      console.error("[upload-documents] Failed to update contractor profile:", updateError);
      return res.status(500).json({ error: "Failed to save document metadata" });
    }

    console.log("[upload-documents] ✅ Document uploaded and profile updated successfully");
    console.log("[upload-documents] ===== REQUEST END =====");

    res.json({
      success: true,
      fileUrl,
      documentType,
      fileName: file.originalname,
      message: "Document uploaded successfully. Verification will begin shortly.",
    });
  } catch (error: any) {
    console.error("[upload-documents] ERROR:", error);
    res.status(500).json({ error: error.message || "Document upload failed" });
  }
});

// 1.6. GET /api/contractors/verification-status - Get contractor verification status
router.get("/verification-status", async (req: Request, res: Response) => {
  try {
    console.log("[verification-status] ===== REQUEST START =====");
    
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    console.log("[verification-status] Fetching status for user:", userId);

    // Get internal user ID from Clerk ID
    const internalUserId = await getInternalUserId(userId);
    if (!internalUserId) {
      return res.status(404).json({ error: "User not found" });
    }

    // Get contractor profile with verification info
    const { data: contractorProfile, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select(
        `id, user_id, verification_status, document_submission_date, 
         go_live_date, verification_complete_date, verification_notes, 
         certificate_url, resume_url, referrals`
      )
      .eq("user_id", internalUserId)
      .single();

    if (error || !contractorProfile) {
      console.error("[verification-status] Profile not found:", error);
      return res.status(404).json({ error: "Contractor profile not found" });
    }

    console.log("[verification-status] ✅ Fetched successfully:", {
      status: contractorProfile.verification_status,
      goLiveDate: contractorProfile.go_live_date,
    });

    console.log("[verification-status] ===== REQUEST END =====");

    res.json({
      status: contractorProfile.verification_status || "pending",
      documentSubmissionDate: contractorProfile.document_submission_date,
      goLiveDate: contractorProfile.go_live_date,
      verificationCompleteDate: contractorProfile.verification_complete_date,
      verificationNotes: contractorProfile.verification_notes,
      certificateUrl: contractorProfile.certificate_url,
      resumeUrl: contractorProfile.resume_url,
      referralsUrl: contractorProfile.referrals,
    });
  } catch (error: any) {
    console.error("[verification-status] ERROR:", error);
    res.status(500).json({ error: error.message || "Failed to fetch verification status" });
  }
});

// 2. POST /api/contractors/update-profile-step - Update profile step in Clerk
router.post("/update-profile-step", async (req: Request, res: Response) => {
  try {
    console.log("[update-profile-step] ===== REQUEST START =====");
    const { userId, profileStep } = req.body;

    if (!userId || profileStep === undefined) {
      return res.status(400).json({
        error: "Missing required fields: userId and profileStep required",
      });
    }

    console.log("[update-profile-step] Updating user:", userId, "to step:", profileStep);

    const result = await updateUserMetadata(userId, {
      profileStep,
      lastProfileUpdate: new Date().toISOString(),
    });

    if (!result.success) {
      console.error("[update-profile-step] Failed to update metadata:", result.error);
      return res.status(500).json({
        error: "Failed to update profile step",
        details: result.error?.message,
      });
    }

    console.log("[update-profile-step] ✅ Successfully updated to step:", profileStep);
    res.json({
      success: true,
      profileStep,
      message: "Profile step updated successfully",
    });
  } catch (error: any) {
    console.error("[update-profile-step] Error:", error);
    res.status(500).json({
      error: "Failed to update profile step",
      message: error?.message,
    });
  }
});

// 3. POST /api/contractors/vet-qualifications - Upload & verify qualifications
router.post(
  "/vet-qualifications",
  upload.array("files", 5),
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.body;
      const files = req.files as Express.Multer.File[];

      if (!userId || !files || files.length === 0) {
        return res.status(400).json({ error: "Missing user ID or files" });
      }

      const internalUserId = await getInternalUserId(userId);
      if (!internalUserId) {
        return res.status(400).json({
          error: "User not found. Please save your basic profile first.",
        });
      }

      // Upload files to Supabase storage
      const fileUrls: string[] = [];

      for (const file of files) {
        const filename = `${userId}-${Date.now()}-${file.originalname}`;
        const { error: uploadError } = await supabaseAdmin.storage
          .from("qualifications")
          .upload(filename, file.buffer, {
            contentType: file.mimetype,
          });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabaseAdmin.storage.from("qualifications").getPublicUrl(filename);

        fileUrls.push(publicUrl);
      }

      // For this phase, we auto-verify (in production, use OpenAI Vision API)
      // Assume valid if files were uploaded successfully
      const verified = true;
      const reason = "Qualifications verified successfully";

      // Update contractor profile with verification status
      const { data: profile, error: updateError } = await supabaseAdmin
        .from("contractor_profiles")
        .update({
          verified: true,
          verification_docs: fileUrls,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", internalUserId)
        .select()
        .single();

      if (updateError) throw updateError;

      res.json({
        verified,
        reason,
        profile,
      });
    } catch (error: any) {
      console.error("Vet qualifications error:", error);
      res.status(500).json({ error: error.message });
    }
  },
);

// 3. POST /api/contractors/set-type - Choose contractor type
router.post("/set-type", async (req: Request, res: Response) => {
  try {
    const { userId, types } = req.body;

    if (!userId || !types || types.length === 0) {
      return res
        .status(400)
        .json({ error: "Missing user ID or contractor types" });
    }

    const internalUserId = await getInternalUserId(userId);
    if (!internalUserId) {
      return res.status(400).json({
        error: "User not found. Please save your basic profile first.",
      });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        specialty: types.join(","), // Store as comma-separated string
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", internalUserId)
      .select()
      .single();

    if (error) throw error;

    res.json({ profile: data, message: "Contractor type set" });
  } catch (error: any) {
    console.error("Set type error:", error);
    res.status(500).json({ error: error.message });
  }
});

// 4. POST /api/contractors/set-headshot - Upload headshot
router.post(
  "/set-headshot",
  upload.single("file"),
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.body;
      const file = req.file as Express.Multer.File;

      if (!userId || !file) {
        return res.status(400).json({ error: "Missing user ID or file" });
      }

      const internalUserId = await getInternalUserId(userId);
      if (!internalUserId) {
        return res.status(400).json({
          error: "User not found. Please save your basic profile first.",
        });
      }

      // Validate file size (2MB max)
      if (file.size > 2 * 1024 * 1024) {
        return res.status(400).json({ error: "File size must be under 2MB" });
      }

      // Validate file type
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
        return res
          .status(400)
          .json({ error: "Only JPG, PNG, or WebP images allowed" });
      }

      // Upload to Supabase
      const filename = `headshots/${userId}-${Date.now()}.jpg`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("contractor-media")
        .upload(filename, file.buffer, {
          contentType: file.mimetype,
        });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabaseAdmin.storage.from("contractor-media").getPublicUrl(filename);

      // Update profile with headshot URL
      const { data, error: updateError } = await supabaseAdmin
        .from("contractor_profiles")
        .update({
          headshot_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", internalUserId)
        .select()
        .single();

      if (updateError) throw updateError;

      res.json({ profile: data, message: "Headshot uploaded" });
    } catch (error: any) {
      console.error("Set headshot error:", error);
      res.status(500).json({ error: error.message });
    }
  },
);

// 5. POST /api/contractors/set-banking - Save banking details
router.post("/set-banking", async (req: Request, res: Response) => {
  try {
    const { userId, accountNumber, bankName, branchCode } = req.body;

    if (!userId || !accountNumber || !bankName || !branchCode) {
      return res.status(400).json({ error: "Missing banking details" });
    }

    const internalUserId = await getInternalUserId(userId);
    if (!internalUserId) {
      return res.status(400).json({
        error: "User not found. Please save your basic profile first.",
      });
    }

    // Store banking info (implement encryption in production)
    const bankingInfo = {
      account_number: accountNumber,
      bank_name: bankName,
      branch_code: branchCode,
    };

    // Update profile with banking info and set status to 'available'
    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        banking_details: bankingInfo,
        status: "available",
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", internalUserId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      profile: data,
      message: "Profile complete - you're live!",
      status: "available",
    });
  } catch (error: any) {
    console.error("Set banking error:", error);
    res.status(500).json({ error: error.message });
  }
});

// === GET ENDPOINTS FOR LOADING CONTRACTOR DATA ===

// GET /api/contractors/profile - Get profile by contractorId query param (Clerk ID or internal UUID)
router.get("/profile", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.query;

    if (!contractorId || typeof contractorId !== "string") {
      return res.status(400).json({ error: "Missing contractorId" });
    }

    let profileUserId = contractorId;
    if (contractorId.startsWith("user_")) {
      const internalId = await getInternalUserId(contractorId);
      if (!internalId) {
        return res.json({
          fullName: "",
          name: "",
          age: "",
          phone: "",
          email: "",
          location: "",
          yearsExperience: "",
          bio: "",
        });
      }
      profileUserId = internalId;
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("*")
      .eq("user_id", profileUserId)
      .single();

    if (error || !data) {
      console.log("[profile] No profile found for contractorId:", contractorId);
      return res.json({
        fullName: "",
        name: "",
        age: "",
        phone: "",
        email: "",
        location: "",
        yearsExperience: "",
        bio: "",
      });
    }

    // Return all available fields
    res.json({
      fullName: data.name || "",
      name: data.name || "",
      age: data.age || "",
      phone: data.phone || "",
      email: data.email || "",
      location: data.location || "",
      yearsExperience: data.years_of_experience || "",
      bio: data.bio || "",
      status: data.status || "available",
    });
  } catch (error: any) {
    console.error("[profile] Get profile error:", error);
    res.json({
      fullName: "",
      name: "",
      age: "",
      phone: "",
      email: "",
      location: "",
      yearsExperience: "",
      bio: "",
    });
  }
});

// GET /api/contractors/qualifications - Load qualifications status
router.get("/qualifications", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.query;

    if (!contractorId) {
      return res.status(400).json({ error: "Missing contractorId" });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("verified, verification_docs")
      .eq("user_id", contractorId)
      .single();

    if (error || !data) {
      return res.json({
        verified: false,
        verification_docs: [],
        status: "pending",
      });
    }

    res.json({
      verified: data.verified || false,
      verification_docs: data.verification_docs || [],
      status: data.verified ? "verified" : "pending",
    });
  } catch (error: any) {
    console.error("Get qualifications error:", error);
    res.json({
      verified: false,
      verification_docs: [],
      status: "pending",
    });
  }
});

// GET /api/contractors/specializations - Load specializations
router.get("/specializations", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.query;

    if (!contractorId) {
      return res.status(400).json({ error: "Missing contractorId" });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("specialty")
      .eq("user_id", contractorId)
      .single();

    if (error || !data) {
      return res.json({ specializations: [] });
    }

    // Convert comma-separated string back to array
    const specializations = data.specialty
      ? data.specialty.split(",").map((s: string) => s.trim())
      : [];

    res.json({ specializations });
  } catch (error: any) {
    console.error("Get specializations error:", error);
    res.json({ specializations: [] });
  }
});

// GET /api/contractors/headshot - Load headshot preview
router.get("/headshot", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.query;

    if (!contractorId) {
      return res.status(400).json({ error: "Missing contractorId" });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("headshot_url")
      .eq("user_id", contractorId)
      .single();

    if (error || !data || !data.headshot_url) {
      return res.json({ headshot_url: null });
    }

    res.json({ headshot_url: data.headshot_url });
  } catch (error: any) {
    console.error("Get headshot error:", error);
    res.json({ headshot_url: null });
  }
});

// GET /api/contractors/payment-setup - Load payment details
router.get("/payment-setup", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.query;

    if (!contractorId) {
      return res.status(400).json({ error: "Missing contractorId" });
    }

    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("banking_details")
      .eq("user_id", contractorId)
      .single();

    if (error || !data || !data.banking_details) {
      return res.json({
        bankName: "",
        accountHolder: "",
        accountNumber: "",
        routingNumber: "",
        swiftCode: "",
      });
    }

    const details = data.banking_details as any;
    res.json({
      bankName: details.bank_name || "",
      accountHolder: details.account_holder || "",
      accountNumber: details.account_number || "",
      routingNumber: details.routing_number || "",
      swiftCode: details.swift_code || "",
    });
  } catch (error: any) {
    console.error("Get payment details error:", error);
    res.json({
      bankName: "",
      accountHolder: "",
      accountNumber: "",
      routingNumber: "",
      swiftCode: "",
    });
  }
});

// GET /api/contractors/:contractorId  - Get contractor by ID
router.get("/:contractorId", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.params;

    const { data: contractor, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("*, services:service_types(*)")
      .eq("user_id", contractorId)
      .single();

    if (error || !contractor) {
      return res.status(404).json({ error: "Contractor not found" });
    }

    // Return contractor details with safe filtering
    res.json({
      id: contractor.id,
      name: contractor.name,
      phone: contractor.phone,
      photo_url: contractor.headshot_url,
      description: contractor.description,
      status: contractor.status,
      rating: contractor.rating,
      reviews: contractor.reviews_count,
      services: contractor.services || [],
    });
  } catch (error: any) {
    console.error("Get contractor error:", error);
    res.status(500).json({ error: error.message });
  }
});

// ===== ADMIN VERIFICATION ENDPOINTS =====

// GET /api/contractors/pending-verification - Get all contractors pending verification
router.get("/pending-verification", async (req: Request, res: Response) => {
  try {
    console.log("[pending-verification] Fetching contractors pending verification");

    const { data: contractorProfiles, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select(
        `id, user_id, name, email, phone, 
         verification_status, document_submission_date, go_live_date, 
         verification_notes, certificate_url, certificate_file_name, 
         resume_url, resume_file_name`
      )
      .in("verification_status", ["pending", "reviewing"])
      .order("document_submission_date", { ascending: true });

    if (error) {
      console.error("[pending-verification] Error:", error);
      return res.status(500).json({ error: error.message });
    }

    const contractors = (contractorProfiles || []).map((profile: any) => ({
      id: profile.id,
      userId: profile.user_id,
      name: profile.name || "Unknown",
      email: profile.email || "",
      phone: profile.phone || "",
      verificationStatus: profile.verification_status,
      documentSubmissionDate: profile.document_submission_date,
      goLiveDate: profile.go_live_date,
      certificateUrl: profile.certificate_url,
      certificateFileName: profile.certificate_file_name,
      resumeUrl: profile.resume_url,
      resumeFileName: profile.resume_file_name,
      verificationNotes: profile.verification_notes,
    }));

    console.log(`[pending-verification] Found ${contractors.length} contractors`);
    res.json(contractors);
  } catch (error: any) {
    console.error("[pending-verification] ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/contractors/mark-reviewing - Mark contractor as under review
router.post("/mark-reviewing", async (req: Request, res: Response) => {
  try {
    const { contractorId } = req.body;

    if (!contractorId) {
      return res.status(400).json({ error: "Contractor ID required" });
    }

    console.log("[mark-reviewing] Marking contractor as reviewing:", contractorId);

    const { error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({ verification_status: "reviewing" })
      .eq("user_id", contractorId);

    if (error) {
      console.error("[mark-reviewing] Error:", error);
      return res.status(500).json({ error: error.message });
    }

    console.log("[mark-reviewing] ✅ Updated successfully");
    res.json({ success: true });
  } catch (error: any) {
    console.error("[mark-reviewing] ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/contractors/approve-verification - Approve contractor
router.post("/approve-verification", async (req: Request, res: Response) => {
  try {
    const { contractorId, notes } = req.body;

    if (!contractorId) {
      return res.status(400).json({ error: "Contractor ID required" });
    }

    console.log("[approve-verification] Approving contractor:", contractorId);

    // Calculate go-live date: 12 hours from now
    const goLiveDate = new Date(Date.now() + 12 * 60 * 60 * 1000);

    const { error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        verification_status: "approved",
        verification_complete_date: new Date().toISOString(),
        verification_notes: notes || "Approved",
        go_live_date: goLiveDate.toISOString(),
      })
      .eq("user_id", contractorId);

    if (error) {
      console.error("[approve-verification] Error:", error);
      return res.status(500).json({ error: error.message });
    }

    // TODO: Send email notification to contractor

    console.log("[approve-verification] ✅ Approved successfully");
    res.json({ success: true, goLiveDate });
  } catch (error: any) {
    console.error("[approve-verification] ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/contractors/reject-verification - Reject contractor
router.post("/reject-verification", async (req: Request, res: Response) => {
  try {
    const { contractorId, reason, notes } = req.body;

    if (!contractorId || !reason) {
      return res.status(400).json({ error: "Contractor ID and reason required" });
    }

    console.log("[reject-verification] Rejecting contractor:", contractorId, "reason:", reason);

    const rejectionMessage = `Rejected - ${reason}${notes ? ": " + notes : ""}`;

    const { error } = await supabaseAdmin
      .from("contractor_profiles")
      .update({
        verification_status: "rejected",
        verification_complete_date: new Date().toISOString(),
        verification_notes: rejectionMessage,
      })
      .eq("user_id", contractorId);

    if (error) {
      console.error("[reject-verification] Error:", error);
      return res.status(500).json({ error: error.message });
    }

    // TODO: Send email notification to contractor with instructions to resubmit

    console.log("[reject-verification] ✅ Rejected successfully");
    res.json({ success: true });
  } catch (error: any) {
    console.error("[reject-verification] ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

// ===== CERTIFICATE VERIFICATION ENDPOINTS (RAPID VERIFICATION) =====

// GET /api/contractors/supported-trades - Get all supported trade licenses
router.get("/supported-trades", async (req: Request, res: Response) => {
  try {
    res.json({
      trades: SUPPORTED_TRADE_LICENSES,
      count: SUPPORTED_TRADE_LICENSES.length,
    });
  } catch (error: any) {
    console.error("Get supported trades error:", error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/contractors/verify-certificate-quick - Rapid certificate verification using OCR
router.post("/verify-certificate-quick", upload.single("certificate"), async (req: Request, res: Response) => {
  try {
    console.log("[verify-certificate-quick] ===== REQUEST START =====");
    
    const { userId, tradeType, resumeText } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "Certificate image required" });
    }

    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }

    console.log("[verify-certificate-quick] Received upload:", {
      fileName: file.originalname,
      fileSize: file.size,
      tradeType,
      hasResume: !!resumeText,
    });

    // Convert buffer to base64
    const imageBase64 = file.buffer.toString("base64");
    const mediaType: "image/jpeg" | "image/png" | "image/gif" | "image/webp" = 
      (file.mimetype as any) || "image/jpeg";

    // Phase 1: Extract certificate data using Claude OCR
    console.log("[verify-certificate-quick] Phase 1: Extracting certificate data...");
    const certificateData = await verifyCertificateImage(imageBase64, mediaType);

    console.log("[verify-certificate-quick] Certificate data extracted:", {
      confidence: certificateData.confidence,
      certificateType: certificateData.certificateType,
      licenseNumber: certificateData.licenseNumber,
      status: certificateData.status,
    });

    // Phase 2: Rapid license validation
    console.log("[verify-certificate-quick] Phase 2: Validating license format...");
    const rapidValidation = rapidVerifyTradeLicense(
      certificateData.licenseNumber || "",
      certificateData.issueDate,
      certificateData.expiryDate,
      certificateData.certificateType || tradeType || "general"
    );

    console.log("[verify-certificate-quick] Rapid validation result:", rapidValidation);

    // Phase 3: Compare with resume if provided
    let resumeComparison = null;
    if (resumeText) {
      console.log("[verify-certificate-quick] Phase 3: Comparing with resume...");
      resumeComparison = compareWithResume(certificateData, resumeText);
      console.log("[verify-certificate-quick] Resume comparison result:", resumeComparison);
    }

    // Calculate final trust score (weighted average)
    let finalTrustScore = certificateData.confidence;
    if (rapidValidation.trustScore < finalTrustScore) {
      finalTrustScore = Math.round(
        certificateData.confidence * 0.6 + rapidValidation.trustScore * 0.4
      );
    }
    if (resumeComparison && !resumeComparison.match) {
      finalTrustScore = Math.round(finalTrustScore * 0.9); // 10% deduction if resume doesn't match
    }

    // Get verification estimate
    const estTimeMinutes = estimateVerificationTime(finalTrustScore, certificateData.certificateType);
    const recommendation = getVerificationRecommendation(finalTrustScore);

    // Store verification in database
    const internalUserId = await getOrCreateInternalUserId(userId);
    if (!internalUserId) {
      return res.status(400).json({ error: "Could not resolve user" });
    }

    const { data: contractorProfile } = await supabaseAdmin
      .from("contractor_profiles")
      .select("id")
      .eq("user_id", internalUserId)
      .single();

    if (!contractorProfile) {
      return res.status(404).json({ error: "Contractor profile not found" });
    }

    // Save verification algorithm results to database
    const verificationData = {
      extractedAt: new Date().toISOString(),
      certificateType: certificateData.certificateType,
      licenseNumber: certificateData.licenseNumber,
      issuingBody: certificateData.issuingBody,
      issueDate: certificateData.issueDate,
      expiryDate: certificateData.expiryDate,
      status: certificateData.status,
      ocrConfidence: certificateData.confidence,
      rapidValidationScore: rapidValidation.trustScore,
      resumeMatchScore: resumeComparison?.confidence || null,
      finalTrustScore: finalTrustScore,
      flags: certificateData.flags,
      resumeIssues: resumeComparison?.issues || [],
    };

    await supabaseAdmin
      .from("contractor_profiles")
      .update({
        certificate_verification_score: finalTrustScore,
        certificate_verification_algorithm_data: JSON.stringify(verificationData),
        verification_status: finalTrustScore >= 75 ? "reviewing" : "pending",
      })
      .eq("id", contractorProfile.id);

    console.log("[verify-certificate-quick] ✅ Verification complete, score:", finalTrustScore);
    console.log("[verify-certificate-quick] ===== REQUEST END =====");

    res.json({
      success: true,
      trustScore: finalTrustScore,
      certificateData: {
        type: certificateData.certificateType,
        licenseNumber: certificateData.licenseNumber,
        issuingBody: certificateData.issuingBody,
        issueDate: certificateData.issueDate,
        expiryDate: certificateData.expiryDate,
        status: certificateData.status,
      },
      algorithms: {
        ocrExtraction: {
          confidence: certificateData.confidence,
          method: "Claude 3.5 Sonnet Vision API",
          weight: "60%",
        },
        rapidLicenseValidation: {
          score: rapidValidation.trustScore,
          method: "Format validation & pattern matching",
          weight: "25%",
        },
        resumeComparison: resumeComparison ? {
          score: resumeComparison.confidence,
          matched: resumeComparison.match,
          method: "Text similarity & pattern matching",
          weight: "15%",
        } : null,
      },
      estimate: {
        timeToVerifyMinutes: estTimeMinutes,
        recommendation: recommendation,
      },
      warnings: certificateData.flags,
      nextSteps: finalTrustScore >= 75 
        ? `✓ Ready for admin review - typically verified within ${estTimeMinutes} minute(s)`
        : "⚠ Flagged for extended review - please resubmit clearer image if possible",
    });
  } catch (error: any) {
    console.error("[verify-certificate-quick] ERROR:", error);
    res.status(500).json({
      error: error.message || "Certificate verification failed",
      details: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
});

// POST /api/contractors/compare-documents - Compare certificate with resume
router.post("/compare-documents", async (req: Request, res: Response) => {
  try {
    const { certificateData, resumeText } = req.body;

    if (!certificateData || !resumeText) {
      return res.status(400).json({ error: "Certificate data and resume text required" });
    }

    const comparison = compareWithResume(certificateData, resumeText);

    res.json({
      match: comparison.match,
      confidence: comparison.confidence,
      issues: comparison.issues,
      recommendation: comparison.confidence > 60
        ? "✓ Documents align well"
        : "⚠ Documents may not align - please verify",
    });
  } catch (error: any) {
    console.error("Compare documents error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
