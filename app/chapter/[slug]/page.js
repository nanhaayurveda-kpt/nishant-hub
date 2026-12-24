import fs from "node:fs";
import path from "node:path";
import ChapterReader from "../../../components/ChapterReader";

const BACKUP_DIR = path.join(process.cwd(), ".chapters");

// Only the slugs found in .chapters/ are built
export const dynamicParams = false;

function readChapter(slug) {
  const file = path.join(BACKUP_DIR, `${slug}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function generateStaticParams() {
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((name) => name.endsWith(".json"))
    .map((name) => ({ slug: name.slice(0, -".json".length) }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  return { title: `${readChapter(slug).title} — निशांत सॉफ्टवेयर्स` };
}

export default async function Page({ params }) {
  const { slug } = await params;
  return <ChapterReader chapter={readChapter(slug)} />;
}
