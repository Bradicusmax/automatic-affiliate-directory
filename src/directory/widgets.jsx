import { WidgetControls, disclosures } from "./WidgetControls";
import { eligible, spaceName } from "./spaces.mjs";
import React, { useState as state } from "react";
import {
  Plus,
  Copy,
  Eye,
  Code,
  Trash2,
  ArrowLeft,
  Monitor,
  Smartphone,
  SquarePen,
  Layers,
  Check,
} from "lucide-react";
import { widgetSelection } from "@/lib/widget-selection.ts";
import { javascriptEmbedCode } from "@/lib/widget-embed.ts";
import { parts } from "./model.mjs";
export const blank = () => ({
  id: crypto.randomUUID(),
  name: "",
  title: "",
  disclosure: "",
  manual_only: true,
  category_ids: [],
  tag_ids: [],
  product_order: [],
  pinned_tool_ids: [],
  excluded_tool_ids: [],
  height: 800,
  background_color: "#f7f8fc",
});
export function matches(w, rows) {
  return widgetSelection(
    eligible(rows, w.space).map((r) => ({
      ...r,
      id: String(r.id),
      category_ids: parts(r.cat),
      tag_ids: r.tags,
    })),
    w.category_ids,
    w.tag_ids,
    w.excluded_tool_ids,
    w.pinned_tool_ids,
    w.product_order,
    w.manual_only,
  );
}

export function CopyFields({ r }) {
  return (
    <>
      {r.benefit && r.bio !== r.benefit && (
        <strong className="benefit">{r.benefit}</strong>
      )}
      {r.features && (
        <ul>
          {r.features
            .split("\n")
            .filter(Boolean)
            .map((x, i) => (
              <li key={i}>{x}</li>
            ))}
        </ul>
      )}
    </>
  );
}
export function Wall({ w, rows, Mark, track }) {
  const items = track ? rows : matches(w, rows),
    [q, search] = state(""),
    [list, layout] = state(false),
    [tag, choose] = state("");
  const tags = [...new Set(items.flatMap((r) => r.tags))];
  const results = items.filter(
    (r) =>
      (!tags.includes(tag) || r.tags.includes(tag)) &&
      [r.name, r.bio, r.benefit, r.features]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div
      className="wall"
      style={{
        backgroundColor: w.background_color,
        maxHeight: track ? "none" : w.height + "px",
      }}
    >
      <div className="walltop">
        {w.title && <h2>{w.title}</h2>}
        {w.disclosure && <p>{w.disclosure}</p>}
        <div className="bar">
          <input
            title="Search tools"
            aria-label="Search widget"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Filter by tag"
            value={tags.includes(tag) ? tag : ""}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <button onClick={() => layout(!list)}>
            {list ? "Cards" : "List"}
          </button>
        </div>
      </div>
      <div className={list ? "wallList" : "cards"}>
        {results.map((r) => (
          <section key={r.id}>
            <div className="flex">
              <Mark r={r} />
              <strong>{r.name}</strong>
            </div>
            <p>{r.bio}</p>
            <CopyFields r={r} />
            {r.note && <blockquote>{r.note}</blockquote>}
            {track ? (
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() => track(r.id)}
              >
                Explore {r.name} ↗
              </a>
            ) : (
              <details>
                <summary>Explore {r.name} ↗</summary>
                <p>Destination · {r.url}</p>
              </details>
            )}
          </section>
        ))}
      </div>
      {!results.length && (
        <section>
          {items.length
            ? "No matches. Try another search."
            : "No published products match these rules."}
        </section>
      )}
    </div>
  );
}
export function Widgets({
  spaces,
  active,
  prefs,
  switchSpace,
  rows,
  widgets,
  update,
  categories,
  tags,
  Mark,
  toast,
}) {
  const [mode, modeTo] = state(""),
    [w, edit] = state(null),
    [phone, resize] = state(false),
    [js, format] = state(true);
  function start(item, m) {
    edit(item);
    modeTo(m);
    resize(false);

    window.scrollTo(0, 0);
  }
  function save(item) {
    update(
      widgets.some((v) => v.id === item.id)
        ? widgets.map((v) => (v.id === item.id ? item : v))
        : [item, ...widgets],
    );
    modeTo("");
    if (active && active !== item.space) switchSpace(item.space || "");
    toast("Widget updated");
  }

  function back() {
    if (
      mode === "Edit" &&
      JSON.stringify(w) !==
        JSON.stringify(widgets.find((v) => v.id === w.id)) &&
      !confirm("Discard unsaved widget changes?")
    )
      return;
    modeTo("");
  }
  const shown = widgets.filter((v) => !active || v.space === active);
  if (!mode)
    return (
      <>
        <div className="heading">
          <div>
            <h1>My widgets</h1>
            <p>
              Build a different collection for each audience.{" "}
              {"Open a widget to see what visitors see."}
            </p>
          </div>
          <button
            className="primary"
            onClick={() =>
              start(
                {
                  ...blank(),
                  space: "",
                  disclosure: prefs.disclosure || disclosures[0],
                  height: prefs.height,
                  background_color: prefs.color,
                },
                "Edit",
              )
            }
          >
            <Plus />
            Create widget
          </button>
        </div>
        <div className="stack">
          {shown.map((item) => (
            <section key={item.id} className="widgetRow">
              <div>
                <div className="flex">
                  <Layers />
                  <h2>{item.name}</h2>
                </div>
                <p>
                  {item.title || "No heading"} · {matches(item, rows).length}{" "}
                  products · {item.height}px
                </p>
                <em>
                  {spaceName(spaces, item.space)} ·{" "}
                  {item.category_ids.join(" · ") || "All categories"}
                </em>
              </div>
              <div className="bar">
                {
                  <button
                    onClick={() =>
                      window.open("/w/" + item.id, "_blank", "noopener")
                    }
                  >
                    Open widget
                  </button>
                }
                {[
                  ["Copy code", Code],
                  ["Preview", Eye],
                  ["Duplicate", Copy],
                  ["Edit", SquarePen],
                  ["Delete", Trash2],
                ].map(([m, I]) => (
                  <button
                    key={m}
                    aria-label={m + " " + item.name}
                    className={m === "Edit" ? "primary" : ""}
                    onClick={() =>
                      m === "Duplicate"
                        ? save({
                            ...item,
                            id: crypto.randomUUID(),
                            name: item.name + " copy",
                          })
                        : start(item, m)
                    }
                  >
                    <I />
                    {m !== "Delete" && m}
                  </button>
                ))}
              </div>
            </section>
          ))}
          {!shown.length && <p>Create your first widget above.</p>}
        </div>
      </>
    );
  const items = matches(w, rows);
  const snippet = js
    ? javascriptEmbedCode(location.origin + "/w/" + w.id)
    : '<iframe title="Affiliate directory" src="' +
      location.origin +
      "/w/" +
      w.id +
      '" width="100%" height="' +
      w.height +
      '"></iframe>';
  const code = snippet;

  return (
    <>
      <button onClick={back}>
        <ArrowLeft />
        All widgets
      </button>
      <div className="heading widgetTitle">
        <h1>{mode === "Edit" ? "Edit widget" : w.name}</h1>
        {mode === "Edit" && (
          <div className="flex">
            <button
              onClick={() =>
                document.getElementById("widget-preview").scrollIntoView()
              }
            >
              <Eye />
              Preview
            </button>
            <button
              className="primary"
              disabled={!w.name.trim()}
              onClick={() => save({ ...w, name: w.name.trim() })}
            >
              Save widget
            </button>
          </div>
        )}
      </div>
      {mode === "Delete" ? (
        <section>
          <p>Delete this widget? Products stay in your library.</p>
          <button
            className="danger"
            onClick={() => {
              update(widgets.filter((x) => x.id !== w.id));
              modeTo("");
            }}
          >
            Confirm deletion
          </button>
        </section>
      ) : mode === "Copy code" ? (
        <section>
          <h2>Embed code</h2>
          <p>
            {
              "Paste this into a custom HTML block. Saved changes update everywhere this widget is embedded."
            }
          </p>
          <div className="bar">
            {["JavaScript", "Iframe"].map((t, i) => (
              <button
                className={js === !i ? "primary" : ""}
                key={t}
                onClick={() => format(!i)}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            rows={5}
            readOnly
            value={code}
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                toast("Code copied");
              } catch {
                toast("Select the code and copy manually");
              }
            }}
          >
            Copy code
          </button>
        </section>
      ) : (
        <div className={mode === "Edit" ? "wc-editor" : ""}>
          {mode === "Edit" && (
            <WidgetControls
              key={w.id}
              {...{ w, active, edit, items, rows, categories, tags, spaces, Mark }}
            />
          )}
          <div className="stagewall" id="widget-preview">
            <div className="bar">
              <strong>
                {mode === "Edit" ? "Draft" : "Saved"} preview · {items.length}{" "}
                visible
              </strong>
              <button onClick={() => resize(!phone)}>
                {phone ? <Monitor /> : <Smartphone />}
                {phone ? "Full width" : "Mobile"}
              </button>
            </div>
            <div className={phone ? "phone" : ""}>
              <Wall w={w} rows={rows} Mark={Mark} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
