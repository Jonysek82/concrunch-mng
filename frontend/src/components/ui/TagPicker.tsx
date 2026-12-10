import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import type { ApiTag } from '@/types/api';
import { readableTextColor } from '@/lib/tags';

interface Props {
  legend: string;
  tags: ApiTag[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  isLoading?: boolean;
  error?: string;
  /** Hláška při prázdném seznamu; výchozí odkazuje na vytvoření tagu v administraci. */
  empty?: ReactNode;
  /** Tagy, které k tomuto typu záznamu nepatří, ale jsou přiřazené – označíme je, aby šly odebrat. */
  foreignIds?: ReadonlySet<string>;
}

/** Výběr tagů ve formuláři – klikací barevné čipy (vícenásobný výběr). */
export function TagPicker({ legend, tags, value, onChange, disabled, isLoading, error, empty, foreignIds }: Props) {
  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      {isLoading && <p className="text-sm text-muted">Načítání…</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!isLoading && !error && tags.length === 0 && (
        <p className="text-sm text-muted">
          {empty ?? (
            <>
              Zatím nejsou vytvořené tagy.{' '}
              <Link to="/admin/tagy" className="text-accent underline">
                Vytvořit tag
              </Link>
            </>
          )}
        </p>
      )}
      <ul className="flex flex-wrap gap-2">
        {tags.map((t) => {
          const selected = value.includes(t._id);
          return (
            <li key={t._id}>
              <button
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => toggle(t._id)}
                className={clsx(
                  'rounded-full border px-3 py-1 text-sm font-medium transition-colors disabled:opacity-60',
                  !selected && 'bg-transparent text-text hover:bg-border/40',
                )}
                style={
                  selected
                    ? { backgroundColor: t.color, borderColor: t.color, color: readableTextColor(t.color) }
                    : { borderColor: t.color }
                }
              >
                {selected && '✓ '}
                {t.name}
                {foreignIds?.has(t._id) && (
                  <span className="ml-1 text-xs font-normal opacity-80" title="Tag je jiného typu, než patří k tomuto záznamu">
                    (jiný typ)
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {value.length > 0 && (
        <p className="mt-1 text-xs text-muted">Vybráno: {value.length}</p>
      )}
    </fieldset>
  );
}
