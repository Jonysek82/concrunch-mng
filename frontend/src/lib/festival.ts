import type { FestivalConfig } from '@/api/events';

const formatDate = (value: string, withYear: boolean) =>
  new Date(`${value}T00:00:00.000Z`).toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  });

/** Rozsah festivalu, např. „15. 10.–17. 10." (s rokem: „15. 10. 2026–17. 10. 2026"). */
export const formatFestivalDateRange = ({ startDate, endDate }: FestivalConfig, withYear = true) =>
  `${formatDate(startDate, withYear)}–${formatDate(endDate, withYear)}`;

export const festivalDaysInRange = ({ startDate, endDate }: FestivalConfig) => {
  const days: string[] = [];
  const current = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  while (current <= end) {
    days.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return days;
};
