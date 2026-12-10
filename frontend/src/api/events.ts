import { api, ApiError, apiDelete, apiPatch, apiPost, apiPut } from './client';
import type { ApiEvent, EventInput } from '@/types/api';

export interface FestivalConfig {
  startDate: string;
  endDate: string;
}

export const getFestivalConfig = () => api<FestivalConfig>('/events/config');

/**
 * Veřejný program. Backend (GET /api/events) vrací akce ve stavu published i cancelled.
 * Zrušené akce zůstávají v programu viditelné (s označením „Zrušeno“), aby návštěvníci věděli,
 * že se nekonají; koncepty backend nevrací, pro jistotu je ale odfiltrujeme i tady.
 */
export const getProgram = async () =>
  (await api<ApiEvent[]>('/events')).filter((e) => e.status === 'published' || e.status === 'cancelled');

/** Detail akce pro návštěvníka (GET /api/events/:id); koncept se chová jako neexistující. */
export const getProgramEvent = async (id: string) => {
  const event = await api<ApiEvent>(`/events/${id}`);
  if (event.status === 'draft') throw new ApiError(404, 'Akce nebyla nalezena');
  return event;
};

export const getEventsAdmin = () => api<ApiEvent[]>('/events/admin');
export const createEvent = (input: EventInput) => apiPost<ApiEvent>('/events', input);
export const updateEvent = (id: string, input: Partial<EventInput>) =>
  apiPut<ApiEvent>(`/events/${id}`, input);
export const deleteEvent = (id: string) => apiDelete<{ message: string }>(`/events/${id}`);

/** US5 Zrušení akce – PATCH /api/events/:id/cancel (důvod je nepovinný). */
export const cancelEvent = (id: string, cancellationReason?: string) =>
  apiPatch<ApiEvent>(`/events/${id}/cancel`, { cancellationReason: cancellationReason?.trim() || '' });
