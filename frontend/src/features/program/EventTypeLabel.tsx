import type { EventType } from '@/types';

export function EventTypeLabel({ type }: { type: EventType }) {
  return (
    <p
      className="text-xs font-bold uppercase text-muted"
      style={type.color ? { color: type.color } : undefined}
    >
      {type.label}
    </p>
  );
}

/** Štítek u zrušené akce (US5). */
export function CancelledBadge() {
  return (
    <span className="rounded-full border border-red-500/60 px-2 py-0.5 text-xs font-bold uppercase text-red-400">
      Zrušeno
    </span>
  );
}
