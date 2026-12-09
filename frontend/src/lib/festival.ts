import type { FestivalConfig } from '@/api/events';

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00.000Z`).toLocaleDateString('cs-CZ', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatFestivalDateRange = ({ startDate, endDate }: FestivalConfig) =>
  `${formatDate(startDate)}–${formatDate(endDate)}`;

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
