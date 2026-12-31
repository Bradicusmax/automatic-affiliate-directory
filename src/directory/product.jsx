import { research } from "./session.jsx";
import { Membership } from "./spaces.jsx";
import React, { useState as state } from "react";
import Papa from "papaparse";
import { parseLink, parts } from "./model.mjs";
import { matches, CopyFields } from "./widgets.jsx";
import { Sparkles, ArrowRight } from "lucide-react";
export const blankProduct = () => ({
  id: crypto.randomUUID(),
  name: "",
  url: "",
  landing: "",
  cat: "",
  labels: "",
  bio: "",
  features: "",
  benefit: "",
  note: "",
  clicks: 0,
  tags: [],
  live: false,
});
export function Add({ spaces, active, review, rows, fail, open }) {
  const [r, put] = state(() => ({
    ...blankProduct(),
    spaces: active ? [active] : [],
  }));
  const [busy, wait] = state(false);
  return (
    <>
      <p>Enter the product name and the exact link you want visitors to use.</p>
      {[
        ["name", "Product name"],
        ["url", "Affiliate link"],
      ].map(([k, l]) => (
        <label key={k}>
          {l}
          <input
            value={r[k]}
            onChange={(e) => put({ ...r, [k]: e.target.value })}
          />
        </label>
      ))}
      <Membership {...{ spaces, r, put }} />
      <div>
        <label>
          Official product website (optional)
          <input
            value={r.landing}
            onChange={(e) => put({ ...r, landing: e.target.value })}
          />
        </label>
      </div>
      <div className="sample">
        <strong>Optional research</strong>
        <p>
          {import.meta.env.VITE_ENABLE_RESEARCH === "true"
            ? "Add the official website to request a draft. Your operator may enable website extraction. Use a clean public URL without tracking parameters."
            : "AI is disabled. Write your own description in the next step."}
        </p>
      </div>
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          const u = parseLink(r.url);
          if (!r.name.trim() || !u || (r.landing && !parseLink(r.landing)))
            return fail("Enter a product name and valid links.");
          if (rows.some((x) => parseLink(x.url)?.url === u.url))
            return fail("This affiliate link already exists.");
          {
            // Server-backed: keep the exact name and link; research only an explicit URL.
            const landing = r.landing.trim();
            let extra = {};
            if (landing && import.meta.env.VITE_ENABLE_RESEARCH === "true") {
              wait(true);
              const out = await research({ ...r, landing });
              wait(false);
              extra = out.error
                ? { researchNote: out.error }
                : { suggested: out.suggestion };
            }
            return review({ ...r, landing, ...extra });
          }
        }}
      >
        <Sparkles />
        {busy
          ? "Researching…"
          : import.meta.env.VITE_ENABLE_RESEARCH === "true" && r.landing.trim()
            ? "Research & review"
            : "Review product"}
      </button>
      <button className="group" onClick={() => open("Add multiple products")}>
        Add multiple products <ArrowRight />
      </button>
    </>
  );
}
export function Editor({
  spaces,
  r,
  put,
  widgets,

  save,
  fail,
  Mark,
  categories,
}) {
  const [suggestion, suggest] = state(r.suggested || null),
    [busy, wait] = state(false);
  const member = widgets.filter(
    (w) => matches(w, [{ ...r, live: true, tags: parts(r.labels) }]).length,
  );
  function field(k, label, long = false) {
    const options = {
      value: r[k] || "",
      onChange: (e) => {
        put({ ...r, [k]: e.target.value });
        if (k === "landing" || k === "url") suggest(null);
      },
    };
    return (
      <label>
        {label}
        {long ? <textarea {...options} rows="3" /> : <input {...options} />}
      </label>
    );
  }
  return (
    <>
      <div className="sample">
        {r.researchNote ||
          "Review your listing before publishing. Check any AI suggestions for accuracy."}
      </div>
      {field("name", "Product name")}
      {field("url", "Affiliate link · kept for visitors")}
      <Membership {...{ spaces, r, put }} />
      {field("landing", "Official website · separate from tracking")}
      <button
        disabled={busy || import.meta.env.VITE_ENABLE_RESEARCH !== "true"}
        onClick={async () => {
          {
            wait(true);
            const out = await research(r);
            wait(false);
            if (out.error) return fail(out.error);
            fail("");
            return suggest(out.suggestion);
          }
        }}
      >
        <Sparkles />
        {busy
          ? "Researching…"
          : import.meta.env.VITE_ENABLE_RESEARCH === "true"
            ? "Run research"
            : "Research disabled"}
      </button>
      {suggestion && (
        <div className="sample">
          <strong>
            {suggestion.source === "website"
              ? "Based on website text"
              : "Model draft · website not fetched"}
          </strong>
          <p>{suggestion.bio}</p>
          <CopyFields r={suggestion} />
          <button
            onClick={() => {
              put({
                ...r,
                ...suggestion,
                suggested: undefined,
                researchNote: undefined,
              });
              suggest(null);
            }}
          >
            Replace generated fields
          </button>
        </div>
      )}
      {field("bio", "Description", true)}
      {field("benefit", "Top benefit", true)}
      {field("features", "Features · one per line", true)}
      {field("note", "Why I recommend it", true)}
      {field("cat", "Categories · separate with commas")}
      <div className="chips">
        {categories.map((c) => (
          <button
            key={c}
            aria-pressed={parts(r.cat).includes(c)}
            onClick={() =>
              put({
                ...r,
                cat: parts(r.cat).includes(c)
                  ? parts(r.cat)
                      .filter((x) => x !== c)
                      .join(", ")
                  : [...parts(r.cat), c].join(", "),
              })
            }
          >
            {c}
          </button>
        ))}
      </div>
      {field("labels", "Tags · separate with commas")}
      <h3>Card preview</h3>
      <section>
        <div className="flex">
          <Mark r={r} />
          <strong>{r.name}</strong>
        </div>
        <p>{r.bio}</p>
        <CopyFields r={r} />
        {r.note && <blockquote>{r.note}</blockquote>}
      </section>
      <p>
        Matching widgets when published ·{" "}
        {member.map((w) => w.name).join(", ") || "None"}
      </p>
      <div className="bottom">
        <button onClick={() => save(false)}>
          {r.live ? "Move to drafts" : "Save draft"}
        </button>
        <button className="primary" onClick={() => save(true)}>
          {r.live ? "Save changes" : "Publish"}
        </button>
      </div>
    </>
  );
}
const header = [
  "name",
  "affiliate_link",
  "landing_page_url",
  "description",
  "top_benefit",
  "features",
  "categories",
  "tags",
  "note",
];
export function exportCSV(rows) {
  const csv = Papa.unparse(
    [
      header,
      ...rows.map((r) => [
        r.name,
        r.url,
        r.landing,
        r.bio,
        r.benefit,
        r.features?.replaceAll("\n", "|"),
        r.cat,
        r.labels || r.tags.join(", "),
        r.note,
      ]),
    ],
    { escapeFormulae: true },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "directory.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Import({ multiple, scope, rows, done, fail }) {
  const [text, write] = state(""),
    [list, set] = state([]);
  const empty = () => ({ name: "", affiliate_link: "" });
  const [entries, fill] = state(() => [empty(), empty()]);
  function change(next) {
    fill(next);
    set([]);
    fail("");
  }
  function check() {
    fail("");
    const { data, errors } = multiple
      ? { data: entries, errors: [] }
      : Papa.parse(text.trim(), {
          header: true,
          skipEmptyLines: "greedy",
          transformHeader: (h) => h.trim().toLowerCase(),
        });
    if (multiple && !data.some((x) => x.name.trim() || x.affiliate_link.trim()))
      return fail("Enter a product name and affiliate link.");
    if (errors.length || !data.length)
      return fail("Use the template headers and one record per row.");
    const used = new Set(rows.map((r) => parseLink(r.url)?.url)),
      items = [];
    for (const [i, x] of data.entries()) {
      if (multiple && !x.name.trim() && !x.affiliate_link.trim()) continue;
      const u = parseLink(x.affiliate_link);
      if (
        !u ||
        !x.name?.trim() ||
        used.has(u.url) ||
        (x.landing_page_url && !parseLink(x.landing_page_url))
      )
        return fail(
          "Check row " +
            (i + (multiple ? 1 : 2)) +
            " for missing names, invalid links or duplicates.",
        );
      used.add(u.url);
      const r = {
        ...blankProduct(),
        name: x.name.trim(),
        url: x.affiliate_link.trim(),
        landing: x.landing_page_url || "",
        id: crypto.randomUUID(),
      };

      items.push({
        ...r,
        landing:
          import.meta.env.VITE_ENABLE_RESEARCH === "true" && r.landing.trim(),
        bio: x.description || "",
        benefit: x.top_benefit || "",
        features: x.features?.replaceAll("|", "\n") || "",
        cat: x.categories || "Uncategorized",
        tags: parts(x.tags),
        note: x.note || "",
      });
    }
    // The whole batch is refused when it does not fit; the entries stay as typed.
    set(items);
  }
  return (
    <>
      <p>
        {scope === "All workspaces"
          ? "Drafts will be unassigned. You can add them to workspaces later."
          : "New drafts will be added to " + scope + "."}
      </p>
      {multiple ? (
        <>
          <p>
            Enter one product per row. You can also paste two columns from a
            spreadsheet, name first and link second, without headers.
          </p>
          {entries.map((entry, i) => (
            <div className="batchRow" key={i}>
              <div className="flex">
                <b>Product {i + 1}</b>
                <div className="spacer" />
                <button
                  disabled={entries.length === 1}
                  onClick={() => change(entries.filter((_, j) => i !== j))}
                >
                  Remove
                </button>
              </div>
              {["name", "affiliate_link"].map((field) => (
                <label key={field}>
                  {field === "name" ? "Product name" : "Affiliate link"}
                  <input
                    value={entry[field]}
                    onChange={(e) =>
                      change(
                        entries.map((x, j) =>
                          j === i ? { ...x, [field]: e.target.value } : x,
                        ),
                      )
                    }
                    onPaste={(e) => {
                      const raw = e.clipboardData.getData("text");
                      if (field !== "name" || !raw.includes("\t")) return;
                      e.preventDefault();
                      const lines = raw
                        .trimEnd()
                        .split(/\r?\n/)
                        .map((line) => line.split("\t"));
                      if (lines.some((x) => x.length !== 2))
                        return fail(
                          "Paste exactly two columns, product name and affiliate link.",
                        );
                      change([
                        ...entries.slice(0, i),
                        ...lines.map(([name, affiliate_link]) => ({
                          name,
                          affiliate_link,
                        })),
                        ...entries
                          .slice(
                            i + (entry.name || entry.affiliate_link ? 0 : 1),
                          )
                          .filter((x) => x.name || x.affiliate_link),
                      ]);
                    }}
                  />
                </label>
              ))}
            </div>
          ))}
          <button onClick={() => change([...entries, empty()])}>
            + Add another row
          </button>
        </>
      ) : (
        <>
          <p>
            Upload a CSV or paste names and affiliate links with the header row.
            {
              " Rows are saved exactly as entered. Nothing is researched or visited."
            }
          </p>
          <button onClick={() => exportCSV([])}>Download template</button>

          <label>
            Choose CSV
            <input
              type="file"
              accept=".csv"
              onChange={async (e) => {
                const f = e.target.files[0];
                if (f) {
                  write(await f.text());
                  set([]);
                }
              }}
            />
          </label>
          <label>
            CSV data
            <textarea
              rows="7"
              value={text}
              onChange={(e) => {
                write(e.target.value);
                set([]);
              }}
            />
          </label>
        </>
      )}
      {list.length ? (
        <>
          <b>Review before saving</b>
          <ul>
            {list.map((r) => (
              <li key={r.id}>
                {r.name} · {r.url} · Manual review
              </li>
            ))}
          </ul>
          <button className="primary" onClick={() => done(list)}>
            Save {list.length} {list.length === 1 ? "draft" : "drafts"}
          </button>
        </>
      ) : (
        <button className="primary" onClick={check}>
          {multiple ? "Review products" : "Review import"}
        </button>
      )}
    </>
  );
}
