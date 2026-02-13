import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
dotenv.config();

import { clerkMiddleware } from "@clerk/express";

import authRoutes from "./routes/auth";
import aiRoutes from "./routes/ai";
import aiEnhancedRoutes from "./routes/aiEnhanced";
import contractorRoutes from "./routes/contractors";
import bookingRoutes from "./routes/bookings";
import paymentRoutes from "./routes/payments";
import userRoutes from "./routes/users";
import contactRoutes from "./routes/contact";
import warrantyInsuranceRoutes from "./routes/warranty-insurance";
import chatRoutes from "./routes/chat";
import { startAllCronJobs, stopAllCronJobs } from "./services/cronJobService";
import { supabaseAdmin } from "./services/supabaseAdmin";
import {
  getDatabaseStatus,
  verifyDatabaseSchema,
} from "./services/databaseSetupService";

const app = express();
const PORT = process.env.PORT || 5001;

// Security
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "https:"],
      },
    },
  }),
);
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "10mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// Health check - before Clerk middleware
app.get("/health", (req, res) => res.json({ status: "ok", contractors: 0 }));

// Test Supabase connection - before Clerk middleware (no auth required)
app.get("/test-supabase", async (req, res) => {
  try {
    console.log("[test-supabase] 🔍 Testing Supabase connection...");

    // Test basic connectivity with contractor_profiles table (which should exist after migrations)
    const { data, error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("count()", { count: "exact" })
      .limit(1);

    if (error?.code === "PGRST205") {
      // Table doesn't exist yet - but connection is working
      console.log(
        "[test-supabase] ℹ️ Connection OK but tables not migrated yet",
      );
      return res.status(200).json({
        success: true,
        connected: true,
        message:
          "Supabase connection successful! ✅ But migrations not yet applied.",
        nextStep: "Run migrations in Supabase SQL editor",
        tablesCreated: false,
      });
    }

    if (error) {
      console.error("[test-supabase] ❌ Supabase error:", error);
      return res.status(500).json({
        success: false,
        connected: false,
        error: error.message,
        details: error,
      });
    }

    console.log(
      "[test-supabase] ✅ Supabase connection successful! Tables exist.",
    );

    res.json({
      success: true,
      connected: true,
      message: "Supabase connection working! ✅ All systems ready.",
      tablesCreated: true,
      recordCount: data?.[0]?.count ?? 0,
    });
  } catch (error: any) {
    console.error("[test-supabase] ❌ Unexpected error:", error);
    res.status(500).json({
      success: false,
      connected: false,
      error: error?.message || "Unknown error",
    });
  }
});

// Database setup endpoint - check schema status
app.get("/api/db-status", async (req, res) => {
  try {
    console.log("[db-status] 🔍 Checking database schema...");
    const status = await getDatabaseStatus();
    console.log("[db-status] Status:", status);
    res.json(status);
  } catch (error: any) {
    console.error("[db-status] ❌ Error:", error);
    res.status(500).json({
      error: "Failed to check database status",
      message: error?.message,
    });
  }
});

// Database setup endpoint - verify schema
app.get("/api/db-verify", async (req, res) => {
  try {
    console.log("[db-verify] 🔍 Verifying database schema...");
    const results = await verifyDatabaseSchema();
    const allExist = Object.values(results).every((exists) => exists);
    console.log("[db-verify] Results:", results);
    res.json({
      verified: allExist,
      tables: results,
      message: allExist
        ? "✅ All required tables exist"
        : "⚠️ Some tables are missing - you need to run migrations in Supabase",
      nextSteps: !allExist
        ? [
            "1. Go to Supabase Dashboard",
            "2. Select your project",
            "3. Go to SQL Editor",
            "4. Create new query",
            "5. Paste contents of: backend/db/migrations.sql",
            "6. Click 'Run' button",
            "7. Refresh this page to verify",
          ]
        : [],
    });
  } catch (error: any) {
    console.error("[db-verify] ❌ Error:", error);
    res.status(500).json({
      error: "Failed to verify database schema",
      message: error?.message,
    });
  }
});

// Clerk auth context on req.auth
app.use(clerkMiddleware());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/ai-process", aiRoutes); // Also mount at /api/ai-process for convenience
app.use("/api/v1/workflow", aiEnhancedRoutes); // Enhanced AI workflow & reasoning
app.use("/api/v1/diagnose", aiEnhancedRoutes); // Enhanced diagnosis with reasoning
app.use("/api/v1", aiEnhancedRoutes); // Emergency alerts
app.use("/api/contractors", contractorRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/users", userRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api", warrantyInsuranceRoutes); // Warranty and Insurance routes
app.use("/api/chat", chatRoutes); // Chat and messaging routes

// Error handling
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  },
);

// Start scheduled jobs
const server = app.listen(PORT, () => {
  console.log(`Backend live on port ${PORT}`);
  console.log("Initializing predictive maintenance systems...");
  startAllCronJobs();
});

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("SIGTERM signal received: closing HTTP server");
  stopAllCronJobs();
  server.close(() => {
    console.log("HTTP server closed");
  });
});

process.on("SIGINT", () => {
  console.log("SIGINT signal received: closing HTTP server");
  stopAllCronJobs();
  server.close(() => {
    console.log("HTTP server closed");
    process.exit(0);
  });
});
