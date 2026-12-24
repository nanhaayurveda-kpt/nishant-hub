// Downloads all chapters from Firestore into .chapters/ before a build
const fs = require("fs");

const BASE =
  "https://firestore.googleapis.com/v1/projects/nishant-186d1/databases/(default)/documents/chapters";

async function main() {
  const chapters = [];
  let pageToken = "";
  do {
    const res = await fetch(`${BASE}?pageSize=100&pageToken=${pageToken}`);
    if (!res.ok) {
      throw new Error(`Download failed: ${res.status}`);
    }
    const data = await res.json();
    for (const d of data.documents || []) {
      const f = d.fields;
      chapters.push({
        title: f.title.stringValue,
        slug: f.slug.stringValue,
        subject: f.subject.stringValue,
        content: f.content.stringValue,
      });
    }
    pageToken = data.nextPageToken || "";
  } while (pageToken);

  if (chapters.length === 0) {
    throw new Error("No chapters found");
  }
  fs.rmSync(".chapters", { recursive: true, force: true });
  fs.mkdirSync(".chapters");
  for (const c of chapters) {
    fs.writeFileSync(`.chapters/${c.slug}.json`, JSON.stringify(c));
  }
  console.log("fetched", chapters.length);
}

main();
