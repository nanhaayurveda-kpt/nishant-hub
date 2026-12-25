"use client";

// Shows the built list first, then the latest titles from Firestore
import { useEffect, useState } from "react";
import { findCategory } from "../lib/categories";
import { listChapterMeta } from "../lib/store";

let request;

function loadOnce() {
  request = request || listChapterMeta();
  return request;
}

// Slugs end with a 14-digit date-time stamp; newest first
function stampOf(slug) {
  const match = slug.match(/(\d{14})$/);
  return match ? match[1] : "0";
}

export default function LiveList({ initial, leafIds, limit, showCategory, heading, emptyText }) {
  const [live, setLive] = useState(null);

  useEffect(() => {
    loadOnce()
      .then((list) => list.length && setLive(list))
      .catch(() => {});
  }, []);

  // Chapters added after the last deploy have no static page yet
  const built = new Set(initial.map((c) => c.slug));
  let items = initial;
  if (live) {
    items = live
      .filter((c) => !leafIds || leafIds.includes(c.subject))
      .sort((a, b) => stampOf(b.slug).localeCompare(stampOf(a.slug)));
  }
  items = items.slice(0, limit);

  if (items.length === 0) {
    return emptyText ? <p className="text-gray-600">{emptyText}</p> : null;
  }

  return (
    <section className={heading ? "mt-12" : ""}>
      {heading && (
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-2xl font-bold text-gray-900">{heading.label}</h2>
          <a href={`/category/${heading.id}.html`} className="text-sm text-blue-700 underline">
            सभी देखें
          </a>
        </div>
      )}
      <ul className="space-y-3">
        {items.map((c) => (
          <li key={c.slug} className="rounded border border-gray-200 px-4 py-3">
            <a
              href={built.has(c.slug) ? `/chapter/${c.slug}.html` : `/chapter.html?slug=${c.slug}`}
              className="text-lg font-semibold text-blue-700 hover:underline"
            >
              {c.title}
            </a>
            {showCategory && (
              <p className="text-sm text-gray-500">{findCategory(c.subject)?.label}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
