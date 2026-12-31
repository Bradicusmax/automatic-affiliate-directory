import { post, getState } from "./session.jsx";
import { Sidebar, sections } from "./Sidebar";
import { Help } from "./guide.jsx";
import { Performance } from "./performance.jsx";
import { SettingsPage } from "./spaces.jsx";
import { assignSpace, scopeRows, spaceName } from "./spaces.mjs";
import { Widgets, CopyFields } from "./widgets.jsx";
import { Add, Editor, Import, exportCSV } from "./product.jsx";
import { parts } from "./model.mjs";
import React, { useState as state, useEffect, useRef } from "react";

import {
  Eye,
  Plus,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Copy,
  Check,
  Search,
  SlidersHorizontal,
  Menu,
  X,
  ListPlus,
  FileUp,
  Monitor,
  Smartphone,
  Trash2,
  ArrowDown,
  ArrowUp,
  SquarePen,
  PanelLeft,
  MoreHorizontal,
  LayoutGrid,
  Table2,
  ChevronRight,
} from "lucide-react";
import { ProductLogo } from "@/components/ProductLogo";
import { parseLink, move, visible, scoped } from "./model.mjs";

const fmt = (n) => n.toLocaleString("en-US");
const tagsOf = (s) => [
  ...new Set(
    s
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
function Mark({ r, size }) {
  return (
    <ProductLogo
      name={r.name}
      landing={r.landing}
      url={r.url}
      logo={r.logo}
      size={size}
    />
  );
}
export default function App({ data, initialSection = "Products" }) {
  const [sync, syncTo] = state("Saved"),
    snapshot = useRef(0),
    chain = useRef(Promise.resolve()),
    rev = useRef(data?.revision),
    saveBlocked = useRef(false);
  useEffect(() => {
    if (sync !== "Saving…" && sync !== "Save failed") return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [sync]);
  const [events, record] = state(data?.events);
  useEffect(() => {
    async function refresh() {
      const result = await getState();
      if (result.ok) {
        const updated = await result.json();
        if (updated.id === data.id) record(updated.events);
      }
    }
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const [range, setRange] = state({ label: "Last 30 days" }),
    [initial] = state(() => data),
    [widgets, update] = state(initial.widgets),
    [spaces, changeSpaces] = state(initial.spaces),
    [prefs, preferences] = state(initial.prefs),
    [active, activate] = state(initial.active),
    [rows, set] = state(initial.rows),
    [page, go] = state(() =>
      sections.some(([label]) => label === initialSection)
        ? initialSection
        : "Products",
    ),
    [q, search] = state(""),
    [status, tab] = state("All"),
    [cat, category] = state(""),
    [tag, tagged] = state(""),
    [sort, order] = state("Directory order"),
    [sel, select] = state([]),
    [filters, show] = state(false),
    [modal, open] = state(""),
    [draft, edit] = state(null),
    [raw, type] = state(""),
    [msg, notify] = state(""),
    [err, error] = state(""),
    [small, collapse] = state(false),
    [menu, toggle] = state(false),
    [phone, resize] = state(false),
    [grid, layout] = state(true),
    [bulk, assign] = state("");
  const dialog = useRef(),
    timer = useRef();
  const toast = (s) => {
    notify(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 3200);
  };
  useEffect(() => {
    {
      if (
        rows === data.rows &&
        widgets === data.widgets &&
        spaces === data.spaces &&
        prefs === data.prefs
      )
        return;
      const token = ++snapshot.current;
      syncTo("Saving…");
      chain.current = chain.current
        .then(async () => {
          if (saveBlocked.current) return;
          const result = await post("/state", {
            id: data.id,
            rows,
            widgets,
            spaces,
            prefs,
            revision: rev.current,
          });
          if (!result.ok)
            throw Error(
              "Save failed. Copy your edits and reload before continuing.",
            );
          rev.current = (await result.json()).revision;
          if (snapshot.current === token) syncTo("Saved");
        })
        .catch((e) => {
          saveBlocked.current = true;
          syncTo("Save failed");
          alert(
            e.message ||
              "Save failed or another tab made changes. Copy your edits and reload before continuing.",
          );
        });
      return;
    }
  }, [rows, widgets, spaces, prefs]);
  useEffect(() => {
    error("");
    if (modal) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
      dialog.current.querySelector("input,textarea")?.focus();
    } else dialog.current.close();
  }, [modal]);
  const destination = active || (spaces.length === 1 ? spaces[0].id : "");
  const scopedRows = scopeRows(rows, active).map((r) => ({
      ...r,
      clicks: events.filter(
        (e) =>
          e.tool_id === r.id &&
          Date.now() - Date.parse(e.clicked_at) < 2592000000,
      ).length,
    })),
    live = scopedRows.filter((r) => r.live),
    categories = [...new Set([...rows.flatMap((r) => parts(r.cat))])],
    tags = [...new Set(rows.flatMap((r) => r.tags))];
  const publicView = page === "Directory",
    products = page === "Products",
    analytics = page === "Performance";
  const view = visible(publicView ? live : scopedRows, q, status, cat, tag);
  if (sort === "Most clicks") view.sort((a, b) => b.clicks - a.clicks);
  if (sort === "Name A–Z") view.sort((a, b) => a.name.localeCompare(b.name));
  const selected = scoped(view, sel),
    blocked = !!(
      active ||
      q ||
      cat ||
      tag ||
      status !== "All" ||
      sort !== "Directory order"
    );
  function clear() {
    search("");
    tab("All");
    category("");
    tagged("");
    order("Directory order");
    select([]);
    show(false);
  }
  function switchSpace(id) {
    clear();
    activate(id);
    toggle(false);
    window.scrollTo(0, 0);
  }
  function addDrafts(items) {
    set([
      ...items.map((r) => (destination ? assignSpace(r, destination) : r)),
      ...rows,
    ]);
    nav("Products");
    tab("Drafts");
    open("");
    toast(items.length + " drafts added");
  }
  useEffect(() => {
    if (sections.some(([label]) => label === initialSection))
      go(initialSection);
  }, [initialSection]);
  function nav(p) {
    history.replaceState(null, "", "?section=" + encodeURIComponent(p));
    clear();
    go(p);
    toggle(false);
    window.scrollTo(0, 0);
  }
  function start(r) {
    type("");
    edit(r ? { ...r, labels: r.tags.join(", ") } : null);
    open(r ? "Edit product" : "Add product");
  }
  function change(k, v) {
    edit({ ...draft, [k]: v });
  }
  function save(isLive) {
    const l = parseLink(draft.url);
    if (
      !l ||
      !draft.name.trim() ||
      (draft.landing && !parseLink(draft.landing))
    )
      return error("Enter a product name and a valid web address.");
    if (rows.some((r) => r.id !== draft.id && parseLink(r.url)?.url === l.url))
      return error("That link already exists.");
    const r = {
      ...draft,
      url: draft.url.trim(),
      name: draft.name.trim(),
      cat: parts(draft.cat).join(", ") || "Uncategorized",
      live: isLive,
      tags: tagsOf(draft.labels),
    };
    const exists = rows.some((x) => x.id === r.id);
    set(exists ? rows.map((x) => (x.id === r.id ? r : x)) : [r, ...rows]);
    open("");
    if (!exists) nav("Products");
    select([]);
    toast(r.name + (isLive ? " published" : " saved as draft"));
  }
  function batch(action) {
    if (action === "Delete") set(rows.filter((r) => !selected.includes(r.id)));
    else
      set(
        rows.map((r) =>
          !selected.includes(r.id)
            ? r
            : action === "Add to workspace"
              ? assignSpace(r, bulk)
              : action === "Category"
                ? { ...r, cat: parts([r.cat, bulk].join(",")).join(", ") }
                : action === "Tags"
                  ? { ...r, tags: [...new Set([...r.tags, ...tagsOf(bulk)])] }
                  : { ...r, live: action === "Publish" },
        ),
      );
    open("");
    clear();
    toast("Updated " + selected.length + " products");
  }
  async function copy(url) {
    try {
      await navigator.clipboard.writeText(url);
      toast("Affiliate link copied");
    } catch {
      type(url);
      open("Copy link");
    }
  }
  const lookup = (
    <div className="lookup" title="Search products">
      <Search />
      <input
        type="search"
        aria-label="Search products"
        value={q}
        onChange={(e) => {
          search(e.target.value);
          select([]);
        }}
      />
    </div>
  );
  const facet = (
    <>
      <select
        aria-label="Category"
        value={cat}
        onChange={(e) => {
          category(e.target.value);
          select([]);
        }}
      >
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
      <select
        aria-label="Tag"
        value={tag}
        onChange={(e) => {
          tagged(e.target.value);
          select([]);
        }}
      >
        <option value="">All tags</option>
        {tags.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </>
  );
  return (
    <div className={"shell " + (small ? "small " : "") + (menu ? "menu" : "")}>
      {menu && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => toggle(false)}
        />
      )}
      <Sidebar
        page={page}
        nav={nav}
        name={prefs.name}
        saving={sync === "Saving…"}
        signOut={async () => {
          await chain.current;
          await post("/logout", {});
          location.reload();
        }}
      />
      <main>
        <header>
          <button
            className="icon desk"
            aria-label="Toggle sidebar"
            onClick={() => collapse(!small)}
          >
            <PanelLeft />
          </button>
          <button
            className="icon mob"
            aria-label="Menu"
            onClick={() => toggle(!menu)}
          >
            <Menu />
          </button>
          {(spaces.length > 1 || !!active) &&
            !["Settings", "Help"].includes(page) && (
              <select
                className="scope"
                aria-label="Filter workspace"
                value={active}
                onChange={(e) => switchSpace(e.target.value)}
              >
                <option value="">All workspaces</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          <span className="crumb">
            <ChevronRight />
            {page}
          </span>
          <div className="spacer" />
          <span className="badge">{sync}</span>
          <button
            className="plain"
            aria-label={publicView ? "Products" : "Preview directory"}
            onClick={() => nav(publicView ? "Products" : "Directory")}
          >
            {publicView ? <ArrowLeft /> : <Eye />}
            {publicView ? "Products" : "Preview directory"}
          </button>
        </header>
        <article>
          {page === "Settings" ? (
            <SettingsPage
              {...{
                spaces,
                changeSpaces,
                rows,
                widgets,
                prefs,
                preferences,
                toast,
              }}
              pick={(id) => {
                switchSpace(id);
                nav("Products");
              }}
            />
          ) : analytics ? (
            <Performance
              {...{
                range,
                setRange,
                start,
                Mark,
                widgets,
                spaces,
                active,

                events,
              }}
              rows={scopedRows}
            />
          ) : page === "Help" ? (
            <Help nav={nav} />
          ) : page === "Widgets" ? (
            <Widgets
              key={active}
              {...{ spaces, active, prefs, switchSpace }}
              {...{ widgets, update, rows, categories, tags, Mark, toast }}
            />
          ) : (
            <>
              <div className="heading">
                <div>
                  <h1>
                    {products
                      ? "Products"
                      : publicView
                        ? "My recommendations"
                        : page}
                  </h1>
                  <p>
                    {products
                      ? "Manage your affiliate links and what appears in your directory."
                      : publicView
                        ? "Explore the tools I recommend."
                        : "Group products by purpose and label shared traits."}
                  </p>
                </div>
                {products && (
                  <div className="addChoices">
                    <button className="primary" onClick={() => start()}>
                      <Plus />
                      Add product
                    </button>
                    <button onClick={() => open("Add multiple products")}>
                      <ListPlus />
                      Add multiple
                    </button>
                    <button onClick={() => open("Import CSV")}>
                      <FileUp />
                      Import CSV
                    </button>
                  </div>
                )}
                {publicView && (
                  <button className="desk" onClick={() => resize(!phone)}>
                    {phone ? <Monitor /> : <Smartphone />}
                    {phone ? "Desktop" : "Mobile"}
                  </button>
                )}
              </div>
              {products && (
                <>
                  <div className="tabs">
                    {["All", "Published", "Drafts"].map((s, i) => (
                      <button
                        key={s}
                        className={status === s ? "chosen" : ""}
                        onClick={() => {
                          tab(s);
                          select([]);
                        }}
                      >
                        {s}
                        <b>
                          {
                            [
                              scopedRows.length,
                              live.length,
                              scopedRows.length - live.length,
                            ][i]
                          }
                        </b>
                      </button>
                    ))}
                  </div>
                  <div className="tools">
                    <button onClick={() => exportCSV(scopedRows)}>
                      Export CSV
                    </button>
                    {lookup}
                    <button
                      onClick={() => show(!filters)}
                      aria-expanded={filters}
                    >
                      <SlidersHorizontal />
                      Filters{cat || tag ? " •" : ""}
                    </button>
                    <select
                      aria-label="Sort products"
                      value={sort}
                      onChange={(e) => order(e.target.value)}
                    >
                      {["Directory order", "Most clicks", "Name A–Z"].map(
                        (s) => (
                          <option key={s}>{s}</option>
                        ),
                      )}
                    </select>
                  </div>
                  {filters && (
                    <div className="bar">
                      {facet}
                      <button onClick={clear}>Clear all</button>
                    </div>
                  )}
                  {selected.length > 0 && (
                    <div className="bar selection">
                      <strong>{selected.length} selected</strong>
                      {[
                        "Publish",
                        "Unpublish",
                        "Add to workspace",
                        "Category",
                        "Tags",
                        "Delete",
                      ].map((a) => (
                        <button
                          key={a}
                          onClick={() => {
                            assign("");
                            open(a);
                          }}
                        >
                          {a}
                        </button>
                      ))}
                      <button
                        aria-label="Clear selection"
                        onClick={() => select([])}
                      >
                        <X />
                      </button>
                    </div>
                  )}
                  <div className="list">
                    <div className="row head">
                      <input
                        type="checkbox"
                        aria-label="Select all visible"
                        disabled={!view.length}
                        checked={
                          !!view.length && selected.length === view.length
                        }
                        onChange={(e) =>
                          select(e.target.checked ? view.map((r) => r.id) : [])
                        }
                      />
                      <span>Product</span>
                      <span>Category</span>
                      <span>Clicks · 30d</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                    {view.map((r, i) => (
                      <div
                        className={
                          "row " + (selected.includes(r.id) ? "picked" : "")
                        }
                        key={r.id}
                      >
                        <input
                          type="checkbox"
                          aria-label={"Select " + r.name}
                          checked={selected.includes(r.id)}
                          onChange={(e) =>
                            select(
                              e.target.checked
                                ? [...selected, r.id]
                                : selected.filter((id) => id !== r.id),
                            )
                          }
                        />
                        <button className="name" onClick={() => start(r)}>
                          <Mark r={r} />
                          <span>
                            {r.name}
                            <em>
                              {parseLink(r.url)?.host}
                              {r.spaces?.length > 1 ? " · Shared" : ""}
                            </em>
                          </span>
                        </button>
                        <span className="category">
                          <i
                            style={{
                              background:
                                [
                                  "#7561df",
                                  "#dd6997",
                                  "#f19437",
                                  "#2e9ac1",
                                  "#259977",
                                  "#c1a339",
                                ][categories.indexOf(r.cat)] || "#889",
                            }}
                          />
                          {r.cat}
                        </span>
                        <span className="trend">{fmt(r.clicks)}</span>
                        <button
                          className={"pill " + (r.live ? "green" : "")}
                          title="Change status"
                          onClick={() => {
                            select([r.id]);
                            open(r.live ? "Unpublish" : "Publish");
                          }}
                        >
                          <i />
                          {r.live ? "Published" : "Draft"}
                        </button>
                        <div className="actions">
                          <button
                            className="icon"
                            title="Copy affiliate link"
                            aria-label={"Copy " + r.name + " link"}
                            onClick={() => copy(r.url)}
                          >
                            <Copy />
                          </button>
                          <button
                            className="icon"
                            aria-label={"More actions for " + r.name}
                            onClick={() => {
                              edit(r);
                              open("Product actions");
                            }}
                          >
                            <MoreHorizontal />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="foot">
                    {view.length} of {scopedRows.length} products{" "}
                    <span>Clicks · Last 30 days</span>
                  </div>
                </>
              )}
              {publicView && (
                <div className={phone ? "phone" : ""}>
                  <div className="bar">
                    {lookup}
                    {facet}
                    <button onClick={() => layout(!grid)}>
                      {grid ? <Table2 /> : <LayoutGrid />}
                      {grid ? "List" : "Cards"}
                    </button>
                  </div>
                  <p>
                    {view.length} recommendations · Affiliate links disabled in
                    this preview
                  </p>
                  <div className={grid ? "cards" : "compact"}>
                    {view.map((r) => (
                      <section key={r.id}>
                        <div className="flex">
                          <Mark r={r} />
                          <strong>{r.name}</strong>
                        </div>
                        <p>{r.bio || r.cat}</p>
                        <CopyFields r={r} />
                        {r.note && <blockquote>{r.note}</blockquote>}
                        <button
                          onClick={() => {
                            edit(r);
                            open("Preview destination");
                          }}
                        >
                          Explore {r.name}
                          <ArrowUpRight />
                        </button>
                      </section>
                    ))}
                  </div>
                </div>
              )}
              {!products && !analytics && !publicView && (
                <div className="cards">
                  {["Categories", "Tags"].map((s, i) => (
                    <section key={s}>
                      <h2>{s}</h2>
                      {(i ? tags : categories).map((c) => (
                        <button
                          className="group"
                          key={c}
                          onClick={() => {
                            nav("Products");
                            show(true);
                            (i ? tagged : category)(c);
                          }}
                        >
                          {c}
                          <div className="spacer" />
                          {
                            scopedRows.filter((r) =>
                              i ? r.tags.includes(c) : parts(r.cat).includes(c),
                            ).length
                          }
                          <ChevronRight />
                        </button>
                      ))}
                    </section>
                  ))}
                </div>
              )}
              {!view.length && (products || publicView) && (
                <section>
                  <h2>
                    {!scopedRows.length
                      ? "Add your first product"
                      : publicView && !live.length
                        ? "No published products"
                        : "No matches"}
                  </h2>
                  {active && !scopedRows.length && (
                    <>
                      <p>
                        To reuse a product, select it in All workspaces and
                        choose Add to workspace.
                      </p>
                      <button
                        onClick={() => {
                          switchSpace("");
                          nav("Products");
                        }}
                      >
                        Browse shared library
                      </button>
                    </>
                  )}
                  <button
                    onClick={() =>
                      !scopedRows.length
                        ? start()
                        : publicView && !live.length
                          ? nav("Products")
                          : clear()
                    }
                  >
                    {!scopedRows.length
                      ? "Add product"
                      : publicView && !live.length
                        ? "Manage products"
                        : "Clear filters"}
                  </button>
                </section>
              )}
            </>
          )}
        </article>
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="modal"
        onCancel={() => open("")}
        onClick={(e) => {
          if (
            e.target === dialog.current &&
            e.clientX < dialog.current.getBoundingClientRect().left
          )
            open("");
        }}
      >
        <div className="flex">
          <h2 id="modal">{modal}</h2>
          <div className="spacer" />
          <button className="icon" aria-label="Close" onClick={() => open("")}>
            <X />
          </button>
        </div>

        {modal === "Add product" && (
          <Add
            spaces={spaces}
            active={destination}
            {...{ rows, open }}
            fail={error}
            review={(r) => {
              edit(r);
              open("Review product");
            }}
          />
        )}
        {["Add multiple products", "Import CSV"].includes(modal) && (
          <Import
            multiple={modal === "Add multiple products"}
            scope={spaceName(spaces, destination)}
            {...{ rows }}
            fail={error}
            done={addDrafts}
          />
        )}
        {["Review product", "Edit product"].includes(modal) && draft && (
          <Editor
            spaces={spaces}
            r={draft}
            put={edit}
            {...{ widgets, save, Mark, categories }}
            fail={error}
          />
        )}
        {modal === "Product actions" && (
          <>
            <h3>{draft.name}</h3>
            <div className="stack">
              <button onClick={() => start(draft)}>
                <SquarePen />
                Edit product
              </button>
              <button
                onClick={() => {
                  open("");
                  copy(draft.url);
                }}
              >
                <Copy />
                Copy affiliate link
              </button>
              {[-1, 1].map((d) => (
                <button
                  key={d}
                  disabled={move(rows, draft.id, d, blocked) === rows}
                  onClick={() => {
                    set(move(rows, draft.id, d, false));
                    open("");
                    toast("Directory order updated");
                  }}
                >
                  {d === -1 ? <ArrowUp /> : <ArrowDown />}Move{" "}
                  {d === -1 ? "up" : "down"}
                </button>
              ))}
              {blocked && (
                <p>
                  Select All workspaces, clear filters and use Directory order
                  to move products.
                </p>
              )}
              <button
                className="danger"
                onClick={() => {
                  select([draft.id]);
                  open("Delete");
                }}
              >
                <Trash2 />
                Delete
              </button>
            </div>
          </>
        )}
        {[
          "Publish",
          "Unpublish",
          "Delete",
          "Tags",
          "Category",
          "Add to workspace",
        ].includes(modal) && (
          <>
            <p>
              {modal === "Add to workspace"
                ? "Choose a workspace for"
                : modal === "Tags"
                  ? "Add tags to"
                  : modal === "Category"
                    ? "Add categories to"
                    : modal}{" "}
              the selected products?
            </p>
            <strong>
              {view
                .filter((r) => selected.includes(r.id))
                .map((r) => r.name)
                .join(", ")}
            </strong>
            {modal === "Add to workspace" && (
              <label>
                Workspace
                <select value={bulk} onChange={(e) => assign(e.target.value)}>
                  <option value="">Choose a workspace</option>
                  {spaces.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {modal !== "Add to workspace" && (
              <p>Applies to the shared product in every workspace.</p>
            )}
            {["Tags", "Category"].includes(modal) && (
              <label>
                {modal === "Tags"
                  ? "Tags, separated by commas"
                  : "Categories, separated by commas"}
                <input value={bulk} onChange={(e) => assign(e.target.value)} />
              </label>
            )}
            <div className="bottom">
              <button onClick={() => open("")}>Cancel</button>
              <button
                className="primary"
                disabled={
                  !selected.length ||
                  (modal === "Add to workspace" && !bulk) ||
                  (["Tags", "Category"].includes(modal) && !tagsOf(bulk).length)
                }
                onClick={() => batch(modal)}
              >
                Confirm {selected.length}
              </button>
            </div>
          </>
        )}
        {modal === "Copy link" && (
          <label>
            Copy this link manually
            <input readOnly value={raw} onFocus={(e) => e.target.select()} />
          </label>
        )}
        {modal === "Preview destination" && (
          <>
            <p>Visitors would go to this address. No click was recorded.</p>
            <code>{draft.url}</code>
          </>
        )}
        {err && <p role="alert">{err}</p>}
      </dialog>
      {msg && (
        <div role="status">
          <Check />
          {msg}
        </div>
      )}
    </div>
  );
}
