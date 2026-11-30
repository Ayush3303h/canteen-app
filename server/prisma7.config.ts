import "dotenv/config";
import { defineConfig } from "prisma/config";
import { sqliteFileUrl } from "./src/lib/databaseUrl";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: sqliteFileUrl(),
  },
});
