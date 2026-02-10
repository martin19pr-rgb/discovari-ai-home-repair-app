import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../services/supabaseAdmin';

const router = Router();

// Clerk webhook secret for verification
const CLERK_WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET!;

// Verify Clerk webhook signature
function verifyClerkWebhook(req: Request): boolean {
  const svixId = req.headers['svix-id'] as string;
  const svixTimestamp = req.headers['svix-timestamp'] as string;
  const svixSignature = req.headers['svix-signature'] as string;

  if (!svixId || !svixTimestamp || !svixSignature) {
    return false;
  }

  // Note: In production, use svix library to verify signature
  // For now, we'll proceed with basic validation
  return true;
}

router.post('/clerk-webhook', async (req: Request, res: Response) => {
  try {
    if (!verifyClerkWebhook(req)) {
      return res.status(401).json({ error: 'Invalid webhook signature' });
    }

    const { type, data } = req.body;

    switch (type) {
      case 'user.created':
        await handleUserCreated(data);
        break;
      case 'user.updated':
        await handleUserUpdated(data);
        break;
      case 'user.deleted':
        await handleUserDeleted(data);
        break;
      default:
        console.log(`Unhandled webhook type: ${type}`);
    }

    res.status(200).json({ received: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});

async function handleUserCreated(clerkUser: any) {
  const { id, email_addresses, first_name, last_name, phone_numbers, public_metadata, unsafe_metadata } = clerkUser;
  
  const email = email_addresses[0]?.email_address;
  const phone = phone_numbers[0]?.phone_number;
  const name = `${first_name || ''} ${last_name || ''}`.trim();
  const metadata = public_metadata || unsafe_metadata || {};
  const role = metadata?.role || 'homeowner';

  // Insert user into Supabase
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .insert({
      clerk_user_id: id,
      email,
      name,
      phone,
      role
    })
    .select()
    .single();

  if (userError) throw userError;

  // If contractor, create contractor profile
  if (role === 'contractor') {
    const { error: profileError } = await supabaseAdmin
      .from('contractor_profiles')
      .insert({
        user_id: user.id,
        plumbing_role: metadata?.plumbing_role || 'general',
        status: 'available',
        appointment_slots: [],
        latitude: null,
        longitude: null
      });

    if (profileError) throw profileError;
  }

  console.log(`User created: ${email} (${role})`);
}

async function handleUserUpdated(clerkUser: any) {
  const { id, email_addresses, first_name, last_name, phone_numbers, public_metadata } = clerkUser;
  
  const email = email_addresses[0]?.email_address;
  const phone = phone_numbers[0]?.phone_number;
  const name = `${first_name || ''} ${last_name || ''}`.trim();

  const { error } = await supabaseAdmin
    .from('users')
    .update({
      email,
      name,
      phone,
      updated_at: new Date().toISOString()
    })
    .eq('clerk_user_id', id);

  if (error) throw error;

  console.log(`User updated: ${email}`);
}

async function handleUserDeleted(clerkUser: any) {
  const { id } = clerkUser;

  // Delete user (cascade will delete related records)
  const { error } = await supabaseAdmin
    .from('users')
    .delete()
    .eq('clerk_user_id', id);

  if (error) throw error;

  console.log(`User deleted: ${id}`);
}

export default router;
