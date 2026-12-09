const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const createApp = require('../services/festival-service/src/app');
const { getFestivalConfig, isFestivalDate, isValidDateOnly } = require('../services/festival-service/src/config/festival');

const listen = (server) => new Promise((resolve) => {
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

const close = (server) => new Promise((resolve) => {
  server.close(() => resolve());
  if (server.closeAllConnections) server.closeAllConnections();
});

test('festival configuration requires real inclusive ISO date bounds', () => {
  const config = getFestivalConfig({
    FESTIVAL_START_DATE: '2027-10-15',
    FESTIVAL_END_DATE: '2027-10-17'
  });

  assert.deepEqual(config, { startDate: '2027-10-15', endDate: '2027-10-17' });
  assert.equal(isFestivalDate('2027-10-15', config), true);
  assert.equal(isFestivalDate('2027-10-17', config), true);
  assert.equal(isFestivalDate('2027-10-18', config), false);
  assert.equal(isValidDateOnly('2027-02-29'), false);
  assert.throws(() => getFestivalConfig({
    FESTIVAL_START_DATE: '2027-10-18',
    FESTIVAL_END_DATE: '2027-10-17'
  }), /on or before/);
});

test('festival date configuration is publicly available through the events API', async (t) => {
  const previous = {
    FESTIVAL_START_DATE: process.env.FESTIVAL_START_DATE,
    FESTIVAL_END_DATE: process.env.FESTIVAL_END_DATE
  };
  process.env.FESTIVAL_START_DATE = '2027-10-15';
  process.env.FESTIVAL_END_DATE = '2027-10-17';
  const server = http.createServer(createApp());
  const port = await listen(server);

  t.after(async () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await close(server);
  });

  const response = await fetch(`http://127.0.0.1:${port}/api/events/config`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { startDate: '2027-10-15', endDate: '2027-10-17' });
});
