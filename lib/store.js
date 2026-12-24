// Chapter reads and writes in Firestore
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export const REST =
  "https://firestore.googleapis.com/v1/projects/nishant-186d1/databases/(default)/documents";

// Lists title, slug and subject only, without downloading the page content
export async function listChapterMeta() {
  const res = await fetch(`${REST}:runQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "chapters" }],
        select: {
          fields: [{ fieldPath: "title" }, { fieldPath: "slug" }, { fieldPath: "subject" }],
        },
      },
    }),
  });
  if (!res.ok) {
    throw new Error("List failed");
  }
  const rows = await res.json();
  return rows
    .filter((r) => r.document)
    .map((r) => ({
      title: r.document.fields.title.stringValue,
      slug: r.document.fields.slug.stringValue,
      subject: r.document.fields.subject.stringValue,
    }));
}

export async function getChapter(slug) {
  const snap = await getDoc(doc(db, "chapters", slug));
  return snap.exists() ? snap.data() : null;
}

export function addChapter(chapter) {
  return setDoc(doc(db, "chapters", chapter.slug), chapter);
}

export function changeChapter(slug, fields) {
  return updateDoc(doc(db, "chapters", slug), fields);
}

export function removeChapter(slug) {
  return deleteDoc(doc(db, "chapters", slug));
}
