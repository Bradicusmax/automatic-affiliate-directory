import { Setup } from "./setup";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { supabase } from "./integrations/supabase/client";
import { PublicWidget } from "./public";
import App from "./directory/app";
import { getState } from "./directory/session";
import "./directory/style.scoped.css";
function Start() {
  const [session, change] = useState(undefined),
    [data, set] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => change(s));
    return () => subscription.unsubscribe();
  }, []);
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    let valid = true;
    getState()
      .then((r) => r.json())
      .then((result) => {
        if (valid) {
          if (result?.id === uid) set(result);
          else fail("Apply both SQL migrations in filename order and reload.");
        }
      })
      .catch(() => fail("Cannot load directory. Reload to retry."));
    return () => {
      valid = false;
    };
  }, [uid]);
  if (uid && data?.id === uid)
    return (
      <div className="aad-directory">
        <App
          key={uid}
          data={data}
          initialSection={
            new URLSearchParams(location.search).get("section") || "Products"
          }
        />
      </div>
    );
  return (
    <main
      style={{
        maxWidth: 420,
        margin: "10vh auto",
        padding: 24,
        color: "#201d42",
        font: "16px/1.5 system-ui",
      }}
    >
      <h1>Automatic Affiliate Directory</h1>
      {!supabase ? (
        <Setup />
      ) : session === undefined || uid ? (
        <p>{error || "Loading…"}</p>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            wait(true);
            fail("");
            const f = new FormData(e.currentTarget);
            try {
              const { error } = await supabase.auth.signInWithPassword({
                email: f.get("email"),
                password: f.get("password"),
              });
              if (error)
                fail(
                  "Sign-in failed. Check your details or contact your administrator.",
                );
            } finally {
              wait(false);
            }
          }}
        >
          {["email", "password"].map((type) => (
            <label key={type}>
              {type === "email" ? "Email" : "Password"}
              <input
                required
                type={type}
                name={type}
                autoComplete={
                  type === "email" ? "username" : "current-password"
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: 12,
                  margin: "4px 0 15px",
                  font: "inherit",
                  border: "1px solid #acabc4",
                  borderRadius: 8,
                }}
              />
            </label>
          ))}
          <button
            disabled={busy}
            style={{
              background: "#5744d9",
              color: "white",
              font: "inherit",
              padding: 12,
              border: 0,
              borderRadius: 8,
              width: "100%",
            }}
          >
            Sign in
          </button>
          <p role="alert">{error}</p>
        </form>
      )}
    </main>
  );
}
const wid = location.pathname.match(/^\/w\/([a-f0-9-]{36})\/?$/i)?.[1];
createRoot(document.querySelector("#root")).render(
  wid ? <PublicWidget wid={wid} /> : <Start />,
);
