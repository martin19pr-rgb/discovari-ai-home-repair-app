import { supabaseAdmin } from "./supabaseAdmin";

/**
 * Database Setup Service
 * Handles initial database schema creation and migrations
 */

export const createContractorProfilesTable = async () => {
  try {
    console.log(
      "[DB Setup] 🔨 Creating contractor_profiles table if not exists...",
    );

    const { error } = await supabaseAdmin.rpc("exec", {
      sql: `
        CREATE TABLE IF NOT EXISTS contractor_profiles (
          user_id UUID NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
          name TEXT,
          age INTEGER,
          phone TEXT,
          email TEXT,
          bio TEXT,
          years_of_experience INTEGER DEFAULT 0,
          plumbing_role VARCHAR,
          electrical_role VARCHAR,
          hvac_role VARCHAR,
          roofing_role VARCHAR,
          appliance_role VARCHAR,
          location_city VARCHAR,
          location_state VARCHAR,
          latitude DECIMAL(10, 8),
          longitude DECIMAL(11, 8),
          status VARCHAR DEFAULT 'pending',
          qualifications_verified BOOLEAN DEFAULT false,
          profile_step INTEGER DEFAULT 0,
          headshot_url TEXT,
          verification_documents JSONB,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_contractor_profiles_user_id ON contractor_profiles(user_id);
        CREATE INDEX IF NOT EXISTS idx_contractor_profiles_status ON contractor_profiles(status);
        CREATE INDEX IF NOT EXISTS idx_contractor_profiles_location ON contractor_profiles(latitude, longitude) 
          WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

        ALTER TABLE contractor_profiles ENABLE ROW LEVEL SECURITY;
      `,
    });

    if (error) {
      // Check if it's a "function not found" error - PostgreSQL doesn't have exec RPC
      if (error.message?.includes("function public.exec not found")) {
        console.log(
          "[DB Setup] ℹ️  Using alternative table creation method...",
        );
        return await createTableViaSelect();
      }
      throw error;
    }

    console.log("[DB Setup] ✅ contractor_profiles table created successfully");
    return true;
  } catch (error: any) {
    console.error("[DB Setup] ❌ Error creating table:", error.message);
    throw error;
  }
};

/**
 * Alternative method: Create table by inserting then checking
 */
const createTableViaSelect = async () => {
  try {
    console.log(
      "[DB Setup] 🔨 Creating contractor_profiles table via direct SQL...",
    );

    // Try to insert a test record - if table doesn't exist, we'll get an error
    // But this will at least verify connectivity
    const { error } = await supabaseAdmin
      .from("contractor_profiles")
      .select("user_id")
      .limit(1);

    if (error?.code === "PGRST205") {
      // Table doesn't exist - create it via SQL
      console.log("[DB Setup] ℹ️  Table not found, needs manual creation");
      console.log("[DB Setup] 📋 Please run the SQL migration in Supabase:");
      console.log("[DB Setup] 🔗 Dashboard → SQL Editor → Run migrations.sql");
      return false;
    }

    if (error) {
      console.error("[DB Setup] ❌ Unexpected error:", error);
      return false;
    }

    console.log("[DB Setup] ✅ contractor_profiles table exists!");
    return true;
  } catch (error: any) {
    console.error("[DB Setup] ❌ Error checking table:", error.message);
    return false;
  }
};

/**
 * Check if all required tables exist
 */
export const verifyDatabaseSchema = async () => {
  const requiredTables = [
    "contractor_profiles",
    "contractor_qualifications",
    "bookings",
    "users",
  ];

  console.log("[DB Setup] 🔍 Verifying database schema...");

  const results: Record<string, boolean> = {};

  for (const table of requiredTables) {
    try {
      const { error } = await supabaseAdmin.from(table).select("*").limit(0);

      if (error?.code === "PGRST205") {
        // Table not found
        results[table] = false;
        console.log(`[DB Setup] ❌ Table '${table}' NOT found`);
      } else if (error) {
        console.log(`[DB Setup] ⚠️  Table '${table}' - ${error.message}`);
        results[table] = false;
      } else {
        results[table] = true;
        console.log(`[DB Setup] ✅ Table '${table}' found`);
      }
    } catch (error: any) {
      results[table] = false;
      console.log(`[DB Setup] ❌ Error checking '${table}': ${error.message}`);
    }
  }

  return results;
};

/**
 * Get database setup status
 */
export const getDatabaseStatus = async () => {
  try {
    const schema = await verifyDatabaseSchema();
    const allTablesExist = Object.values(schema).every((exists) => exists);

    return {
      ready: allTablesExist,
      tables: schema,
      message: allTablesExist
        ? "✅ Database ready"
        : "❌ Some tables missing - run migrations",
    };
  } catch (error: any) {
    return {
      ready: false,
      error: error.message,
      message: "❌ Database check failed",
    };
  }
};
