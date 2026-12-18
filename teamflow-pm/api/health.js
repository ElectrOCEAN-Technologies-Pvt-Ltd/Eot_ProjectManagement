const { getDatabase } = require('../lib/mongodb');
module.exports = async (req,res) => {
  if (req.method !== 'GET') return res.status(405).json({error:'Method not allowed'});
  try { const db = await getDatabase(); await db.command({ping:1}); res.status(200).json({ok:true,databaseConnected:true}); }
  catch(e) {console.error(e);res.status(503).json({ok:false,databaseConnected:false});}
};
