"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Youtube from "@tiptap/extension-youtube";
import Image from "@tiptap/extension-image";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import Sanscript from "@indic-transliteration/sanscript";
import "katex/dist/katex.min.css";
import { findCategory, getChapterOptions } from "../../lib/categories";

const API = "/server/nishant_api";

const CLOUD_NAME = "dwtvzrmz1";
const UPLOAD_PRESET = "ayurveda";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const options = getChapterOptions();
const defaultSubject = "misc";

const emptyForm = { title: "", subject: defaultSubject, content: "" };

const previewComponents = {
  h2: ({ children }) => (
    <h2 className="mt-8 text-2xl font-bold text-blue-700">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-6 text-xl font-bold text-gray-900">{children}</h3>
  ),
  ul: ({ children }) => (
    <ul className="list-disc space-y-1 pl-6">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal space-y-1 pl-6">{children}</ol>
  ),
};

function isHtml(text) {
  return text.trim().startsWith("<");
}

function pad(n) {
  return String(n).padStart(2, "0");
}

// Title in Hindi -> roman letters + date-time, like hamaramorcha.com
function makeSlug(title) {
  let roman = Sanscript.t(title, "devanagari", "itrans", {
    preferred_alternates: { itrans: { A: "aa", I: "ii", U: "uu" } },
  });
  roman = roman
    .toLowerCase()
    .replace(/j~n/g, "jny")
    .replace(/rri/g, "ri")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
  const d = new Date();
  const stamp =
    String(d.getFullYear()) +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds());
  return roman ? `${roman}-${stamp}` : `ch-${stamp}`;
}

function categoryLabel(id) {
  const found = findCategory(id);
  return found ? found.label : id;
}

export default function DashboardPage() {
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [chapters, setChapters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingSlug, setEditingSlug] = useState("");
  const [mode, setMode] = useState("rich");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imageInputRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false },
      }),
      Youtube.configure({ nocookie: true }),
      Image,
    ],
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "rich-content min-h-72 rounded-b border border-gray-300 p-4 focus:outline-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      setForm((prev) => ({ ...prev, content: ed.getHTML() }));
    },
  });

  async function loadChapters() {
    try {
      const res = await fetch(`${API}/chapters`);
      const data = await res.json();
      setChapters(data.chapters || []);
    } catch (e) {
      setMessage("सूची लोड नहीं हुई");
    }
  }

  async function checkPassword(pw) {
    const res = await fetch(`${API}/admin/login`, {
      method: "POST",
      headers: { "x-admin-password": pw },
    });
    return res.ok;
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("adminPw");
    if (saved) {
      checkPassword(saved).then((ok) => {
        if (ok) {
          setPassword(saved);
          setLoggedIn(true);
          loadChapters();
        }
      });
    }
  }, []);

  async function handleLogin() {
    setMessage("");
    const ok = await checkPassword(password);
    if (ok) {
      sessionStorage.setItem("adminPw", password);
      setLoggedIn(true);
      loadChapters();
    } else {
      setMessage("पासवर्ड ग़लत है");
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("adminPw");
    setPassword("");
    setLoggedIn(false);
  }

  function updateField(name, value) {
    setForm({ ...form, [name]: value });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingSlug("");
    setMode("rich");
    if (editor) {
      editor.commands.clearContent();
    }
  }

  function changeMode(next) {
    if (editingSlug || next === mode) {
      return;
    }
    setMode(next);
    setForm((prev) => ({ ...prev, content: "" }));
    if (editor) {
      editor.commands.clearContent();
    }
  }

  function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, content: String(reader.result) }));
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleYoutube() {
    const url = window.prompt("YouTube लिंक चिपकाओ");
    if (url) {
      editor.chain().focus().setYoutubeVideo({ src: url }).run();
    }
  }

  function handleLink() {
    const url = window.prompt("लिंक का पता (हटाने के लिए ख़ाली छोड़ो)");
    if (url === null) {
      return;
    }
    if (url === "") {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url }).run();
  }

  // Uploads the chosen picture to Cloudinary and inserts it at the cursor
  async function handleImageFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    if (!file.type.startsWith("image/")) {
      setMessage("सिर्फ़ तस्वीर की फ़ाइल चुनो");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setMessage("तस्वीर 5 MB से छोटी होनी चाहिए");
      return;
    }
    setMessage("");
    setUploading(true);
    try {
      const data = new FormData();
      data.append("file", file);
      data.append("upload_preset", UPLOAD_PRESET);
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: data },
      );
      const result = await res.json();
      if (res.ok && result.secure_url) {
        editor.chain().focus().setImage({ src: result.secure_url }).run();
      } else {
        const reason =
          result.error && result.error.message ? result.error.message : "";
        setMessage(`तस्वीर अपलोड नहीं हुई. ${reason}`);
      }
    } catch (err) {
      setMessage("तस्वीर अपलोड नहीं हुई (नेटवर्क की गड़बड़)");
    }
    setUploading(false);
  }

  async function sendChapter(isEdit, slug, content) {
    const url = isEdit
      ? `${API}/chapters?slug=${encodeURIComponent(editingSlug)}`
      : `${API}/chapters`;
    return fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password,
      },
      body: JSON.stringify({
        title: form.title,
        slug: slug,
        subject: form.subject,
        content: content,
      }),
    });
  }

  async function handleSave() {
    setMessage("");
    const isEdit = editingSlug !== "";
    const content = mode === "rich" && editor ? editor.getHTML() : form.content;
    const isEmpty =
      mode === "rich" && editor ? editor.isEmpty : form.content.trim() === "";

    if (!form.title || isEmpty) {
      setMessage("शीर्षक और मैटर दोनों भरो");
      return;
    }

    setBusy(true);
    try {
      let slug = isEdit ? editingSlug : makeSlug(form.title);
      let res = await sendChapter(isEdit, slug, content);
      if (!isEdit && res.status === 409) {
        slug = slug + "-" + Math.random().toString(36).slice(2, 5);
        res = await sendChapter(isEdit, slug, content);
      }
      const data = await res.json();
      if (res.ok) {
        setMessage(
          isEdit
            ? "चैप्टर बदल गया"
            : `चैप्टर जुड़ गया: chapter.html?slug=${slug}`,
        );
        resetForm();
        loadChapters();
      } else {
        setMessage(data.error || "कुछ गड़बड़ हुई");
      }
    } catch (e) {
      setMessage("नेटवर्क की गड़बड़");
    }
    setBusy(false);
  }

  async function handleEdit(slug) {
    setMessage("");
    const res = await fetch(`${API}/chapter?slug=${encodeURIComponent(slug)}`);
    const data = await res.json();
    if (!res.ok) {
      setMessage("चैप्टर लोड नहीं हुआ");
      return;
    }
    const html = isHtml(data.content);
    setMode(html ? "rich" : "markdown");
    setForm({
      title: data.title,
      subject: findCategory(data.subject) ? data.subject : defaultSubject,
      content: data.content,
    });
    setEditingSlug(slug);
    if (editor) {
      if (html) {
        editor.commands.setContent(data.content);
      } else {
        editor.commands.clearContent();
      }
    }
    window.scrollTo(0, 0);
  }

  async function handleDelete(slug) {
    if (!window.confirm(`"${slug}" हटाना है?`)) {
      return;
    }
    const res = await fetch(
      `${API}/chapters?slug=${encodeURIComponent(slug)}`,
      {
        method: "DELETE",
        headers: { "x-admin-password": password },
      },
    );
    if (res.ok) {
      setMessage("चैप्टर हट गया");
      if (editingSlug === slug) {
        resetForm();
      }
      loadChapters();
    } else {
      setMessage("हटाने में गड़बड़ हुई");
    }
  }

  const toolButton =
    "rounded border border-gray-300 bg-white px-3 py-1 text-sm font-semibold text-gray-800 hover:bg-gray-100";
  const tabButton = (active) =>
    `rounded px-4 py-2 text-sm font-semibold ${
      active ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-800"
    }`;

  if (!loggedIn) {
    return (
      <main className="mx-auto max-w-sm px-6 py-20">
        <h1 className="mb-6 text-2xl font-bold">डैशबोर्ड लॉगिन</h1>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="पासवर्ड"
          className="mb-4 w-full rounded border border-gray-300 px-3 py-2"
        />
        <button
          onClick={handleLogin}
          className="w-full rounded bg-blue-700 px-4 py-2 font-semibold text-white"
        >
          लॉगिन
        </button>
        {message && <p className="mt-4 text-red-600">{message}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">डैशबोर्ड</h1>
        <button
          onClick={handleLogout}
          className="text-sm text-gray-600 underline"
        >
          लॉगआउट
        </button>
      </div>

      <h2 className="mb-3 text-lg font-bold">
        {editingSlug ? `बदलाव: ${editingSlug}` : "नया चैप्टर"}
      </h2>

      <input
        value={form.title}
        onChange={(e) => updateField("title", e.target.value)}
        placeholder="शीर्षक"
        className="mb-3 w-full rounded border border-gray-300 px-3 py-2"
      />
      <select
        value={form.subject}
        onChange={(e) => updateField("subject", e.target.value)}
        className="mb-4 w-full rounded border border-gray-300 px-3 py-2"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>

      <div className="mb-2 flex items-center gap-2">
        <button
          className={tabButton(mode === "rich")}
          onClick={() => changeMode("rich")}
        >
          सामान्य (Word जैसा)
        </button>
        <button
          className={tabButton(mode === "markdown")}
          onClick={() => changeMode("markdown")}
        >
          Markdown
        </button>
        <span className="text-xs text-gray-500">
          मोड बदलने पर मैटर साफ़ हो जाता है
        </span>
      </div>

      {mode === "rich" && editor && (
        <div className="mb-3">
          <div className="flex flex-wrap gap-2 rounded-t border border-b-0 border-gray-300 bg-gray-50 p-2">
            <button
              className={toolButton}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
            >
              Heading 1
            </button>
            <button
              className={toolButton}
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
            >
              Heading 2
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <b>B</b>
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <i>I</i>
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
            >
              <u>U</u>
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              • Bullets
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              1. Numbered
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
            >
              Quote
            </button>
            <button className={toolButton} onClick={handleLink}>
              Link
            </button>
            <button className={toolButton} onClick={handleYoutube}>
              YouTube
            </button>
            <button
              className={toolButton}
              onClick={() =>
                imageInputRef.current && imageInputRef.current.click()
              }
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Image"}
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageFile}
            />
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().undo().run()}
            >
              Undo
            </button>
            <button
              className={toolButton}
              onClick={() => editor.chain().focus().redo().run()}
            >
              Redo
            </button>
          </div>
          <EditorContent editor={editor} />
        </div>
      )}

      {mode === "markdown" && (
        <div className="mb-3 grid gap-6 md:grid-cols-2">
          <div>
            <textarea
              value={form.content}
              onChange={(e) => updateField("content", e.target.value)}
              placeholder="मैटर (Markdown)"
              rows={20}
              className="mb-3 w-full rounded border border-gray-300 px-3 py-2 font-mono text-sm"
            />
            <label className="block text-sm text-gray-700">
              .md या .txt फ़ाइल से मैटर भरो:{" "}
              <input
                type="file"
                accept=".md,.markdown,.txt"
                onChange={handleFile}
              />
            </label>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-gray-500">प्रिव्यू</p>
            <div className="min-h-64 rounded border border-gray-200 bg-white p-5">
              <article className="space-y-4 leading-8 text-gray-800">
                <ReactMarkdown
                  remarkPlugins={[remarkMath]}
                  rehypePlugins={[rehypeKatex]}
                  components={previewComponents}
                >
                  {form.content}
                </ReactMarkdown>
              </article>
            </div>
          </div>
        </div>
      )}

      <div className="mb-4 flex gap-3">
        <button
          onClick={handleSave}
          disabled={busy || uploading}
          className="rounded bg-blue-700 px-5 py-2 font-semibold text-white disabled:opacity-50"
        >
          {busy ? "सेव हो रहा है..." : "सेव करो"}
        </button>
        {editingSlug && (
          <button onClick={resetForm} className="rounded border px-5 py-2">
            रद्द
          </button>
        )}
      </div>
      {message && (
        <p className="mb-6 font-semibold text-green-700">{message}</p>
      )}

      <h2 className="mb-3 mt-10 text-lg font-bold">मौजूदा चैप्टर</h2>
      <ul className="space-y-2">
        {chapters.map((c) => (
          <li
            key={c.slug}
            className="flex items-center justify-between rounded border border-gray-200 px-4 py-2"
          >
            <span>
              {c.title}{" "}
              <span className="text-sm text-gray-500">
                [{categoryLabel(c.subject)}]
              </span>
            </span>
            <span className="flex gap-3 text-sm">
              <a
                href={`/chapter.html?slug=${encodeURIComponent(c.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-700"
              >
                देखो
              </a>
              <button
                onClick={() => handleEdit(c.slug)}
                className="text-blue-700"
              >
                बदलो
              </button>
              <button
                onClick={() => handleDelete(c.slug)}
                className="text-red-600"
              >
                हटाओ
              </button>
            </span>
          </li>
        ))}
        {chapters.length === 0 && (
          <li className="text-gray-500">कोई चैप्टर नहीं</li>
        )}
      </ul>
    </main>
  );
}
