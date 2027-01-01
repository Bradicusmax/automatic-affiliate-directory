import React, { useState, useRef } from "react";
import {
  Plus,
  FileText,
  SlidersHorizontal,
  Palette,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { eligible } from "./spaces.mjs";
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
  const ids = items.map((r) => r.id);
  const available = eligible(rows, w.space).filter((r) => !ids.includes(r.id));
  const results = available.filter((r) =>
    [r.name, r.cat, ...r.tags]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );
  const patch = (values) => edit({ ...w, ...values });
  const pins = w.pinned_tool_ids,
    hidden = w.excluded_tool_ids;
  function add() {
    patch({
      pinned_tool_ids: unique([...pins, ...pick]),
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
            : "Choose published products from your workspace to start this list."}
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
            <SlidersHorizontal />
            Automatically add products <em>{w.manual_only ? "Off" : "On"}</em>
            <ChevronDown />
          </summary>
          <p>
            Keep handpicked links and add published products that match your
            rules. Turning this off keeps the current list.
          </p>
          <select
            aria-label="Automatic products"
            value={w.manual_only ? "manual" : "rules"}
            onChange={(e) =>
              patch(
                e.target.value === "manual"
                  ? {
                      manual_only: true,
                      pinned_tool_ids: unique([...pins, ...ids]),
                    }
                  : { manual_only: false },
              )
            }
          >
            <option value="manual">Off · choose products myself</option>
            <option value="rules">On · include matching products</option>
          </select>
          {!w.manual_only && (
            <>
              <p>
                Leave both groups empty for all published products in this
                workspace. Otherwise, products must match at least one choice in
                each group you use.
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
            </>
          )}
        </details>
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
