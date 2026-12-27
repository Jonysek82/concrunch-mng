import type { ReactNode } from 'react';

export const inputClass =
  'w-full rounded-lg border border-border bg-bg px-3 py-2 text-text placeholder:text-muted disabled:opacity-60';

export const buttonClass =
  'rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent disabled:cursor-not-allowed disabled:opacity-50';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  /** Povinné pole – za popiskem se zobrazí hvězdička. Povinnost samotnou hlídá validační schéma. */
  required?: boolean;
  children: ReactNode;
}

/** Popisek + vstup + chybová hláška. Obaluje jeden input / select / textarea. */
export function Field({ label, error, hint, required, children }: FieldProps) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">
        {label}
        {required && (
          <span className="ml-0.5 text-red-400" aria-hidden="true">
            *
          </span>
        )}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-red-400">
          {error}
        </span>
      )}
    </label>
  );
}

/** Vysvětlivka k hvězdičce u povinných polí. */
export function RequiredNote() {
  return (
    <p className="text-xs text-muted">
      <span className="text-red-400" aria-hidden="true">
        *
      </span>{' '}
      povinné údaje
    </p>
  );
}

export function FormMessage({
  kind,
  children,
}: {
  kind: 'success' | 'error' | 'warning';
  children: ReactNode;
}) {
  const color =
    kind === 'success'
      ? 'border-emerald-500/50 text-emerald-400'
      : kind === 'warning'
        ? 'border-amber-500/50 text-amber-400'
        : 'border-red-500/50 text-red-400';
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${color}`}>
      {children}
    </p>
  );
}
