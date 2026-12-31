import React, { useState } from "react";
import { groupsFor, recorded } from "./dates.mjs";
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react";
import { iso, num, today, day, ranges, validate, sum } from "./dates.mjs";
const fmt = (n) => n.toLocaleString("en-US");
const stamp = (n, year = true) =>
  new Date(n * day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
    timeZone: "UTC",
  });
const span = (a, b) =>
  a === b
    ? stamp(a)
    : stamp(a, iso(a).slice(0, 4) !== iso(b).slice(0, 4)) + " – " + stamp(b);
function change(n, prev) {
  if (prev === null) return "—";
  if (!prev) return n ? "New" : "0%";
  const p = Math.round((100 * (n - prev)) / prev);
  return (p > 0 ? "+" : "") + p + "%";
}
export function Performance({
  widgets,
  spaces,
  active,

  events,
  rows,
  Mark,
  start,
  range,
  setRange,
}) {
  const t = today(),
    options = ranges(t),
    [a, b] = range.label === "Custom" ? range.dates : options[range.label];
  const [editing, edit] = useState(false),
    [from, setFrom] = useState(iso(a)),
    [to, setTo] = useState(iso(b));
  const [focus, select] = useState(null);
  const error = validate(from, to, t);
  const [mode, setMode] = useState("product"),
    [expanded, expand] = useState(null);
  const result = recorded(rows, t, [a, b], events);
  const { products, series, total, previous } = result;
  const groups =
    mode === "product" ? [] : groupsFor(result, widgets, spaces, active, mode);
  function productRow({ row, total: n, previous: p }) {
    return (
      <button className="rank" key={row.id} onClick={() => start(row)}>
        <span>
          <Mark r={row} />
          {row.name}
        </span>
        <strong>{fmt(n)}</strong>
        <span>{change(n, p)}</span>
      </button>
    );
  }
  const stride = Math.ceil(series.length / 40);
  const chart = Array.from(
    { length: Math.ceil(series.length / stride) },
    (_, i) => ({
      value: sum(series.slice(i * stride, (i + 1) * stride)),
      label: span(a + i * stride, Math.min(b, a + (i + 1) * stride - 1)),
    }),
  );
  const high = Math.max(...chart.map((c) => c.value), 1);
  function choose(label) {
    select(null);
    if (label === "Custom") {
      setFrom(iso(a));
      setTo(iso(b));
      edit(true);
    } else {
      edit(false);
      setRange({ label });
    }
  }
  return (
    <div className="report">
      <div className="heading">
        <div>
          <h1>Performance</h1>
          <p>Affiliate clicks · {span(a, b)}</p>
        </div>
        <div className="period">
          <CalendarDays />
          <select
            aria-label="Date range"
            value={editing ? "Custom" : range.label}
            onChange={(e) => choose(e.target.value)}
          >
            {[...Object.keys(options), "Custom"].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
          {range.label === "Custom" && !editing && (
            <button onClick={() => choose("Custom")}>Edit dates</button>
          )}
        </div>
      </div>
      {editing && (
        <section className="customRange">
          <label>
            Start date
            <input
              type="date"
              min={iso(options["All time"][0])}
              max={iso(t)}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            End date
            <input
              type="date"
              min={iso(options["All time"][0])}
              max={iso(t)}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!!error}
            onClick={() => {
              setRange({ label: "Custom", dates: [num(from), num(to)] });
              edit(false);
            }}
          >
            Apply dates
          </button>
          <button onClick={() => edit(false)}>Cancel</button>
          <p aria-live="polite" className={error ? "dateError" : ""}>
            {error ||
              "Both dates are included. History starts " +
                stamp(options["All time"][0]) +
                "."}
          </p>
        </section>
      )}
      <section className="clickHistory">
        <div className="reportTop">
          <div>
            <b>Outbound clicks</b>
            <h2>{fmt(total)}</h2>
          </div>
          <div>
            {previous !== null ? (
              <>
                <strong>
                  {change(total, previous)} · {fmt(previous)} prior clicks
                </strong>
                <em>Compared with {span(a - series.length, a - 1)}</em>
              </>
            ) : (
              <em>No full prior period in available history</em>
            )}
          </div>
        </div>
        <div className="chartHint">
          {chart[focus]
            ? chart[focus].label + " · " + fmt(chart[focus].value) + " clicks"
            : stride === 1
              ? "Daily clicks"
              : "Clicks in groups of up to " + stride + " days"}
        </div>
        <div className="history" onMouseLeave={() => select(null)}>
          {chart.map(({ value, label }, i) => (
            <button
              key={i}
              aria-label={label + ", " + value + " clicks"}
              className={focus === i ? "hot" : ""}
              onFocus={() => select(i)}
              onBlur={() => select(null)}
              onMouseEnter={() => select(i)}
              onClick={() => select(i)}
            >
              <i
                style={{
                  height: value
                    ? Math.max(2, (100 * value) / high) + "%"
                    : "0%",
                }}
              />
            </button>
          ))}
        </div>
        <div className="reportTop">
          <em>{stamp(a)}</em>
          {a !== b && <em>{stamp(b)}</em>}
        </div>
      </section>
      <div
        className="chips breakdown"
        role="group"
        aria-label="Break down clicks"
      >
        {["product", "widget", "workspace"].map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m);
              expand(null);
            }}
          >
            By {m}
          </button>
        ))}
      </div>
      <p>
        {mode === "workspace"
          ? active
            ? "Choose All workspaces above to compare every workspace."
            : "Shared products count in each workspace and once in the overall total."
          : mode === "widget"
            ? "Clicks from selected products across all widgets. Other sources includes directory clicks and removed widgets."
            : "Each product includes clicks from all sources."}{" "}
        {mode !== "product" && "Select a row to see products."}
      </p>
      <div className="list">
        <div className="rank">
          <b>{mode[0].toUpperCase() + mode.slice(1)}</b>
          <b>Clicks</b>
          <b>Change</b>
        </div>
        {mode === "product"
          ? products.map(productRow)
          : groups.map((g) => (
              <React.Fragment key={g.id}>
                <button
                  className="rank"
                  aria-expanded={expanded === g.id}
                  onClick={() => expand(expanded === g.id ? null : g.id)}
                >
                  <span>
                    {expanded === g.id ? <ChevronDown /> : <ChevronRight />}
                    {g.name}
                  </span>
                  <strong>{fmt(g.total)}</strong>
                  <span>{change(g.total, g.previous)}</span>
                </button>
                {expanded === g.id && (
                  <div className="detailsRank">
                    {g.items.length ? (
                      g.items.map(productRow)
                    ) : (
                      <p>No activity for this {mode}.</p>
                    )}
                  </div>
                )}
              </React.Fragment>
            ))}
        {!rows.length && <p>No products in this workspace.</p>}
      </div>
      <p>
        Change compares the preceding equal-length period. “New” means clicks
        rose from zero. A dash means there isn’t enough history.
      </p>
    </div>
  );
}
