"use client";

import { useEffect, useRef, useState } from "react";
import Sanscript from "@indic-transliteration/sanscript";
import { findCategory, getChapterOptions } from "../../lib/categories";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider, ADMIN_EMAIL } from "../../lib/firebase";
import {
  addChapter,
  changeChapter,
  getChapter,
  listChapterMeta,
  removeChapter,
} from "../../lib/store";

const CLOUD_NAME = "dwtvzrmz1";
const UPLOAD_PRESET = "ayurveda";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const options = getChapterOptions();
const defaultSubject = "misc";

const emptyForm = { title: "", subject: defaultSubject, content: "" };

const PREVIEW_HEAD =
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><base target="_blank">';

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

function buildPreview(content) {
  let doc = content;
  if (!/<html[\s>]/i.test(doc)) {
    doc = `<!DOCTYPE html><html lang="hi"><head></head><body>${doc}</body></html>`;
  }
  if (/<head[^>]*>/i.test(doc)) {
    return doc.replace(/<head[^>]*>/i, (m) => m + PREVIEW_HEAD);
  }
  return doc.replace(
    /<html[^>]*>/i,
    (m) => m + "<head>" + PREVIEW_HEAD + "</head>",
  );
}

export default function DashboardPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [chapters, setChapters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingSlug, setEditingSlug] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const imageInputRef = useRef(null);

  async function loadChapters() {
    try {
      setChapters(await listChapterMeta());
    } catch (e) {
      setMessage("सूची लोड नहीं हुई");
    }
  }

  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        const ok = user?.email === ADMIN_EMAIL;
        setLoggedIn(ok);
        if (ok) {
          loadChapters();
        } else if (user) {
          setMessage("इस खाते को अनुमति नहीं है");
          signOut(auth);
        }
      }),
    [],
  );

  // Opens the chapter named in the URL once the admin is logged in
  useEffect(() => {
    if (!loggedIn) {
      return;
    }
    const slug = new URLSearchParams(window.location.search).get("slug");
    if (slug) {
      handleEdit(slug);
    }
  }, [loggedIn]);
  async function handleLogin() {
    setMessage("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      setMessage("लॉगिन नहीं हो सका: " + e.code);
    }
  }

  function handleLogout() {
    signOut(auth);
  }

  function updateField(name, value) {
    setForm({ ...form, [name]: value });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingSlug("");
  }

  // Reads a chosen .html file into the big box
  function handleHtmlFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, content: String(reader.result) }));
    };
    reader.readAsText(file);
  }

  // Uploads a picture to Cloudinary and shows its link to copy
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
    setImageUrl("");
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
        setImageUrl(result.secure_url);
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

  async function copyImageUrl() {
    try {
      await navigator.clipboard.writeText(imageUrl);
      setMessage("तस्वीर का लिंक कॉपी हो गया");
    } catch (e) {
      setMessage("कॉपी नहीं हुआ, लिंक को हाथ से चुनकर कॉपी करो");
    }
  }

  async function handleSave() {
    setMessage("");
    if (!form.title.trim() || !form.content.trim()) {
      setMessage("शीर्षक और पन्ना दोनों भरो");
      return;
    }
    setBusy(true);
    try {
      const fields = { title: form.title, subject: form.subject, content: form.content };
      if (editingSlug) {
        await changeChapter(editingSlug, fields);
        setMessage("चैप्टर बदल गया");
      } else {
        const slug = makeSlug(form.title);
        await addChapter({ ...fields, slug });
        setMessage(`चैप्टर जुड़ गया: chapter.html?slug=${slug}`);
      }
      resetForm();
      loadChapters();
    } catch (e) {
      setMessage("सेव नहीं हुआ: " + (e.code || e.message));
    }
    setBusy(false);
  }

  async function handleEdit(slug) {
    setMessage("");
    const data = await getChapter(slug).catch(() => null);
    if (!data) {
      setMessage("चैप्टर लोड नहीं हुआ");
      return;
    }
    setForm({
      title: data.title,
      subject: findCategory(data.subject) ? data.subject : defaultSubject,
      content: data.content,
    });
    setEditingSlug(slug);
    window.scrollTo(0, 0);
  }

  async function handleDelete(slug) {
    if (!window.confirm(`"${slug}" हटाना है?`)) {
      return;
    }
    try {
      await removeChapter(slug);
      setMessage("चैप्टर हट गया");
      if (editingSlug === slug) {
        resetForm();
      }
      loadChapters();
    } catch (e) {
      setMessage("हटाने में गड़बड़ हुई");
    }
  }

  if (!loggedIn) {
    return (
      <main className="mx-auto max-w-sm px-6 py-20">
        <h1 className="mb-6 text-2xl font-bold">डैशबोर्ड लॉगिन</h1>
        <button
          onClick={handleLogin}
          className="w-full rounded bg-blue-700 px-4 py-2 font-semibold text-white"
        >
          Google से लॉगिन
        </button>
        {message && <p className="mt-4 text-red-600">{message}</p>}
      </main>
    );
  }

  const sizeKb = Math.round(new Blob([form.content]).size / 1024);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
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

      <div className="mb-4 rounded border border-gray-200 bg-gray-50 p-3 text-sm">
        <p className="mb-2 font-semibold text-gray-700">
          तस्वीर का लिंक चाहिए?
        </p>
        <button
          onClick={() => imageInputRef.current && imageInputRef.current.click()}
          disabled={uploading}
          className="rounded border border-gray-300 bg-white px-3 py-1 font-semibold disabled:opacity-50"
        >
          {uploading ? "अपलोड हो रहा है..." : "तस्वीर चुनो"}
        </button>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageFile}
        />
        {imageUrl && (
          <div className="mt-2 flex gap-2">
            <input
              readOnly
              value={imageUrl}
              onFocus={(e) => e.target.select()}
              className="w-full rounded border border-gray-300 bg-white px-2 py-1"
            />
            <button
              onClick={copyImageUrl}
              className="rounded bg-blue-700 px-3 py-1 font-semibold text-white"
            >
              कॉपी
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold text-gray-700">
              तैयार पन्ना (HTML) चिपकाओ
            </span>
            <span className="text-gray-500">{sizeKb} KB</span>
          </div>
          <textarea
            value={form.content}
            onChange={(e) => updateField("content", e.target.value)}
            placeholder="यहाँ HTML पन्ना चिपकाओ"
            rows={24}
            className="mb-3 w-full rounded border border-gray-300 px-3 py-2 font-mono text-xs"
          />
          <label className="block text-sm text-gray-700">
            या .html फ़ाइल चुनो:{" "}
            <input type="file" accept=".html,.htm" onChange={handleHtmlFile} />
          </label>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold text-gray-700">प्रिव्यू</p>
          <iframe
            title="प्रिव्यू"
            srcDoc={buildPreview(form.content)}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
            className="w-full rounded border border-gray-200 bg-white"
            style={{ height: 560 }}
          />
        </div>
      </div>

      <div className="mb-4 mt-4 flex gap-3">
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
