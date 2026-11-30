import path from "node:path";

export function sqliteFileUrl(): string {
  const configured = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  if (!configured.startsWith("file:")) {
    throw new Error("DATABASE_URL must be a file: URL");
  }

  let pathname = configured.slice("file:".length);
  if (pathname.startsWith("//")) {
    pathname = pathname.replace(/^\/\/[^/]*/, "");
  }

  const absolute = path.isAbsolute(pathname) ? pathname : path.resolve(process.cwd(), pathname);
  return `file:${absolute}`;
}
