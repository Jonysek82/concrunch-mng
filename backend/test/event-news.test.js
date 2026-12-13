const assert = require('node:assert/strict');
const { test } = require('node:test');
const { formatDay, getScheduleChanges, buildMoveNews, buildCancelNews } = require('../services/festival-service/src/utils/eventNews');

const published = {
  _id: '65a000000000000000000001',
  title: 'Koncert Kapela',
  status: 'published',
  day: new Date('2027-10-15T00:00:00.000Z'),
  startTime: '18:00',
  endTime: '19:00',
  location: 'Hlavní stage'
};

test('formatDay formats ISO dates in Czech style', () => {
  assert.equal(formatDay('2027-10-05'), '5. 10. 2027');
  assert.equal(formatDay(new Date('2027-10-15T00:00:00.000Z')), '15. 10. 2027');
});

test('only real changes of day, time or place count as a move', () => {
  assert.deepEqual(getScheduleChanges(published, { day: '2027-10-15', title: 'Nový název' }), []);
  const changed = getScheduleChanges(published, { day: '2027-10-16', location: 'Hlavní stage', startTime: '20:00' });
  assert.deepEqual(changed.map((c) => c.field), ['day', 'startTime']);
});

test('moving a published event builds a published auto news linked to the event', () => {
  const news = buildMoveNews(published, { day: '2027-10-16', startTime: '20:00', endTime: '21:00' });
  assert.equal(news.status, 'published');
  assert.equal(news.source, 'auto');
  assert.equal(news.trigger, 'event.moved');
  assert.equal(news.eventId, published._id);
  assert.match(news.title, /Koncert Kapela/);
  assert.match(news.content, /Původně: 15\. 10\. 2027 18:00–19:00, Hlavní stage/);
  assert.match(news.content, /Nově: 16\. 10\. 2027 20:00–21:00, Hlavní stage/);
});

test('no news for drafts, unpublishing or edits without schedule change', () => {
  assert.equal(buildMoveNews({ ...published, status: 'draft' }, { day: '2027-10-16' }), null);
  assert.equal(buildMoveNews(published, { day: '2027-10-16', status: 'draft' }), null);
  assert.equal(buildMoveNews(published, { description: 'Jiný popis' }), null);
});

test('cancelling builds news with optional reason', () => {
  const withReason = buildCancelNews(published, '  Nemoc zpěváka ');
  assert.equal(withReason.trigger, 'event.cancelled');
  assert.match(withReason.title, /^Zrušeno: Koncert Kapela$/);
  assert.match(withReason.content, /Důvod: Nemoc zpěváka$/);
  assert.doesNotMatch(buildCancelNews(published, '').content, /Důvod/);
});
