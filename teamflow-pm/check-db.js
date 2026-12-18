// const dns = require("node:dns");
// dns.setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config({ path: ".env.local" });

const { getDatabase } = require("./lib/mongodb");

async function main() {
  try {
    const db = await getDatabase();

    await db.command({ ping: 1 });

    console.log("MongoDB connected successfully!");
    console.log("Database:", db.databaseName);

    const collections = await db.listCollections().toArray();

    console.log("Collections:");
    collections.forEach((item) => {
      console.log("-", item.name);
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exitCode = 1;
  }
}

main().then(() => process.exit(process.exitCode || 0));
