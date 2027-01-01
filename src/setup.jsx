import React from "react";
export function Setup() {
  return (
    <section>
      <h2>Set up your installation</h2>
      <ol>
        <li>
          Create a dedicated Supabase project. Disable public signups and create
          your user under Authentication.
        </li>
        <li>
          Run both SQL files in filename order from supabase/migrations in the new project’s SQL
          editor.
        </li>
        <li>
          Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local
          or the hosting build environment. Never paste service credentials into
          the browser.
        </li>
        <li>
          Restart the dev server or redeploy, then sign in. Optional AI setup is
          in the README.
        </li>
      </ol>
    </section>
  );
}
