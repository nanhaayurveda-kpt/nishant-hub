"use client";

// Site visitor count stored in Firestore, counted once per browser session
import { useEffect, useState } from "react";
import { doc, getDoc, increment, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";

export default function ViewCounter() {
  const [count, setCount] = useState(null);

  useEffect(() => {
    const ref = doc(db, "views", "site");

    async function load() {
      if (sessionStorage.getItem("viewCounted") !== "yes") {
        sessionStorage.setItem("viewCounted", "yes");
        await setDoc(ref, { count: increment(1) }, { merge: true });
      }
      const snap = await getDoc(ref);
      if (snap.exists()) {
        setCount(snap.data().count);
      }
    }

    load().catch(() => {});
  }, []);

  if (typeof count !== "number") {
    return null;
  }

  return (
    <p className="mb-3 text-base font-bold text-yellow-300">
      👁 {count.toLocaleString("en-IN")} Visitors
    </p>
  );
}
