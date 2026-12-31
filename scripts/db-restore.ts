// scripts/db-restore.ts
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..");
const BACKUP_DIR = path.join(ROOT, "data", "backups");

function main() {
  const name = process.argv[2];
  if (!name) {
    console.error("Usage: npm run db:restore -- <backup-folder-name>");
    if (fs.existsSync(BACKUP_DIR)) {
      console.log("Available backups:");
      for (const f of fs.readdirSync(BACKUP_DIR)) console.log("  " + f);
    }
    process.exit(1);
  }
  const src = path.join(BACKUP_DIR, name);
  if (!fs.existsSync(src)) {
    console.error("Backup not found:", src);
    process.exit(1);
  }
  const pgliteSrc = path.join(src, "pglite");
  const pgliteDst = path.join(ROOT, ".data", "pglite");
  if (fs.existsSync(pgliteSrc)) {
    if (fs.existsSync(pgliteDst)) fs.rmSync(pgliteDst, { recursive: true, force: true });
    fs.cpSync(pgliteSrc, pgliteDst, { recursive: true });
    console.log("PGlite restored");
  }
  const dumpFile = path.join(src, "postgres.dump");
  const dbUrl = process.env.DATABASE_URL;
  if (fs.existsSync(dumpFile) && dbUrl) {
    try {
      execSync(`pg_restore -d "${dbUrl}" --clean --if-exists "${dumpFile}"`, { stdio: "inherit" });
      console.log("PostgreSQL restored");
    } catch (e) {
      console.error("pg_restore failed:", e);
      process.exitCode = 1;
    }
  }
  console.log("Restore complete from", src);
}

main();
