const assert = require('node:assert/strict');
const http = require('node:http');
const { test } = require('node:test');
const createAuditMiddleware = require('../shared/auditMiddleware');

test('a committed change is still answered when the audit service is down', async (t) => {
  const previous = {
    AUDIT_SERVICE_URL: process.env.AUDIT_SERVICE_URL,
  };
  // Take a free port and close it again, so that nothing listens there.
  const unused = http.createServer();
  const port = await new Promise((resolve) => {
    unused.listen(0, '127.0.0.1', () => resolve(unused.address().port));
  });
  await new Promise((resolve) => { unused.close(resolve); });
  process.env.AUDIT_SERVICE_URL = `http://127.0.0.1:${port}`;
  t.mock.method(console, 'error', () => {});
  t.after(() => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  const body = { _id: '000000000000000000000001', status: 'cancelled' };
  let timer;
  const answer = await new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('The response was never sent')), 5000);
    const req = { body: {}, params: {}, get: () => undefined };
    const res = { statusCode: 200, json: resolve };
    createAuditMiddleware('event.cancel', 'event')(req, res, () => res.json(body));
  }).finally(() => clearTimeout(timer));

  assert.deepEqual(answer, body);
});
