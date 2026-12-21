
const { MongoClient } = require("mongodb");

// Load local environment variables first.
// Vercel provides production variables automatically.
if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({
    path: ".env.local",
    override: false
  });
}

// Apply public DNS only for local development.
if (
  process.env.NODE_ENV !== "production" &&
  process.env.MONGODB_USE_PUBLIC_DNS === "true"
) {
  const dns = require("node:dns");

  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

let clientPromise = null;
let cachedUri = null;

function getClient() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing");
  }

  if (!process.env.MONGODB_DB) {
    throw new Error("MONGODB_DB is missing");
  }

  if (!clientPromise || cachedUri !== uri) {
    cachedUri = uri;

    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 30000,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      retryWrites: true
    });

    clientPromise = client.connect().catch((error) => {
      clientPromise = null;
      cachedUri = null;
      throw error;
    });
  }

  return clientPromise;
}

async function getDatabase() {
  const client = await getClient();
  return client.db(process.env.MONGODB_DB);
}

module.exports = { getDatabase };
