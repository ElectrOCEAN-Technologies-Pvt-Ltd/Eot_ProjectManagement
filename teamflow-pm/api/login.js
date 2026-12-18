const jwt = require('jsonwebtoken');
const { getDatabase } = require('../lib/mongodb');
const { secret, sessionCookie, safeMember, apiError, bcrypt } = require('../lib/auth');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error:'Method not allowed' });
  try {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) return res.status(400).json({ error:'Username/password required' });
    const db = await getDatabase();
    const member = await db.collection('members').findOne({ username: username.trim().toLowerCase() });
    // Supports only hash-based credentials, never plaintext comparison.
    const valid = member?.passwordHash && await bcrypt.compare(password, member.passwordHash);
    if (!valid) return res.status(401).json({ error:'Invalid username or password' });
    const token = jwt.sign({ userId: member.id }, secret(), { algorithm:'HS256', expiresIn:'8h' });
    res.setHeader('Set-Cookie', sessionCookie(token));
    return res.status(200).json({ member: safeMember(member) });
  } catch (err) { return apiError(res, err); }
};
