import clsx from 'clsx';
import type { ApiTag } from '@/types/api';
import { readableTextColor } from '@/lib/tags';

interface Props {
  tags: ApiTag[];
  value: string[];
  onChange: (value: string[]) => void;
}

/** Filtr podle tagů – čipy s vícenásobným výběrem (položka projde, má-li aspoň jeden vybraný tag). */
export function TagFilter({ tags, value, onChange }: Props) {
  if (tags.length === 0) return null;
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtr podle tagů">
      {tags.map((t) => {
        const selected = value.includes(t._id);
        return (
          <button
            key={t._id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(t._id)}
            className={clsx(
              'rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
              !selected && 'bg-transparent text-text hover:bg-border/40',
            )}
            style={
              selected
                ? { backgroundColor: t.color, borderColor: t.color, color: readableTextColor(t.color) }
                : { borderColor: t.color }
            }
          >
            {t.name}
          </button>
        );
      })}
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          className="text-xs text-muted underline hover:text-text"
        >
          Zrušit filtr
        </button>
      )}
    </div>
  );
}
