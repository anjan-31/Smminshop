import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { seedDatabase } from "../lib/seedData";

function loadEnvIfPresent() {
  for (const filename of [".env.local", ".env"]) {
    const full = path.join(process.cwd(), filename);
    if (fs.existsSync(full) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(full);
    }
  }
}

async function main() {
  loadEnvIfPresent();
  console.log("Seeding IndSmm database...");
  const result = await seedDatabase();
  console.log("Seed completed successfully:", result);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
