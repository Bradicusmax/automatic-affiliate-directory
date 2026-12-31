import React from "react";
export function Help({ nav }) {
  return (
    <section>
      <h1>Set up your directory</h1>
      <h2>1. Add your products</h2>
      <p>
        Use your own affiliate URLs. Add products individually, paste multiple
        links or import a CSV. Imported products start as drafts. Add the
        official website for the logo. Only run research on public websites you
        are allowed to process.
      </p>
      <p>
        {import.meta.env.VITE_ENABLE_RESEARCH === "true"
          ? "AI suggestions are optional. Check facts before publishing."
          : "AI is disabled. You can enter descriptions manually."}
      </p>
      <button onClick={() => nav("Products")}>Open products</button>
      <h2>2. Choose your audience</h2>
      <p>
        Create workspaces under Settings and assign products. Publish only
        content you intend to share, including personal recommendations. Widgets
        include all published products by default. Use workspace, category, tag
        and individual filters to narrow the selection.
      </p>
      <button onClick={() => nav("Settings")}>Manage workspaces</button>
      <h2>3. Share a widget</h2>
      <p>
        Create and save a widget, include an affiliate disclosure, then preview
        it. Copy the JavaScript or iframe into your site. Changes appear on the
        next page load. Use separate widgets for separate placements.
      </p>
      <button onClick={() => nav("Widgets")}>Build widgets</button>
      <h2>4. Track clicks</h2>
      <p>
        Performance counts clicks, including repeat visits and possible bots.
        Your partner reports sales. Refresh to see recent clicks.
      </p>
      <button onClick={() => nav("Performance")}>View performance</button>
    </section>
  );
}
