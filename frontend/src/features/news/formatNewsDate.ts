/** Datum a čas publikace aktuality ve tvaru „13. 12. 18:51“ (bez roku). */
export const formatNewsDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString('cs-CZ', {
        day: 'numeric',
        month: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
