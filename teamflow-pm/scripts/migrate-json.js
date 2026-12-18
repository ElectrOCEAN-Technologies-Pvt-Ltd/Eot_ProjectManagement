// Inserts only missing records and never overwrites existing MongoDB data.
require('dotenv').config({path:'.env.local'});
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const {getDatabase} = require('../lib/mongodb');
const COLLECTIONS = ['projects','members','tasks','sprints','timeLogs','activities','ecrs','ecns'];
async function run() {
  const pathToData = path.resolve(__dirname,'../data/teamflow-db.json');
  const data = JSON.parse(fs.readFileSync(pathToData,'utf8').replace(/^\uFEFF/,''));
  const db = await getDatabase();
  console.log('Database:',db.databaseName);
  for (const name of COLLECTIONS) {
    let inserted = 0, skipped = 0;
    for (const record of data[name] || []) {
      if (!record.id) throw new Error(`${name} has a record without id`);
      const doc = {...record};
      if (name === 'members') {
        if (doc.password) doc.passwordHash = await bcrypt.hash(doc.password,12);
        delete doc.password;
        if (!doc.passwordHash) { console.warn('Skipping member without password:',doc.id); skipped++; continue; }
      }
      const r = await db.collection(name).updateOne({id:doc.id},{$setOnInsert:doc},{upsert:true});
      if (r.upsertedCount) inserted++; else skipped++;
    }
    await db.collection(name).createIndex({id:1},{unique:true});
    if(name==='members') await db.collection(name).createIndex({username:1},{unique:true});
    console.log(`${name}: ${inserted} inserted, ${skipped} already existing/skipped`);
  }
  const admins = await db.collection('members').countDocuments({accessLevel:'Admin'});
  if (!admins) console.warn('WARNING: No Admin in members. Assign one member Admin in Atlas before using member management.');
  console.log('Migration done. Existing records have not been overwritten.');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
