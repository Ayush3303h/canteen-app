import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../../generated/prisma/client";
import { sqliteFileUrl } from "./databaseUrl";

const adapter = new PrismaBetterSqlite3({ url: sqliteFileUrl() });

export const prisma = new PrismaClient({ adapter });
