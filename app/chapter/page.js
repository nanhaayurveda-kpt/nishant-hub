"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const API = "/server/nishant_api";

function isHtml(text) {
  return text.trim().startsWith("<");
}

function ChapterView() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const [chapter, setChapter] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (!slug) {
      setStatus("missing");
      return;
    }
    fetch(`${API}/chapter?slug=${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("not found");
        }
        return res.json();
      })
      .then((data) => {
        setChapter(data);
        setStatus("ready");
      })
      .catch(() => setStatus("missing"));
  }, [slug]);

  if (status === "loading") {
    return (
      <p className="px-6 py-20 text-center text-gray-500">लोड हो रहा है...</p>
    );
  }

  if (status === "missing" || !chapter) {
    return (
      <p className="px-6 py-20 text-center text-gray-700">
        यह चैप्टर नहीं मिला।{" "}
        <a href="/" className="text-blue-700 underline">
          मुख्य पन्ने पर जाएँ
        </a>
      </p>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <a href="/" className="text-sm text-blue-700 underline">
        ← निशांत सॉफ्टवेयर्स
      </a>
      <h1 className="mb-6 mt-4 text-3xl font-bold text-gray-900">
        {chapter.title}
      </h1>
      {isHtml(chapter.content) ? (
        <article
          className="rich-content text-gray-800"
          dangerouslySetInnerHTML={{ __html: chapter.content }}
        />
      ) : (
        <article className="rich-content text-gray-800">
          <ReactMarkdown
            remarkPlugins={[remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {chapter.content}
          </ReactMarkdown>
        </article>
      )}
    </main>
  );
}

export default function ChapterPage() {
  return (
    <Suspense
      fallback={<p className="px-6 py-20 text-center">लोड हो रहा है...</p>}
    >
      <ChapterView />
    </Suspense>
  );
}
