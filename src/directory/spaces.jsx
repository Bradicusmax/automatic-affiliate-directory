import React, { useState } from "react";
import { Check, Plus, ArrowRight, Folder, SquarePen } from "lucide-react";
import { membership } from "./spaces.mjs";
function count(n, kind) {
  return n + " " + kind + (n === 1 ? "" : "s");
}
export function Membership({ spaces, r, put }) {
  const ids = r.spaces || [];
  return (
    <fieldset className="members">
      <legend>Workspaces</legend>
      <div className="chips">
        {spaces.map((s) => (
          <button
            type="button"
            key={s.id}
            aria-pressed={ids.includes(s.id)}
            onClick={() =>
              put({
                ...r,
                spaces: ids.includes(s.id)
                  ? ids.filter((id) => id !== s.id)
                  : [...ids, s.id],
              })
            }
          >
            {ids.includes(s.id) && <Check />}
            {s.name}
          </button>
        ))}
      </div>
      <p>
        {ids.length
          ? "One shared product and affiliate link. Changes apply everywhere."
          : "Optional. Unassigned products stay in All workspaces."}
      </p>
    </fieldset>
  );
}
export function SettingsPage({
  spaces,
  changeSpaces,
  rows,
  widgets,
  prefs,
  preferences,
  toast,
  pick,
}) {
  const [mode, edit] = useState(null),
    [name, rename] = useState(""),
    [error, fail] = useState(""),
    [draft, set] = useState(prefs);
  function begin(id = "", value = "") {
    edit(id);
    rename(value);
    fail("");
  }
  function save() {
    const n = name.trim();
    if (
      !n ||
      n.toLowerCase() === "all workspaces" ||
      spaces.some(
        (s) => s.id !== mode && s.name.toLowerCase() === n.toLowerCase(),
      )
    )
      return fail("Choose a unique workspace name.");
    changeSpaces(
      mode
        ? spaces.map((s) => (s.id === mode ? { ...s, name: n } : s))
        : [...spaces, { id: crypto.randomUUID(), name: n }],
    );
    toast(mode ? "Workspace renamed" : "Workspace created");
    edit(null);
  }
  return (
    <div className="config">
      <h1>Settings</h1>
      <p>{"Settings are saved to your account."}</p>
      <section>
        <div className="flex">
          <h2>Workspaces</h2>
          <div className="spacer" />
          <button className="primary" onClick={() => begin()}>
            <Plus />
            New workspace
          </button>
        </div>
        <p>
          Organize one product library for different audiences. Each widget can
          use one workspace or the entire library.
        </p>
        {mode !== null && (
          <div className="createSpace">
            <label>
              Workspace name
              <input
                autoFocus
                maxLength={45}
                value={name}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                }}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <button onClick={() => edit(null)}>Cancel</button>
            <button className="primary" onClick={save}>
              {mode ? "Save name" : "Create"}
            </button>
            {error && <p role="alert">{error}</p>}
          </div>
        )}
        {spaces.map((s, i) => (
          <div className="spaceLine" key={s.id}>
            <i
              style={{
                background: ["#d8f4e8", "#ede7ff", "#fce6db", "#e2efff"][i % 4],
              }}
            >
              <Folder />
            </i>
            <div>
              <strong>{s.name}</strong>
              <em>
                {count(
                  rows.filter((r) => membership(r, s.id)).length,
                  "product",
                )}{" "}
                ·{" "}
                {count(
                  widgets.filter((w) => w.space === s.id).length,
                  "widget",
                )}
              </em>
            </div>
            <button
              className="icon"
              aria-label={"Rename " + s.name}
              onClick={() => begin(s.id, s.name)}
            >
              <SquarePen />
            </button>
            <button aria-label={"View " + s.name} onClick={() => pick(s.id)}>
              View <ArrowRight />
            </button>
          </div>
        ))}
      </section>
      <section>
        <h2>Profile & widget defaults</h2>
        <p>Defaults apply only to widgets you create after saving.</p>
        <label>
          Display name
          <input
            value={draft.name}
            maxLength={60}
            onChange={(e) => set({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Affiliate disclosure
          <textarea
            value={draft.disclosure}
            onChange={(e) => set({ ...draft, disclosure: e.target.value })}
          />
        </label>
        <label>
          Background color
          <input
            type="color"
            value={draft.color}
            onChange={(e) => set({ ...draft, color: e.target.value })}
          />
        </label>
        <label>
          Iframe height · {draft.height}px
          <input
            type="range"
            min="300"
            max="2000"
            step="50"
            value={draft.height}
            onChange={(e) => set({ ...draft, height: +e.target.value })}
          />
        </label>
        <button
          className="primary"
          disabled={!draft.name.trim()}
          onClick={() => {
            preferences({ ...draft, name: draft.name.trim() });
            toast("Preferences updated");
          }}
        >
          Save preferences
        </button>
      </section>
    </div>
  );
}
