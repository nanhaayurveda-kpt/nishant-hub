"use client";

import { useEffect, useState } from "react";
import { categories, findCategory, getLeafIds } from "../lib/categories";

const API = "/server/nishant_api";

// Slugs end with a 14-digit date-time stamp; newest first
function stampOf(slug) {
  const match = slug.match(/(\d{14})$/);
  return match ? match[1] : "0";
}

function byNewest(a, b) {
  return stampOf(b.slug).localeCompare(stampOf(a.slug));
}

function ChapterCard({ chapter }) {
  const category = findCategory(chapter.subject);
  return (
    <li className="rounded border border-gray-200 px-4 py-3">
      <a
        href={`/chapter.html?slug=${encodeURIComponent(chapter.slug)}`}
        className="text-lg font-semibold text-blue-700 hover:underline"
      >
        {chapter.title}
      </a>
      {category && <p className="text-sm text-gray-500">{category.label}</p>}
    </li>
  );
}

export default function Home() {
  const [chapters, setChapters] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    fetch(`${API}/chapters`)
      .then((res) => res.json())
      .then((data) => {
        setChapters((data.chapters || []).slice().sort(byNewest));
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  const latest = chapters.slice(0, 6);

  return (
    <main className="mx-auto max-w-4xl px-6 py-10 text-gray-800">
      <h1 className="mb-6 text-3xl font-bold text-gray-900">नवीनतम</h1>

      {status === "loading" && (
        <p className="text-gray-500">लोड हो रहा है...</p>
      )}
      {status === "error" && <p className="text-red-600">सूची लोड नहीं हुई</p>}
      {status === "ready" && chapters.length === 0 && (
        <p className="text-gray-600">चैप्टर जल्द आ रहे हैं।</p>
      )}

      <ul className="space-y-3">
        {latest.map((c) => (
          <ChapterCard key={c.slug} chapter={c} />
        ))}
      </ul>

      {categories.map((cat) => {
        const leafIds = getLeafIds(cat.id);
        const items = chapters
          .filter((c) => leafIds.includes(c.subject))
          .slice(0, 4);
        if (items.length === 0) {
          return null;
        }
        return (
          <section key={cat.id} className="mt-12">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{cat.label}</h2>
              <a
                href={`/category.html?c=${encodeURIComponent(cat.id)}`}
                className="text-sm text-blue-700 underline"
              >
                सभी देखें
              </a>
            </div>
            <ul className="space-y-3">
              {items.map((c) => (
                <ChapterCard key={c.slug} chapter={c} />
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
