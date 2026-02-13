/**
 * Update user's public metadata via Clerk Admin API
 */
export async function updateUserMetadata(
  clerkUserId: string,
  metadata: Record<string, any>,
) {
  try {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      throw new Error("CLERK_SECRET_KEY not configured");
    }

    console.log("[clerkAdminService] Updating metadata for user:", clerkUserId, { metadata });

    const response = await fetch(`https://api.clerk.com/v1/users/${clerkUserId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        public_metadata: metadata,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[clerkAdminService] Clerk API error:", errorData);
      return { success: false, error: errorData };
    }

    const user = await response.json();
    console.log("[clerkAdminService] ✅ Metadata updated successfully");
    return { success: true, user };
  } catch (error: any) {
    console.error("[clerkAdminService] Error updating metadata:", error);
    return { success: false, error };
  }
}

/**
 * Get user's metadata via Clerk Admin API
 */
export async function getUserMetadata(clerkUserId: string) {
  try {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      throw new Error("CLERK_SECRET_KEY not configured");
    }

    const response = await fetch(`https://api.clerk.com/v1/users/${clerkUserId}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("[clerkAdminService] Clerk API error:", errorData);
      return { success: false, error: errorData };
    }

    const user = await response.json();
    return { success: true, metadata: user.public_metadata };
  } catch (error: any) {
    console.error("[clerkAdminService] Error fetching metadata:", error);
    return { success: false, error };
  }
}
