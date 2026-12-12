import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || "ahrefs_analyzer";

declare global {
  // eslint-disable-next-line no-var
  var __mongoPromise: Promise<MongoClient> | undefined;
}

function clientPromise(): Promise<MongoClient> {
  if (!uri) throw new Error("Missing MONGODB_URI in .env.local");
  // Reuse a pool within the same warm Next.js/Vercel Node.js process.
  if (!globalThis.__mongoPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
    globalThis.__mongoPromise = client.connect().catch((err) => {
      globalThis.__mongoPromise = undefined;
      throw err;
    });
  }
  return globalThis.__mongoPromise;
}

export async function getDb(): Promise<Db> {
  const client = await clientPromise();
  return client.db(dbName);
}
