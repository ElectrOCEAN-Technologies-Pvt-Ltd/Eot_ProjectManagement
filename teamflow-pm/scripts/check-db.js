require('dotenv').config({path:'.env.local'});
const {getDatabase} = require('../lib/mongodb');
getDatabase().then(async db => {await db.command({ping:1});console.log('MongoDB connected:',db.databaseName);console.log((await db.listCollections().toArray()).map(x=>x.name));process.exit(0);}).catch(e=>{console.error(e.message);process.exit(1);});
