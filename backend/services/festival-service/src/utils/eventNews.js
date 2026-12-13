// Automatické aktuality při přesunu nebo zrušení akce (BUC US6).
// Záměrně bez závislostí (mongoose, express), aby šly snadno otestovat.

// Údaje, jejichž změna je pro návštěvníka „přesun“ akce a vygeneruje aktualitu.
const SCHEDULE_FIELDS = Object.freeze(['day', 'startTime', 'endTime', 'location']);

const toDayKey = (value) => {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
};

// 2027-10-15 → 15. 10. 2027
const formatDay = (value) => {
  const key = toDayKey(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return key;
  return `${Number(match[3])}. ${Number(match[2])}. ${match[1]}`;
};

const normalize = (field, value) => (field === 'day' ? toDayKey(value) : String(value ?? '').trim());

// Vrátí seznam změněných údajů termínu/místa: [{ field, from, to }].
// `before` = uložená akce, `changes` = pole z požadavku (pickEventChanges).
const getScheduleChanges = (before = {}, changes = {}) =>
  SCHEDULE_FIELDS
    .filter((field) => changes[field] !== undefined)
    .filter((field) => normalize(field, before[field]) !== normalize(field, changes[field]))
    .map((field) => ({ field, from: before[field], to: changes[field] }));

const describeSchedule = (event) =>
  `${formatDay(event.day)} ${event.startTime}–${event.endTime}, ${event.location}`;

// Aktualita při přesunu akce. Vrací null, když se nic z termínu/místa nezměnilo
// nebo akce není veřejná (koncept návštěvník nevidí, takže o něm nic nehlásíme).
const buildMoveNews = (before, changes) => {
  if (!before || before.status !== 'published') return null;
  if (changes.status === 'draft') return null;
  const changed = getScheduleChanges(before, changes);
  if (changed.length === 0) return null;

  const after = { ...before, ...changes };
  return {
    title: `Změna v programu: ${before.title}`,
    content: `Akce „${before.title}“ se přesouvá. Původně: ${describeSchedule(before)}. Nově: ${describeSchedule(after)}.`,
    status: 'published',
    source: 'auto',
    trigger: 'event.moved',
    eventId: before._id
  };
};

// Aktualita při zrušení akce. Zrušit jde jen zveřejněnou akci (koncept vrací 409).
const buildCancelNews = (event, cancellationReason = '') => {
  if (!event) return null;
  const reason = String(cancellationReason || '').trim();
  return {
    title: `Zrušeno: ${event.title}`,
    content: `Akce „${event.title}“ (${describeSchedule(event)}) je zrušená.${reason ? ` Důvod: ${reason}` : ''}`,
    status: 'published',
    source: 'auto',
    trigger: 'event.cancelled',
    eventId: event._id
  };
};

module.exports = {
  SCHEDULE_FIELDS,
  formatDay,
  getScheduleChanges,
  buildMoveNews,
  buildCancelNews
};
