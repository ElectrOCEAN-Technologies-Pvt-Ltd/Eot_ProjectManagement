const jwt = require('jsonwebtoken');
const { parse, serialize } = require('cookie');
const { getDatabase } = require('./mongodb');
const bcrypt = require('bcryptjs');
function secret() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('Set JWT_SECRET to a long random value');
  return process.env.JWT_SECRET;
}
function sessionCookie(token, maxAge = 8 * 3600) {
  return serialize('teamflow_session', token, { httpOnly:true, sameSite:'strict', secure:process.env.NODE_ENV === 'production', path:'/', maxAge });
}
function safeMember(member) {
  if (!member) return null;
  const { _id, password, passwordHash, ...safe } = member;
  return safe;
}
async function requireUser(req, res) {
  let id;
  try {
    const cookies = parse(req.headers.cookie || '');
    const token = cookies.teamflow_session;
    id = jwt.verify(token, secret(), { algorithms:['HS256'] }).userId;
  } catch (_) { res.status(401).json({ error:'Sign in required' }); return null; }
  const db = await getDatabase();
  const user = await db.collection('members').findOne({ id });
  if (!user) { res.status(401).json({ error:'Account is no longer active' }); return null; }
  return user;
}
function apiError(res, err) {
  console.error(err);
  return res.status(500).json({ error:'Server error' });
}
module.exports = { secret, sessionCookie, safeMember, requireUser, apiError, bcrypt };
