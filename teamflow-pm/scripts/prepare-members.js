// For migrations previously done with an older script: remove legacy plaintext credentials
// and only fill missing password hashes from the matching local migration source.
require('dotenv').config({path:'.env.local'});
const {getDatabase}=require('../lib/mongodb');
const fs=require('fs'),path=require('path'),bcrypt=require('bcryptjs');
async function main(){
  const data=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/teamflow-db.json'),'utf8').replace(/^\uFEFF/,''));
  const db=await getDatabase();
  const sample=new Map((data.members||[]).map(m=>[m.id,m]));
  let updated=0;
  for (const member of await db.collection('members').find({}).toArray()) {
    const orig=sample.get(member.id);
    const set={};
    const unset={};
    if(!member.passwordHash && (member.password||orig?.password)) set.passwordHash=await bcrypt.hash(member.password||orig.password,12);
    if(member.password !== undefined) unset.password='';
    if(Object.keys(set).length || Object.keys(unset).length) {
      const update={};if(Object.keys(set).length) update.$set=set;if(Object.keys(unset).length) update.$unset=unset;
      await db.collection('members').updateOne({id:member.id},update);updated++;
    }
  }
  console.log(`${updated} member credentials secured.`);
  process.exit(0);
}
main().catch(e=>{console.error(e);process.exit(1)});
