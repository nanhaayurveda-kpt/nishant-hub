"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db, googleProvider, ADMIN_EMAIL } from "../lib/firebase";

// Apps Script web app that emails the admin about a new comment
const NOTIFY_URL =
  "https://script.google.com/macros/s/AKfycbzF-L0db76uyK4JnKzZSqOdRDDgE7XMAojlTG5yvyMUmUAu6RoqFXRlIt-2_iUWUo9p/exec";

export default function CommentBox({ slug }) {
  const [comments, setComments] = useState([]);
  const [user, setUser] = useState(null);
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const isAdmin = user?.email === ADMIN_EMAIL;

  // Track login state
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  // Admin sees all comments, others see only approved ones
  useEffect(() => {
    const filters = [where("page", "==", slug)];
    if (!isAdmin) {
      filters.push(where("approved", "==", true));
    }
    return onSnapshot(
      query(collection(db, "comments"), ...filters),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort(
          (a, b) => (a.createdAt?.seconds || 0) - (b.createdAt?.seconds || 0),
        );
        setComments(list);
      },
      (e) => setMessage("कमेंट लोड नहीं हो सके: " + e.code),
    );
  }, [slug, isAdmin]);

  async function handleLogin() {
    setMessage("");
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      setMessage("लॉगिन नहीं हो सका: " + e.code);
    }
  }

  async function handleSend() {
    if (!text.trim()) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await addDoc(collection(db, "comments"), {
        page: slug,
        name: (user.displayName || "पाठक").slice(0, 100),
        text: text.trim(),
        uid: user.uid,
        approved: false,
        createdAt: serverTimestamp(),
      });
      // A failed email must not fail the comment
      fetch(NOTIFY_URL, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        body: JSON.stringify({
          page: slug,
          name: user.displayName || "Reader",
          text: text.trim(),
        }),
      }).catch(() => {});
      setText("");
      setMessage("भेज दिया। एप्रूवल के बाद दिखेगा।");
    } catch (e) {
      setMessage("कमेंट नहीं भेजा जा सका");
    }
    setBusy(false);
  }

  async function handleApprove(id) {
    try {
      await updateDoc(doc(db, "comments", id), { approved: true });
    } catch (e) {
      setMessage("एप्रूव नहीं हो सका");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("यह कमेंट डिलीट करें?")) {
      return;
    }
    try {
      await deleteDoc(doc(db, "comments", id));
    } catch (e) {
      setMessage("डिलीट नहीं हो सका");
    }
  }

  return (
    <section className="mt-8 px-2">
      <h2 className="mb-3 text-lg font-bold">कमेंट</h2>
      <ul className="mb-6 space-y-3">
        {comments.map((c) => (
          <li key={c.id} className="rounded border border-gray-200 px-4 py-2">
            <p className="text-sm font-semibold text-gray-700">{c.name}</p>
            <p className="whitespace-pre-wrap text-gray-800">{c.text}</p>
            {isAdmin && (
              <div className="mt-2 flex gap-4 text-sm underline">
                {!c.approved && (
                  <button
                    onClick={() => handleApprove(c.id)}
                    className="text-green-700"
                  >
                    एप्रूव
                  </button>
                )}
                <button
                  onClick={() => handleDelete(c.id)}
                  className="text-red-700"
                >
                  डिलीट
                </button>
              </div>
            )}
          </li>
        ))}
        {comments.length === 0 && (
          <li className="text-gray-500">अभी कोई कमेंट नहीं</li>
        )}
      </ul>
      {user ? (
        <div>
          <p className="mb-2 text-sm text-gray-600">
            {user.email}{" "}
            <button onClick={() => signOut(auth)} className="underline">
              लॉगआउट
            </button>
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            rows={4}
            className="mb-3 w-full rounded border border-gray-300 px-3 py-2"
          />
          <button
            onClick={handleSend}
            disabled={busy}
            className="rounded bg-blue-700 px-5 py-2 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "भेज रहे हैं..." : "भेजें"}
          </button>
        </div>
      ) : (
        <button
          onClick={handleLogin}
          className="rounded bg-blue-700 px-5 py-2 font-semibold text-white"
        >
          कमेंट के लिए Google से लॉगिन करें
        </button>
      )}
      {message && (
        <p className="mt-3 font-semibold text-green-700">{message}</p>
      )}
    </section>
  );
}
