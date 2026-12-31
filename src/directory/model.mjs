export function parseLink(raw) {
  if (
    !raw ||
    /\s/.test(raw.trim()) ||
    (/^[a-z]+:/i.test(raw.trim()) && !/^https?:\/\//i.test(raw.trim()))
  )
    return null;
  try {
    const url = new URL(
      /^https?:\/\//i.test(raw.trim()) ? raw.trim() : "https://" + raw.trim(),
    );
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !url.hostname.includes(".")
    )
      return null;
    return {
      url: url.href,
      host: url.hostname.replace(/^www\./, ""),
    };
  } catch {
    return null;
  }
}
export function move(rows, id, dir, filtered) {
  const i = rows.findIndex((r) => r.id === id),
    j = i + dir;
  if (filtered || i < 0 || j < 0 || j >= rows.length) return rows;
  const result = rows.slice();
  result.splice(j, 0, ...result.splice(i, 1));
  return result;
}
export function visible(rows, query = "", status = "All", cat = "", tag = "") {
  return rows.filter(
    (r) =>
      (status === "All" || status === (r.live ? "Published" : "Drafts")) &&
      (!cat || parts(r.cat).includes(cat)) &&
      (!tag || r.tags.includes(tag)) &&
      [r.name, r.url, r.cat, r.bio, r.benefit, r.features, ...r.tags]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
}
export function scoped(rows, ids) {
  return rows.filter((r) => ids.includes(r.id)).map((r) => r.id);
}
export const parts = (s) => [
  ...new Set(
    (s || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
