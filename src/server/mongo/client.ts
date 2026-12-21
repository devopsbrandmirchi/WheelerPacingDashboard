import "server-only";
import { MongoClient, type Db } from "mongodb";

/** Cached client so dev hot-reloads and serverless invocations reuse one connection pool. */
const globalForMongo = globalThis as unknown as { __wheelerMongoClient?: Promise<MongoClient> };

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (server-side environment variable).");

  globalForMongo.__wheelerMongoClient ??= new MongoClient(uri).connect();
  const client = await globalForMongo.__wheelerMongoClient;
  return client.db(process.env.MONGODB_DB || "wheeler_pacing");
}
