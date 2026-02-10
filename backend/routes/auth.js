const express = require('express');
const router = express.Router();
const { supabase } = require('../supabase');

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, role = 'homeowner', name, phone } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name, phone_number: phone, role } },
    });
    if (signUpErr) return res.status(400).json({ error: signUpErr.message });

    const user = signUpData.user;
    if (!user) return res.status(500).json({ error: 'Signup failed' });

    // Create profile
    await supabase.from('profiles').upsert({
      id: user.id,
      full_name: name || null,
      email,
      phone_number: phone || null,
      role,
    });

    // If contractor, create contractor record with defaults
    if (role === 'contractor') {
      await supabase.from('contractors').upsert({
        id: user.id,
        business_name: name || 'Plumber',
        phone_number: phone || '',
        specialties: ['Indoor Plumbing'],
        insurance_verified: false,
        status: 'offline',
        current_location: null,
      });
    }

    return res.status(200).json({ user });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Signup failed' });
  }
});

// POST /api/auth/login (email/password to create a session)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return res.status(401).json({ error: error.message });

    return res.status(200).json({ session: data.session, user: data.user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
