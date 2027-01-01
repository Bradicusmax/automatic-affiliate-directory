import React, { useState, useRef } from "react";
import {
  Plus,
  FileText,
  ListChecks,
  SlidersHorizontal,
  Palette,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { parts } from "./model.mjs";
import { eligible, membership } from "./spaces.mjs";
import { ProductOrder } from "./ProductOrder";
import "./widget-controls.css";

export const disclosures = [
  "I may earn a commission if you buy through these links.",
  "Some links on this page are affiliate links. If you make a purchase through one, I may receive a commission.",
  "We may earn a commission when you purchase through our affiliate links.",
];
const toggle = (xs, x) =>
  xs.includes(x) ? xs.filter((v) => v !== x) : [...xs, x];
const unique = (xs) => [...new Set(xs)];

function Disclosure({ value, change }) {
  const initial = disclosures.indexOf(value);
  const [choice, setChoice] = useState(value ? initial : 0);
  const [custom, write] = useState(initial < 0 ? value : "");
  const [on, setOn] = useState(!!value);
  return (
    <div className="wc-note">
      <div className="flex">
        <FileText />
        <strong className="spacer">Affiliate disclosure</strong>
        <button
          className="wc-switch"
          role="switch"
          aria-label="Show affiliate disclosure"
          aria-checked={on}
          onClick={() => {
            setOn(!on);
            change(on ? "" : (disclosures[choice] ?? custom));
          }}
        >
          {on ? "On" : "Off"}
          <i />
        </button>
      </div>
      {on && (
        <div className="wc-fields">
          <label>
            Disclosure wording
            <select
              value={choice}
              onChange={(e) => {
                const i = Number(e.target.value);
                setChoice(i);
                change(disclosures[i] ?? custom);
              }}
            >
              <option value="0">Short and simple</option>
              <option value="1">Personal explanation</option>
              <option value="2">Company or team</option>
              <option value="-1">Write my own</option>
            </select>
          </label>
          {choice < 0 ? (
            <textarea
              aria-label="Custom disclosure"
              maxLength={1000}
              placeholder="Type your affiliate disclosure…"
              rows={3}
              value={custom}
              onChange={(e) => {
                write(e.target.value);
                change(e.target.value);
              }}
            />
          ) : (
            <p>{value}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function WidgetControls({
  w,
  active,
  edit,
  items,
  rows,
  categories,
  tags,
  spaces,
  Mark,
}) {
  const dialog = useRef(null);
  const [q, search] = useState("");
  const [pick, select] = useState([]);
  const [workspace, setWorkspace] = useState("");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState("");
  const autoSpace = useRef(w.space || active || "");
  const frozenMatches = useRef(new Set());
  const priorPins = useRef([]);
  const ids = items.map((r) => r.id);
  const available = eligible(rows, w.manual_only ? "" : w.space).filter(
    (r) => !ids.includes(r.id),
  );
  const results = available.filter(
    (r) =>
      membership(r, workspace) &&
      (!category || parts(r.cat).includes(category)) &&
      (!tag || r.tags.includes(tag)) &&
      [r.name, r.cat, ...r.tags]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const patch = (values) => edit({ ...w, ...values });
  const pins = w.pinned_tool_ids,
    hidden = w.excluded_tool_ids;
  function chooseMode(manual) {
    if (manual === !!w.manual_only) return;
    if (manual) {
      autoSpace.current = w.space || "";
      frozenMatches.current = new Set(ids.filter((id) => !pins.includes(id)));
      priorPins.current = pins;
      // Freeze visible matches, without pulling previously hidden pins from other workspaces.
      const scoped = new Set(
        rows.filter((r) => membership(r, w.space)).map((r) => r.id),
      );
      patch({
        manual_only: true,
        space: "",
        pinned_tool_ids: unique([
          ...ids,
          ...pins.filter((id) => scoped.has(id)),
        ]),
      });
    } else {
      patch({
        manual_only: false,
        space: autoSpace.current,
        pinned_tool_ids: unique([
          ...pins.filter((id) => !frozenMatches.current.has(id)),
          ...priorPins.current.filter((id) => !hidden.includes(id)),
        ]),
      });
    }
  }
  function add() {
    pick.forEach((id) => frozenMatches.current.delete(id));
    // Broaden a legacy workspace-bound list only on an explicit cross-workspace addition.
    const broaden =
      w.manual_only &&
      w.space &&
      rows.some((r) => pick.includes(r.id) && !membership(r, w.space));
    const retained = broaden
      ? pins.filter((id) =>
          rows.some((r) => r.id === id && membership(r, w.space)),
        )
      : pins;
    patch({
      space: broaden ? "" : w.space,
      pinned_tool_ids: unique([...retained, ...pick]),
      excluded_tool_ids: hidden.filter((id) => !pick.includes(id)),
      product_order: unique([...ids, ...pick, ...(w.product_order || [])]),
    });
    dialog.current.close();
  }
  function remove(id) {
    patch({
      pinned_tool_ids: pins.filter((x) => x !== id),
      excluded_tool_ids: unique([...hidden, id]),
      product_order: (w.product_order || []).filter((x) => x !== id),
    });
  }
  return (
    <>
      <section className="wc-fields">
        <label>
          Widget name · private
          <input
            maxLength={100}
            value={w.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <label>
          Public heading
          <input
            maxLength={200}
            value={w.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
      </section>
      <section className="wc-selection">
        <h2>Choose your products</h2>
        <div className="wc-modes" role="group" aria-label="Product selection">
          {[
            [
              true,
              ListChecks,
              "Handpick",
              "Choose individual links from any workspace.",
            ],
            [
              false,
              SlidersHorizontal,
              "Automatically include",
              "Add current and future matches from a workspace.",
            ],
          ].map(([manual, Icon, label, hint]) => (
            <button
              key={label}
              aria-label={label}
              aria-pressed={manual === !!w.manual_only}
              onClick={() => chooseMode(manual)}
            >
              <Icon />
              <div>
                <strong>{label}</strong>
                <p>{hint}</p>
              </div>
              <i>{manual === !!w.manual_only && <Check />}</i>
            </button>
          ))}
        </div>
        {!w.manual_only && (
          <div className="wc-rules">
            {" "}
            <label>
              Workspace
              <select
                aria-label="Widget workspace"
                value={w.space || ""}
                onChange={(e) => patch({ space: e.target.value })}
              >
                <option value="">All workspaces</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Leave filters empty for all published products in this workspace.
              With both filters, products must match a category and a tag.
              Handpicked links in this workspace stay included.
            </p>
            {[
              ["category_ids", "Categories", categories],
              ["tag_ids", "Tags", tags],
            ].map(([key, label, opts]) => {
              const all = unique([...opts, ...w[key]]);
              return (
                all.length > 0 && (
                  <div key={key}>
                    <h4>{label}</h4>
                    <div className="chips">
                      {all.map((x) => (
                        <button
                          key={x}
                          aria-pressed={w[key].includes(x)}
                          onClick={() => patch({ [key]: toggle(w[key], x) })}
                        >
                          {w[key].includes(x) && <Check />}
                          {x}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              );
            })}
            {!!hidden.length && (
              <button onClick={() => patch({ excluded_tool_ids: [] })}>
                Allow removed products to match again
              </button>
            )}
          </div>
        )}
      </section>
      <section>
        <div className="flex">
          <h2 className="spacer">
            Affiliate links <b className="wc-count">{ids.length}</b>
          </h2>
          <button
            className="primary"
            onClick={() => {
              select([]);
              search("");
              setWorkspace(w.manual_only ? w.space || active || "" : "");
              setCategory("");
              setTag("");
              dialog.current.showModal();
            }}
          >
            <Plus />
            Add products
          </button>
        </div>
        <p>
          {ids.length
            ? "Drag or use the arrows to reorder. Removing a link keeps it in your library."
            : "Choose published products to start this list."}
        </p>
        <ProductOrder
          items={items}
          order={w.product_order}
          change={(product_order) => patch({ product_order })}
          remove={remove}
          Mark={Mark}
          automatic={(id) => !w.manual_only && !pins.includes(id)}
        />
        <dialog ref={dialog} className="wc-picker" aria-label="Add products">
          <div className="flex">
            <h2 className="spacer">Add products</h2>
            <button aria-label="Close" onClick={() => dialog.current.close()}>
              <X />
            </button>
          </div>
          <input
            aria-label="Search your library"
            placeholder="Search products, categories or tags"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <div className="wc-filters">
            {w.manual_only && (
              <select
                aria-label="Filter by workspace"
                value={workspace}
                onChange={(e) => setWorkspace(e.target.value)}
              >
                <option value="">All workspaces</option>
                {spaces.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            )}
            {[
              ["category", categories, category, setCategory, "All categories"],
              ["tag", tags, tag, setTag, "All tags"],
            ].map(([name, opts, value, setValue, placeholder]) => (
              <select
                key={name}
                aria-label={"Filter by " + name}
                value={value}
                onChange={(e) => setValue(e.target.value)}
              >
                <option value="">{placeholder}</option>
                {opts.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ))}
          </div>
          <div className="wc-results">
            {results.map((r) => (
              <label key={r.id}>
                <input
                  type="checkbox"
                  checked={pick.includes(r.id)}
                  onChange={() => select(toggle(pick, r.id))}
                />
                <Mark r={r} size={32} />
                <strong>{r.name}</strong>
                <em>{r.cat}</em>
              </label>
            ))}
            {!results.length && (
              <p>
                {available.length
                  ? "No matching products."
                  : ids.length
                    ? "All published products in this workspace are already included."
                    : "Publish a product in this workspace first."}
              </p>
            )}
          </div>
          <button className="primary" disabled={!pick.length} onClick={add}>
            Add selected ({pick.length})
          </button>
        </dialog>
      </section>
      <section className="wc-options">
        <details>
          <summary>
            <Palette />
            Appearance <em>Background and height</em>
            <ChevronDown />
          </summary>
          <div className="wc-fields">
            <label>
              Background
              <input
                type="color"
                value={w.background_color}
                onChange={(e) => patch({ background_color: e.target.value })}
              />
            </label>
            <label>
              Iframe height · {w.height}px
              <input
                type="range"
                min="300"
                max="2000"
                step="50"
                value={w.height}
                onChange={(e) => patch({ height: +e.target.value })}
              />
            </label>
          </div>
        </details>
        <Disclosure
          value={w.disclosure}
          change={(disclosure) => patch({ disclosure })}
        />
      </section>
    </>
  );
}
