const express = require('express');
const router = express.Router();
const { supabase } = require('../supabase');

function isMissingTable(error) {
  const message = error?.message || '';
  return error?.code === '42P01' || /relation .* does not exist/i.test(message);
}

async function countFrom(table, filter) {
  let query = supabase.from(table).select('id', { count: 'exact', head: true });
  if (filter) {
    Object.entries(filter).forEach(([key, value]) => {
      query = query.eq(key, value);
    });
  }
  const { count, error } = await query;
  if (error) return { error };
  return { count: count || 0 };
}

// GET /api/users/count
router.get('/count', async (req, res) => {
  try {
    let totalUsers;
    let contractors;

    // Prefer users table (if present)
    const usersResult = await countFrom('users');
    if (!usersResult.error) {
      totalUsers = usersResult.count;
      const contractorsResult = await countFrom('users', { role: 'contractor' });
      contractors = contractorsResult.error ? 0 : contractorsResult.count;
    } else if (!isMissingTable(usersResult.error)) {
      return res.status(500).json({ error: 'Failed to fetch user count' });
    }

    // Fallback to profiles table
    if (totalUsers === undefined) {
      const profilesResult = await countFrom('profiles');
      if (profilesResult.error && !isMissingTable(profilesResult.error)) {
        return res.status(500).json({ error: 'Failed to fetch user count' });
      }
      totalUsers = profilesResult.error ? 0 : profilesResult.count;

      const contractorsResult = await countFrom('profiles', { role: 'contractor' });
      if (!contractorsResult.error) {
        contractors = contractorsResult.count;
      }
    }

    // Final fallback for contractors: contractors table
    if (contractors === undefined) {
      const contractorsResult = await countFrom('contractors');
      if (contractorsResult.error && !isMissingTable(contractorsResult.error)) {
        return res.status(500).json({ error: 'Failed to fetch contractor count' });
      }
      contractors = contractorsResult.error ? 0 : contractorsResult.count;
    }

    return res.json({ total_users: totalUsers || 0, contractors: contractors || 0 });
  } catch (err) {
    console.error('User count error:', err);
    return res.status(500).json({ error: 'Failed to fetch user count' });
  }
});

module.exports = router;
