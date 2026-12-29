import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { connect, client, records, users } from "./db.js";
import { recordSchema } from "./policy.js";
try {
  await connect();
  const path = new URL("../../shared/content.json", import.meta.url);
  const data = JSON.parse(readFileSync(path, "utf8"));
  for (const entry of data) {
    const record = recordSchema.parse(entry);
    await records.updateOne(
      { id: record.id },
      {
        $setOnInsert: {
          ...record,
          state: entry.verification === "needs-review" ? "review" : "published",
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );
  }
  const email = process.env.ADMIN_EMAIL?.toLowerCase(),
    password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 14)
      throw Error("ADMIN_PASSWORD must be at least 14 characters");
    await users.updateOne(
      { email },
      {
        $setOnInsert: {
          email,
          passwordHash: await bcrypt.hash(password, 12),
          role: "super-admin",
          active: true,
        },
      },
      { upsert: true },
    );
  }
  console.log(
    "Seed completed:",
    data.length,
    "records (existing records preserved)",
  );
} finally {
  await client.close();
}
