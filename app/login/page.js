"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.body.appendChild(s);
  });
}

function LoginView() {
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadScript(
      "https://static.zohocdn.com/catalyst/sdk/js/4.6.2/catalystWebSDK.js",
    )
      .then(() => loadScript("/__catalyst/sdk/init.js"))
      .then(() => {
        window.catalyst.auth.signIn("login-box", {
          signin_providers_only: true,
          service_url: next,
        });
      })
      .catch(() => setFailed(true));
  }, [next]);

  return (
    <main className="mx-auto max-w-sm px-6 py-20">
      <h1 className="mb-6 text-2xl font-bold">Login</h1>
      <div id="login-box" />
      {failed && <p className="mt-4 text-red-600">Login could not load.</p>}
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="px-6 py-20 text-center">Loading...</p>}>
      <LoginView />
    </Suspense>
  );
}
