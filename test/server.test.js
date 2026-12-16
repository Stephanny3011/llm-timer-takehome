import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createTimerServer } from '../src/server.js';

async function setup(t, options) {
  const server = createTimerServer(options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  const url = `http://127.0.0.1:${server.address().port}`;
  const request = (path, opts) => fetch(url + path, opts);
  const start = (name) => request('/api/timers', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, durationSeconds: 180 }),
  });
  return { request, start };
}

test('all actions operate on the same live timer state', async (t) => {
  const { request, start } = await setup(t);
  assert.deepEqual(await (await request('/api/timers')).json(), []);
  const created = await start('Tea');
  assert.equal(created.status, 201);
  const timer = await created.json();
  assert.equal(timer.name, 'Tea');
  const route = `/api/timers/${timer.id}`;
  const paused = await request(route + '/pause', { method: 'POST' });
  assert.equal(paused.status, 200);
  assert.equal((await paused.json()).status, 'paused');
  assert.equal((await (await request('/api/timers')).json())[0].status, 'paused');
  const cancelled = await request(route, { method: 'DELETE' });
  assert.equal(cancelled.status, 200);
  assert.deepEqual(await cancelled.json(), { id: timer.id });
  assert.deepEqual(await (await request('/api/timers')).json(), []);
});

test('rejected requests return structured errors without unintended changes', async (t) => {
  const { request, start } = await setup(t);
  const tea = await (await start('Tea')).json();
  const badRequests = [
    [() => request('/api/timers', { method: 'POST', body: '{' }), 400, 'INVALID_JSON'],
    [() => request('/api/timers', { method: 'POST', body: 'null' }), 400, 'INVALID_INPUT'],
    [() => start(' TEA '), 409, 'DUPLICATE_NAME'],
    [() => request('/api/timers/missing/pause', { method: 'POST' }), 404, 'TIMER_NOT_FOUND'],
  ];
  for (const [call, status, code] of badRequests) {
    const response = await call();
    assert.equal(response.status, status);
    const result = await response.json();
    assert.equal(result.error.code, code);
    assert.ok(result.error.message);
  }
  const timers = await (await request('/api/timers')).json();
  assert.deepEqual(timers.map(({ id, status }) => [id, status]), [[tea.id, 'running']]);
});

test('the starter only serves its known browser assets', async (t) => {
  const { request } = await setup(t);
  for (const [path, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/styles.css', 'text/css']]) {
    const response = await request(path);
    assert.equal(response.status, 200);
    assert.ok(response.headers.get('content-type').startsWith(type));
    assert.ok((await response.text()).length > 0);
  }
  const unknown = await request('/package.json');
  assert.equal(unknown.status, 404);
  assert.equal((await unknown.json()).error.code, 'NOT_FOUND');
});

const sendChat = (request, messages) => request('/api/chat', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ messages }),
});
const userMessage = { role: 'user', content: 'What timers are running?' };

test('the starter chat hook reports that no handler is connected', async (t) => {
  const { request } = await setup(t);
  const response = await sendChat(request, [userMessage]);
  assert.equal(response.status, 501);
  assert.equal((await response.json()).error.code, 'CHAT_NOT_CONFIGURED');
});

test('a connected chat handler receives the conversation and the live timer store', async (t) => {
  const messages = [userMessage, { role: 'assistant', content: 'Let me know what to check.' }, userMessage];
  const { request, start } = await setup(t, { chat: ({ messages: input, store }) => {
    assert.deepEqual(input, messages);
    return store.list().map(({ name }) => name).join(', ');
  } });
  await start('Tea');
  const response = await sendChat(request, messages);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { reply: 'Tea' });
});

test('chat rejects malformed messages without invoking the handler', async (t) => {
  const { request } = await setup(t, { chat: () => assert.fail('chat should not run') });
  const response = await sendChat(request, [{ role: 'system', content: 'Not a client role' }]);
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, 'INVALID_INPUT');
});
