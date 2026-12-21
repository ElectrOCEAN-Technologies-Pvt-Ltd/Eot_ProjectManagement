const { getDatabase } = require('../lib/mongodb');
const { requireUser, safeMember, apiError } = require('../lib/auth');
const COLLECTIONS = ['projects','members','tasks','sprints','timeLogs','activities','ecrs','ecns'];
module.exports = async (req, res) => {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  try {
    const user = await requireUser(req,res); if (!user) return;
    const db = await getDatabase();
    const data = {};
    await Promise.all(COLLECTIONS.map(async name => {
      // Viewers see only assigned tasks; Admin, Manager and Member can view all tasks.
      // Mutation permissions remain enforced in api/changes.js.
      const query = name === 'tasks' && user.accessLevel === 'Viewer'
        ? { assigneeId: user.id }
        : {};
      const records = await db.collection(name).find(query, {projection:{_id:0}}).toArray();
      data[name] = name === 'members' ? records.map(safeMember) : records;
    }));
    res.status(200).json({data});
  } catch(e) { return apiError(res,e); }
};
