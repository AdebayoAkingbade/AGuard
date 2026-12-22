"use client";

import { LogIn, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { createWebAuthClient } from "../../../features/auth/web-auth-client";

export default function AuthCallbackPage() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const auth = createWebAuthClient();
    auth
      .handleRedirect()
      .then((returnTo) => {
        window.location.replace(returnTo ?? "/overview");
      })
      .catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : "Sign-in failed.");
      });
  }, []);

  async function retrySignIn() {
    setError(null);
    try {
      await createWebAuthClient().login();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Sign-in failed.");
    }
  }

  return (
    <main className="callback-shell">
      <section className="panel callback-panel" aria-labelledby="callback-title">
        <span className="brand-mark">
          <ShieldCheck size={18} aria-hidden="true" />
        </span>
        <h1 id="callback-title">{error ? "Sign-in needs attention" : "Finishing sign-in"}</h1>
        <p>
          {error ??
            "AGuard is verifying your browser session and will return you to your dashboard."}
        </p>
        {error ? (
          <button className="button-primary" type="button" onClick={() => void retrySignIn()}>
            <LogIn size={16} aria-hidden="true" />
            Sign in again
          </button>
        ) : null}
      </section>
    </main>
  );
}
