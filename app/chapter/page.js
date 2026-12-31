"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import CommentBox from "../../components/CommentBox";
import { useSearchParams } from "next/navigation";
import { getCategoryPath } from "../../lib/categories";
import { getChapter, REST } from "../../lib/store";


// Added inside every chapter page: mobile viewport, links open in a new tab
const HEAD_EXTRA =
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>body{max-width:46rem!important;margin-left:auto!important;margin-right:auto!important;padding-left:1rem!important;padding-right:1rem!important}p,li{line-height:1.9!important}body{overflow-wrap:break-word!important}table{display:block!important;max-width:100%!important;overflow-x:auto!important}a,:not(pre)>code{overflow-wrap:anywhere!important;white-space:normal!important}img,video,svg{max-width:100%!important;height:auto!important}pre{max-width:100%!important;overflow-x:auto!important}table,th,td{min-width:0!important}th,td{white-space:normal!important;padding:6px 8px!important}</style>';

// Added at the end of every chapter page: tells the parent how tall the page is
const HEIGHT_SCRIPT =
  "<script>(function(){var last=0;function send(){var h=document.documentElement.scrollHeight;if(h!==last){last=h;parent.postMessage({type:'chapter-height',height:h},'*');}}window.addEventListener('load',send);window.addEventListener('resize',send);if(window.ResizeObserver){new ResizeObserver(send).observe(document.body);}setTimeout(send,300);setTimeout(send,1200);})();<\/script>";

function isHtml(text) {
  return text.trim().startsWith("<");
}

function buildDocument(content) {
  let doc = content;
  if (!/<html[\s>]/i.test(doc)) {
    doc = `<!DOCTYPE html><html lang="hi"><head></head><body>${doc}</body></html>`;
  }
  if (/<head[^>]*>/i.test(doc)) {
    doc = doc.replace(/<head[^>]*>/i, (m) => m + HEAD_EXTRA);
  } else {
    doc = doc.replace(
      /<html[^>]*>/i,
      (m) => m + "<head>" + HEAD_EXTRA + "</head>",
    );
  }
  if (/<\/body>/i.test(doc)) {
    doc = doc.replace(/<\/body>/i, HEIGHT_SCRIPT + "</body>");
  } else {
    doc = doc + HEIGHT_SCRIPT;
  }
  return doc;
}

function ChapterView() {
  const params = useSearchParams();
  const slug = params.get("slug") || "";
  const [chapter, setChapter] = useState(null);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [frameHeight, setFrameHeight] = useState(600);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!slug) {
      setStatus("missing");
      return;
    }
    setStatus("loading");
    getChapter(slug)
      .then((found) => {
        if (!found) {
          setStatus("missing");
          return;
        }
        setChapter(found);
        setStatus("ready");
        document.title = `${found.title} — निशांत सॉफ्टवेयर्स`;
      })
      .catch(() => setStatus("error"));
  }, [slug, attempt]);

  useEffect(() => {
    function onMessage(e) {
      const frame = frameRef.current;
      if (!frame || e.source !== frame.contentWindow) {
        return;
      }
      if (e.data && e.data.type === "chapter-height") {
        const h = Number(e.data.height);
        if (h > 0) {
          setFrameHeight(Math.ceil(h));
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (status === "loading") {
    return (
      <p className="px-6 py-20 text-center text-gray-500">लोड हो रहा है...</p>
    );
  }

  if (status === "error") {
    return (
      <div className="px-6 py-20 text-center text-gray-700">
        <p className="mb-4">चैप्टर लोड नहीं हुआ।</p>
        <button
          onClick={() => setAttempt(attempt + 1)}
          className="rounded bg-blue-700 px-5 py-2 font-semibold text-white"
        >
          फिर कोशिश करें
        </button>
      </div>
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

  const path = getCategoryPath(chapter.subject);

  return (
    <main className="mx-auto max-w-5xl px-3 py-6">
      <p className="mb-3 px-2 text-sm text-gray-500">
        <a href="/" className="text-blue-700 underline">
          होम
        </a>
        {path.map((p) => (
          <span key={p.id}> › {p.label}</span>
        ))}
      </p>
      <a
        href={`/dashboard.html?slug=${encodeURIComponent(slug)}`}
        className="ml-4 text-blue-700 underline"
      >
        Edit
      </a>
      <button
        onClick={() => {
          navigator.clipboard.writeText(
            `${REST}/chapters/${encodeURIComponent(slug)}`,
          );
          alert("लिंक कॉपी हो गया");
        }}
        className="ml-4 text-blue-700 underline"
      >
        पढ़ाने का लिंक कॉपी करें
      </button>

      {isHtml(chapter.content) ? (
        <iframe
          ref={frameRef}
          title={chapter.title}
          srcDoc={buildDocument(chapter.content)}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          style={{ width: "100%", height: frameHeight, border: 0 }}
        />
      ) : (
        <article className="whitespace-pre-wrap px-2 leading-8 text-gray-800">
          <h1 className="mb-4 text-3xl font-bold text-gray-900">
            {chapter.title}
          </h1>
          {chapter.content}
        </article>
      )}

      <CommentBox slug={slug} />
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
