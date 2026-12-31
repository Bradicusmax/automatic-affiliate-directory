export function membership(row, id) {
  return !id || !!row.spaces?.includes(id);
}
export function scopeRows(rows, id) {
  return rows.filter((r) => membership(r, id));
}
export function eligible(rows, id) {
  return scopeRows(rows, id).filter((r) => r.live);
}
export function assignSpace(row, id) {
  return { ...row, spaces: [...new Set([...(row.spaces || []), id])] };
}
export function spaceName(spaces, id) {
  return spaces.find((s) => s.id === id)?.name || "All workspaces";
}
