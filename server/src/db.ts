import "dotenv/config";
import { MongoClient, GridFSBucket } from "mongodb";
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI required");
export const client = new MongoClient(uri);
export const db = client.db(process.env.MONGODB_DB || "ife_heritage");
export const media = new GridFSBucket(db, { bucketName: "heritageMedia" });
export const records = db.collection("records"),
  users = db.collection("users"),
  audit = db.collection("audit"),
  submissions = db.collection("submissions");
export async function connect() {
  await client.connect();
  await Promise.all([
    records.createIndex({ id: 1 }, { unique: true }),
    records.createIndex({ state: 1, kind: 1 }),
    users.createIndex({ email: 1 }, { unique: true }),
    submissions.createIndex({ state: 1 }),
    audit.createIndex({ at: -1 }),
  ]);
}
