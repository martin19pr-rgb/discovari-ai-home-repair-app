import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../services/supabaseAdmin';

const router = Router();

type ClerkAuth = {
  userId?: string;
  sessionId?: string;
  orgId?: string;
  isAuthenticated?: boolean;
};

router.get('/me', async (req: Request, res: Response) => {
  try {
    const auth = (req as any).auth as ClerkAuth | undefined;
    const clerkUserId = auth?.userId;

    if (!clerkUserId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    let { data: user, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('clerk_user_id', clerkUserId)
      .single();

    if (error && (error as any).code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to fetch user' });
    }

    if (!user) {
      try {
        const { clerkClient } = await import('@clerk/express');
        const clerkUser = await clerkClient.users.getUser(clerkUserId);

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        const phone = clerkUser.phoneNumbers?.[0]?.phoneNumber;
        const firstName = clerkUser.firstName || '';
        const lastName = clerkUser.lastName || '';
        const name = `${firstName} ${lastName}`.trim() || null;

        const metadata: any = clerkUser.publicMetadata || clerkUser.unsafeMetadata || {};
        const role = metadata?.role || 'homeowner';

        const created = await supabaseAdmin
          .from('users')
          .insert({
            clerk_user_id: clerkUserId,
            email: email || null,
            name,
            phone: phone || null,
            role,
          })
          .select('*')
          .single();

        if (created.error) {
          return res.status(500).json({ error: 'Failed to provision user' });
        }

        user = created.data;
      } catch {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    let contractorProfile: any = null;
    if (user.role === 'contractor') {
      const { data: profile } = await supabaseAdmin
        .from('contractor_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      contractorProfile = profile || null;
    }

    return res.json({ user, contractor_profile: contractorProfile });
  } catch (err) {
    console.error('GET /api/users/me error:', err);
    return res.status(500).json({ error: 'Failed to load user' });
  }
});

export default router;
