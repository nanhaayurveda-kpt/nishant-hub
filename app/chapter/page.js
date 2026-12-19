"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getCategoryPath } from "../../lib/categories";

const API = "/server/nishant_api";

// Added inside every chapter page: mobile viewport, links open in a new tab
const HEAD_EXTRA =
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank"><style>body{max-width:46rem!important;margin-left:auto!important;margin-right:auto!important;padding-left:1rem!important;padding-right:1rem!important}p,li{line-height:1.9!important}</style>';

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

// Tries up to 3 times; a 404 means the chapter really does not exist
async function fetchChapter(slug) {
  let lastError = new Error("failed");
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(
        `${API}/chapter?slug=${encodeURIComponent(slug)}`,
      );
      if (res.status === 404) {
        return { missing: true };
      }
      if (res.ok) {
        return { chapter: await res.json() };
      }
    } catch (e) {
      lastError = e;
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  throw lastError;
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
    fetchChapter(slug)
      .then((result) => {
        if (result.missing) {
          setStatus("missing");
          return;
        }
        setChapter(result.chapter);
        setStatus("ready");
        document.title = `${result.chapter.title} — निशांत सॉफ्टवेयर्स`;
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
            `${window.location.origin}${API}/chapter?slug=${encodeURIComponent(slug)}`,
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

function CommentBox({ slug }) {
  const [comments, setComments] = useState([]);
  const [user, setUser] = useState(null);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${API}/comments?slug=${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((d) => setComments(d.comments || []))
      .catch(() => {});
    fetch(`${API}/me`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d))
      .catch(() => {});
  }, [slug]);

  function goLogin() {
    const next = window.location.pathname + window.location.search;
    window.location.href = `/login.html?next=${encodeURIComponent(next)}`;
  }

  async function handleSend() {
    if (!text.trim()) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(
        `${API}/comments?slug=${encodeURIComponent(slug)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text }),
        },
      );
      if (res.ok) {
        setText("");
        setMessage("Sent. It will show after approval.");
      } else if (res.status === 401) {
        setUser(null);
        setMessage("Please login again.");
      } else {
        const data = await res.json();
        setMessage(data.error || "Something went wrong");
      }
    } catch (e) {
      setMessage("Network problem");
    }
    setBusy(false);
  }

  return (
    <section className="mt-8 px-2">
      <h2 className="mb-3 text-lg font-bold">Comments</h2>
      <ul className="mb-6 space-y-3">
        {comments.map((c, i) => (
          <li key={i} className="rounded border border-gray-200 px-4 py-2">
            <p className="text-sm font-semibold text-gray-700">{c.name}</p>
            <p className="whitespace-pre-wrap text-gray-800">{c.text}</p>
          </li>
        ))}
        {comments.length === 0 && (
          <li className="text-gray-500">No comments yet</li>
        )}
      </ul>
      {user ? (
        <div>
          <p className="mb-2 text-sm text-gray-600">
            Commenting as {user.name}
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            rows={4}
            className="mb-3 w-full rounded border border-gray-300 px-3 py-2"
          />
          <button
            onClick={handleSend}
            disabled={busy}
            className="rounded bg-blue-700 px-5 py-2 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Sending..." : "Send"}
          </button>
        </div>
      ) : (
        <button
          onClick={goLogin}
          className="rounded bg-blue-700 px-5 py-2 font-semibold text-white"
        >
          Login with Google to comment
        </button>
      )}
      {message && (
        <p className="mt-3 font-semibold text-green-700">{message}</p>
      )}
    </section>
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
