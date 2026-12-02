import type { ApiTag } from '@/types/api';

/** Malý barevný štítek tagu (jen zobrazení). */
export function TagChip({ tag }: { tag: Pick<ApiTag, 'name' | 'color'> }) {
  return (
    <span
      className="inline-block rounded-full border px-2 py-0.5 text-xs font-medium"
      style={{ borderColor: tag.color, backgroundColor: `${tag.color}26` }}
    >
      {tag.name}
    </span>
  );
}
