if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({ path: ".env.local" });
}
const dns = require("node:dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);
const { MongoClient } = require("mongodb");

let clientPromise;

function getClient() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!clientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });

    clientPromise = client.connect().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }

  return clientPromise;
}

async function getDatabase() {
  const client = await getClient();
  return client.db(process.env.MONGODB_DB || "projectManagement");
}

module.exports = { getDatabase };
