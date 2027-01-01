export function widgetSelection<
  T extends { id: string; category_ids?: string[]; tag_ids?: string[] },
>(
  allTools: T[],
  categoryIds?: string[],
  tagIds?: string[],
  excludedToolIds?: string[],
  pinnedToolIds?: string[],
  productOrder?: string[],
  manualOnly = false,
) {
  const excluded = new Set(excludedToolIds ?? []);
  const pinned = new Set(pinnedToolIds ?? []);
  const catSet =
    categoryIds && categoryIds.length > 0 ? new Set(categoryIds) : null;
  const tagSet = tagIds && tagIds.length > 0 ? new Set(tagIds) : null;

  const matched = manualOnly
    ? []
    : allTools.filter((t) => {
        if (catSet) {
          const tCats = (t.category_ids ?? []) as string[];
          if (!tCats.some((c) => catSet.has(c))) return false;
        }
        if (tagSet) {
          const tTags = (t.tag_ids ?? []) as string[];
          if (!tTags.some((tg) => tagSet.has(tg))) return false;
        }
        return true;
      });

  const visibleMap = new Map<string, T>();
  for (const t of matched) {
    if (!excluded.has(t.id)) visibleMap.set(t.id, t);
  }
  for (const t of allTools) {
    if (pinned.has(t.id)) visibleMap.set(t.id, t);
  }

  const result = Array.from(visibleMap.values());
  if (!productOrder?.length) return result;
  const rank = new Map(productOrder.map((id, i) => [id, i]));
  return result.sort(
    (a, b) =>
      (rank.get(a.id) ?? productOrder.length) -
      (rank.get(b.id) ?? productOrder.length),
  );
}
