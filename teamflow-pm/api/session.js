const { requireUser, safeMember, apiError } = require('../lib/auth');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  try { const user = await requireUser(req,res); if (user) res.status(200).json({member:safeMember(user)}); }
  catch(err) { apiError(res,err); }
};
