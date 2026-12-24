// Server-only: reads chapters from backup/ at build time
import fs from "node:fs";
import path from "node:path";

const BACKUP_DIR = path.join(process.cwd(), ".chapters");

// Slugs end with a 14-digit date-time stamp; newest first
function stampOf(slug) {
  const match = slug.match(/(\d{14})$/);
  return match ? match[1] : "0";
}

export function listChapters() {
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const file = path.join(BACKUP_DIR, name);
      const { title, slug, subject } = JSON.parse(
        fs.readFileSync(file, "utf8"),
      );
      return { title, slug, subject };
    })
    .sort((a, b) => stampOf(b.slug).localeCompare(stampOf(a.slug)));
}
