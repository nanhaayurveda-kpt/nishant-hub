"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  findCategory,
  getCategoryPath,
  getLeafIds,
} from "../../lib/categories";

const API = "/server/nishant_api";

// Slugs end with a 14-digit date-time stamp; newest first
function stampOf(slug) {
  const match = slug.match(/(\d{14})$/);
  return match ? match[1] : "0";
}

function CategoryView() {
  const params = useSearchParams();
  const id = params.get("c") || "";
  const category = findCategory(id);
  const [chapters, setChapters] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    fetch(`${API}/chapters`)
      .then((res) => res.json())
      .then((data) => {
        setChapters(data.chapters || []);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, []);

  if (!category) {
    return (
      <p className="px-6 py-20 text-center text-gray-700">
        यह श्रेणी नहीं मिली।{" "}
        <a href="/" className="text-blue-700 underline">
          मुख्य पन्ने पर जाएँ
        </a>
      </p>
    );
  }

  const path = getCategoryPath(id);
  const leafIds = getLeafIds(id);
  const items = chapters
    .filter((c) => leafIds.includes(c.subject))
    .sort((a, b) => stampOf(b.slug).localeCompare(stampOf(a.slug)));

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="mb-2 text-sm text-gray-500">
        <a href="/" className="text-blue-700 underline">
          होम
        </a>
        {path.map((p) => (
          <span key={p.id}> › {p.label}</span>
        ))}
      </p>
      <h1 className="mb-2 text-3xl font-bold text-gray-900">
        {category.label}
      </h1>
      {category.note && <p className="mb-4 text-gray-600">{category.note}</p>}

      {category.children && (
        <div className="mb-6 flex flex-wrap gap-2">
          {category.children.map((child) => (
            <a
              key={child.id}
              href={`/category.html?c=${encodeURIComponent(child.id)}`}
              className="rounded-full bg-blue-100 px-4 py-1 text-sm font-semibold text-blue-700"
            >
              {child.label}
            </a>
          ))}
        </div>
      )}

      {status === "loading" && (
        <p className="text-gray-500">लोड हो रहा है...</p>
      )}
      {status === "error" && <p className="text-red-600">सूची लोड नहीं हुई</p>}
      {status === "ready" && items.length === 0 && (
        <p className="text-gray-600">इस श्रेणी में चैप्टर जल्द आ रहे हैं।</p>
      )}

      <ul className="space-y-3">
        {items.map((c) => (
          <li key={c.slug} className="rounded border border-gray-200 px-4 py-3">
            <a
              href={`/chapter.html?slug=${encodeURIComponent(c.slug)}`}
              className="text-lg font-semibold text-blue-700 hover:underline"
            >
              {c.title}
            </a>
            {category.children && (
              <p className="text-sm text-gray-500">
                {findCategory(c.subject) ? findCategory(c.subject).label : ""}
              </p>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}

export default function CategoryPage() {
  return (
    <Suspense
      fallback={<p className="px-6 py-20 text-center">लोड हो रहा है...</p>}
    >
      <CategoryView />
    </Suspense>
  );
}
