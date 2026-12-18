// Local one-time setup. Permitted only while the DB contains no Admin account.
require('dotenv').config({path:'.env.local'});
const {getDatabase} = require('../lib/mongodb');
async function main() {
  const username=process.argv[2]?.trim().toLowerCase();
  if(!username || !/^[a-z0-9_]{2,40}$/.test(username)) throw new Error('Usage: node scripts/setup-admin.js <existing_username>');
  const db=await getDatabase(), members=db.collection('members');
  const count=await members.countDocuments({accessLevel:'Admin'});
  if(count) throw new Error('Admin already exists. No account changed.');
  const user=await members.findOne({username});
  if(!user) throw new Error(`Username not found: ${username}`);
  await members.updateOne({id:user.id},{$set:{accessLevel:'Admin'}});
  console.log(`Admin assigned to ${username}. Sign out and sign in again.`);
  process.exit(0);
}
main().catch(e=>{console.error(e.message);process.exit(1)});
