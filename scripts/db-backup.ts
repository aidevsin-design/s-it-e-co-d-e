// scripts/db-backup.ts
import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..");
const BACKUP_DIR = path.join(ROOT, "data", "backups");

function main() {
  const TS = new Date().toISOString().replace(/[:.]/g, "-");
  const DEST = path.join(BACKUP_DIR, `backup-${TS}`);
  fs.mkdirSync(DEST, { recursive: true });
  const pglite = path.join(ROOT, ".data", "pglite");
  if (fs.existsSync(pglite)) {
    const dest = path.join(DEST, "pglite");
    fs.cpSync(pglite, dest, { recursive: true });
    console.log("PGlite backed up to", dest);
  }
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    const dumpFile = path.join(DEST, "postgres.dump");
    try {
      execSync(`pg_dump "${dbUrl}" -Fc -f "${dumpFile}"`, { stdio: "inherit" });
      console.log("PostgreSQL dumped to", dumpFile);
    } catch (e) {
      console.error("pg_dump failed:", e);
      process.exitCode = 1;
    }
  } else {
    console.log("DATABASE_URL not set; skipping PostgreSQL dump");
  }
  fs.writeFileSync(path.join(DEST, "meta.json"), JSON.stringify({ created: new Date().toISOString(), node: process.version }, null, 2));
  console.log("Backup complete:", DEST);
}

main();
