import type { ApiEvent } from '@/types/api';
import type { EventType, FestivalDay, ProgramItem } from '@/types';
import type { FestivalConfig } from '@/api/events';
import { festivalDaysInRange } from '@/lib/festival';

const WEEKDAYS = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

// Den chodí z API jako ISO datum (Date v Mongu) – pracujeme s ním v UTC, stejně jako admin (slice(0, 10)).
const parseDay = (dayId: string) => {
  const [y, m, d] = dayId.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** "Pá 28.8." – popisek záložky dne */
export const dayLabel = (dayId: string) => {
  const date = new Date(parseDay(dayId));
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()}.${date.getUTCMonth() + 1}.`;
};

/** "pátek 28. srpna" – datum v detailu akce */
export const longDayLabel = (dayId: string) =>
  new Date(parseDay(dayId)).toLocaleDateString('cs-CZ', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });

/** Typ akce = první tag typu "event" (jinak první tag, jinak "Ostatní"). */
const eventType = (event: ApiEvent): EventType => {
  const tag = event.tagIds.find((t) => t.type === 'event') ?? event.tagIds[0];
  return tag ? { label: tag.name, color: tag.color } : { label: 'Ostatní' };
};

export function toProgramItem(event: ApiEvent): ProgramItem {
  // populate nefiltruje nezveřejněné účinkující, takže je schováme tady
  const performers = event.performerIds
    .filter((p) => p.published)
    .map((p) => ({ id: p._id, name: p.name, description: p.bio, avatarUrl: p.imageUrl || undefined }));

  return {
    id: event._id,
    dayId: event.day.slice(0, 10),
    startTime: event.startTime,
    endTime: event.endTime,
    type: eventType(event),
    title: event.title,
    description: event.description,
    venueName: event.location,
    performersLabel: performers.map((p) => p.name).join(', '),
    performers,
    cancelled: event.status === 'cancelled',
    cancellationReason: event.cancellationReason?.trim() || undefined,
  };
}

/**
 * Dny festivalu = nakonfigurovaný rozsah, takže den bez akcí se zobrazí jako prázdný
 * (EmptyDayInfo). Akce mimo oficiální rozsah (např. překlep v datu) přidají vlastní záložku.
 */
export function getFestivalDays(items: ProgramItem[], config?: FestivalConfig): FestivalDay[] {
  const officialDays = config ? festivalDaysInRange(config) : [];
  const ids = [...new Set([...officialDays, ...items.map((i) => i.dayId)])].sort();
  return ids.map((id) => ({ id, label: dayLabel(id) }));
}

/** Při otevření programu vybereme dnešek, pokud je mezi dny festivalu, jinak první den. */
export function defaultDayId(days: FestivalDay[]): string | undefined {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n, i) => (i === 0 ? String(n) : String(n).padStart(2, '0')))
    .join('-');
  return days.find((d) => d.id === today)?.id ?? days[0]?.id;
}
