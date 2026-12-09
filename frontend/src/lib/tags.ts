import type { ApiTag } from '@/types/api';

type Tagged = { tagIds?: (ApiTag | null)[] };

/** Čitelná barva textu (černá/bílá) pro pozadí zadané hex barvou tagu. */
export function readableTextColor(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '#ffffff';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1b1626' : '#ffffff';
}

/** Populovaný tag z API (může být null, pokud byl tag smazán). */
export const tagsOf = (item: Tagged): ApiTag[] => (item.tagIds ?? []).filter((t): t is ApiTag => !!t);

/** Unikátní tagy použité v seznamu položek, seřazené podle názvu – nabídka pro filtr. */
export function uniqueTags<T extends Tagged>(items: readonly T[]): ApiTag[] {
  const map = new Map<string, ApiTag>();
  items.forEach((i) => tagsOf(i).forEach((t) => map.set(t._id, t)));
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'cs'));
}

/** Položka projde, pokud má alespoň jeden z vybraných tagů (bez výběru projdou všechny). */
export function filterByTags<T extends Tagged>(items: T[], selected: string[]): T[] {
  if (selected.length === 0) return items;
  return items.filter((i) => tagsOf(i).some((t) => selected.includes(t._id)));
}
