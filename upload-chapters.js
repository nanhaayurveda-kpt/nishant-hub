// Uploads chapters-backup.json to Firestore using the Firebase CLI login
const fs = require("fs");
const os = require("os");
const path = require("path");

const PROJECT = "nishant-186d1";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/chapters`;

async function main() {
  const configPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
  const token = JSON.parse(fs.readFileSync(configPath, "utf8")).tokens.access_token;
  const chapters = JSON.parse(fs.readFileSync("chapters-backup.json", "utf8"));
  let done = 0;

  for (let i = 0; i < chapters.length; i++) {
    const c = chapters[i];
    const res = await fetch(`${BASE}/${encodeURIComponent(c.slug)}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        fields: {
          title: { stringValue: c.title },
          slug: { stringValue: c.slug },
          subject: { stringValue: c.subject },
          content: { stringValue: c.content },
          order: { integerValue: String(i + 1) },
        },
      }),
    });
    if (!res.ok) {
      console.error("Failed:", c.slug, res.status, await res.text());
      process.exit(1);
    }
    done++;
    if (done % 20 === 0) console.log("uploaded", done);
  }
  console.log("Done:", done, "of", chapters.length);
}

main();
