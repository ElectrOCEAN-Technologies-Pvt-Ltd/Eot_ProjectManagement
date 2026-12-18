
const { MongoClient } = require("mongodb");

// Load local credentials only during local development.
// Vercel provides environment variables automatically.
if (!process.env.MONGODB_URI && process.env.NODE_ENV !== "production") {
  require("dotenv").config({ path: ".env.local" });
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
