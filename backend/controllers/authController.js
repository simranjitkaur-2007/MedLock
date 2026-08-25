const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const supabase = require('../config/supabase');
function getRoleFromId(uniqueId) {
  if (uniqueId.startsWith('PAT-')) return 'patient';
  if (uniqueId.startsWith('HSP-')) return 'hospital';
  if (uniqueId.startsWith('INS-')) return 'insurer';
  return null;
}
async function generateUniqueId(prefix) {
  let id, exists;
  do {
    const suffix = Math.floor(100000 + Math.random() * 900000); 
    id = `${prefix}-${suffix}`;
    const { data } = await supabase.from('users').select('unique_id').eq('unique_id', id).single();
    exists = !!data;
  } while (exists);
  return id;
}
async function login(req, res) {
  try {
    const { uniqueId, password } = req.body;
    if (!uniqueId || !password) {
      return res.status(400).json({ error: 'Please provide both ID and password.' });
    }
    const role = getRoleFromId(uniqueId);
    if (!role) {
      return res.status(400).json({ error: 'Invalid ID format. Must start with PAT-, HSP-, or INS-' });
    }
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('unique_id', uniqueId)
      .single();
    if (error) {
      console.error('Supabase login lookup error:', error);
      const message =
        process.env.NODE_ENV === 'development'
          ? (error.message || 'Supabase request failed')
          : 'Database unavailable';
      return res.status(503).json({ error: message });
    }
    if (!user) {
      return res.status(401).json({ error: 'User not found. Check your ID.' });
    }
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    const token = jwt.sign(
      { uniqueId: user.unique_id, role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({
      token,
      role,
      name: user.name,
      uniqueId: user.unique_id
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
}
async function seedDemo(req, res) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not available in production.' });
  }
  try {
    const hash = await bcrypt.hash('demo123', 12);
    const demoUsers = [
      { unique_id: 'HSP-000001', role: 'hospital', password_hash: hash, name: 'AIIMS Delhi', registration_number: 'REG-001', supported_insurers: ['INS-000001'] },
      { unique_id: 'INS-000001', role: 'insurer', password_hash: hash, name: 'StarHealth Insurance' },
      { unique_id: 'PAT-000001', role: 'patient', password_hash: hash, name: 'Rahul Kumar', age: 32, insurance_policy_id: 'POLICY-12345', insurer_unique_id: 'INS-000001' },
    ];
    for (const user of demoUsers) {
      const { error } = await supabase.from('users').upsert(user, { onConflict: 'unique_id' });
      if (error) {
        console.error('Supabase seed-demo upsert error:', error);
        throw new Error(error.message || 'Failed to seed demo users');
      }
    }
    res.json({
      success: true,
      message: 'Demo accounts created. Password for all: demo123',
      accounts: demoUsers.map(u => ({ id: u.unique_id, name: u.name, role: u.role }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
module.exports = { login, seedDemo, generateUniqueId };