/** Prázdné = Google přihlášení je vypnuté (zůstává přihlášení jménem a heslem). */
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

/** Oficiální rozsah festivalu ConCrunch 2026: 15.–17. 10. (formát YYYY-MM-DD). */
export const FESTIVAL_DAYS: readonly string[] = ['2026-10-15', '2026-10-16', '2026-10-17'];
export const FESTIVAL_FIRST_DAY = FESTIVAL_DAYS[0];
export const FESTIVAL_LAST_DAY = FESTIVAL_DAYS[FESTIVAL_DAYS.length - 1];

/** Termín festivalu pro hlavičku, např. "15.–17. 10." (odvozeno z FESTIVAL_DAYS). */
export const FESTIVAL_DATES_LABEL = (() => {
  const [, m1, d1] = FESTIVAL_FIRST_DAY.split('-').map(Number);
  const [, m2, d2] = FESTIVAL_LAST_DAY.split('-').map(Number);
  return m1 === m2 ? `${d1}.–${d2}. ${m1}.` : `${d1}. ${m1}. – ${d2}. ${m2}.`;
})();
