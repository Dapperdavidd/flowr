// Prisma 7 moved connection config out of schema.prisma into this file.
// `dotenv/config` is imported because Prisma 7 no longer auto-loads .env.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Resolved relative to this config file (the backend/ root), so the DB
    // lives at backend/prisma/dev.db — the same path the runtime adapter uses.
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
