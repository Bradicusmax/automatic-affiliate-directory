export const day = 86400000;
export const iso = (n) => new Date(n * day).toISOString().slice(0, 10);
export const num = (s) => Date.parse(s + "T00:00:00Z") / day;
export function today(d = new Date()) {
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / day;
}
export function ranges(t) {
  const d = new Date(t * day),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth(),
    first = (i) => Date.UTC(y, i, 1) / day,
    q = m - (m % 3);
  return {
    Today: [t, t],
    Yesterday: [t - 1, t - 1],
    "Last 7 days": [t - 6, t],
    "Last 14 days": [t - 13, t],
    "Last 30 days": [t - 29, t],
    "Last 90 days": [t - 89, t],
    "This week": [t - ((d.getUTCDay() + 6) % 7), t],
    "This month": [first(m), t],
    "Last month": [first(m - 1), first(m) - 1],
    "This quarter": [first(q), t],
    "Last quarter": [first(q - 3), first(q) - 1],
    "Year to date": [first(0), t],
    "Last year": [first(-12), first(0) - 1],
    "All time": [first(-12), t],
  };
}
export function validate(from, to, t) {
  if (
    !from ||
    !to ||
    !Number.isInteger(num(from)) ||
    !Number.isInteger(num(to))
  )
    return "Choose both dates.";
  if (from > to) return "Start date must be on or before end date.";
  if (num(to) > t) return "End date cannot be in the future.";
  if (num(from) < ranges(t)["All time"][0])
    return "Start date is before the available reporting period.";
  return "";
}
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);
// Synthetic history, newest first. Preserve each original 30-day count.
export function groupsFor(result, widgets, spaces, active, mode) {
  const { products, placements, previous } = result;
  function group(id, name, items) {
    return {
      id,
      name,
      items: items.slice().sort((x, y) => y.total - x.total),
      total: sum(items.map((x) => x.total)),
      previous: previous === null ? null : sum(items.map((x) => x.previous)),
    };
  }
  if (mode === "workspace") {
    const selected = spaces.filter((s) => !active || active === s.id);
    const groups = selected.map((s) =>
      group(
        s.id,
        s.name,
        products.filter((x) => x.row.spaces?.includes(s.id)),
      ),
    );
    const loose = products.filter((x) => !x.row.spaces?.length);
    if (!active && loose.length)
      groups.push(group("loose", "Unassigned", loose));
    return groups.sort((x, y) => y.total - x.total);
  }
  const groups = widgets
    .map((w) => group(w.id, w.name, placements.get(w.id) || []))
    .sort((x, y) => y.total - x.total);
  const other = new Map();
  for (const [id, items] of placements) {
    if (widgets.some((w) => w.id === id)) continue;
    for (const item of items) {
      const entry = other.get(item.row.id) || {
        row: item.row,
        total: 0,
        previous: previous === null ? null : 0,
      };
      entry.total += item.total;
      if (previous !== null) entry.previous += item.previous;
      other.set(item.row.id, entry);
    }
  }
  return [...groups, group("other", "Other sources", [...other.values()])];
}
export function recorded(rows, t, [a, b], events) {
  const count = b - a + 1,
    series = Array(count).fill(0),
    compare = a - count >= ranges(t)["All time"][0],
    placements = new Map();
  const empty = (row) => ({ row, total: 0, previous: compare ? 0 : null });
  const map = new Map(rows.map((r) => [r.id, empty(r)]));
  for (const e of events) {
    const target = map.get(e.tool_id),
      date = today(new Date(e.clicked_at));
    if (!target || date > b || date < a - (compare ? count : 0)) continue;
    const key = e.widget_id || "other";
    if (!placements.has(key)) placements.set(key, new Map());
    const group = placements.get(key);
    if (!group.has(e.tool_id)) group.set(e.tool_id, empty(target.row));
    const metric = date < a ? "previous" : "total";
    target[metric]++;
    group.get(e.tool_id)[metric]++;
    if (date >= a) series[date - a]++;
  }
  const products = [...map.values()].sort((x, y) => y.total - x.total);
  return {
    series,
    products,
    total: sum(series),
    previous: compare ? sum(products.map((x) => x.previous)) : null,
    placements: new Map(
      [...placements].map(([id, m]) => [id, [...m.values()]]),
    ),
  };
}
