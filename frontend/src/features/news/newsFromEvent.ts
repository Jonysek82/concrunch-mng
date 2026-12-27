import type { ApiEvent } from '@/types/api';
import { longDayLabel } from '@/features/program/mapEvent';

/** US6 „Vygenerovat z akce“ – návrh nadpisu a textu aktuality podle stavu akce. */
export function newsDraftFromEvent(event: ApiEvent): { title: string; content: string } {
  const when = `${longDayLabel(event.day.slice(0, 10))}, ${event.startTime}–${event.endTime}`;
  const where = event.location ? `, ${event.location}` : '';

  if (event.status === 'cancelled') {
    const reason = event.cancellationReason ? ` Důvod: ${event.cancellationReason}` : '';
    return {
      title: `Zrušeno: ${event.title}`,
      content: `Akce „${event.title}“ se ruší. Původní termín: ${when}${where}.${reason}`,
    };
  }
  return {
    title: `Změna v programu: ${event.title}`,
    content: `Akce „${event.title}“ – aktuální termín: ${when}${where}.`,
  };
}
