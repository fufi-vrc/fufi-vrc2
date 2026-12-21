import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderPayload,
  isValidOrderEndpoint,
  submitOrderToWorker,
} from './orderClient';

test('isValidOrderEndpoint permits https and localhost only', () => {
  assert.equal(isValidOrderEndpoint('https://vrchat-orders.example.workers.dev'), true);
  assert.equal(isValidOrderEndpoint('http://localhost:8787'), true);
  assert.equal(isValidOrderEndpoint('http://127.0.0.1:8787'), true);
  assert.equal(isValidOrderEndpoint('http://insecure.example.com'), false);
  assert.equal(isValidOrderEndpoint('javascript:alert(1)'), false);
  assert.equal(isValidOrderEndpoint(''), false);
});

test('buildOrderPayload trims fields and deduplicates addonIds', () => {
  const payload = buildOrderPayload({
    contact: '  @fox  ',
    avatarBase: '  Rexouium ',
    description: '  Хочу чёрно-белый окрас.  ',
    tierId: 'standard',
    resolutionId: '4k',
    addonIds: ['vrchat-ready', 'vrchat-ready'],
    speedId: 'fast',
    currency: 'UAH',
    website: '',
  });
  assert.equal(payload.contact, '@fox');
  assert.equal(payload.avatarBase, 'Rexouium');
  assert.equal(payload.description, 'Хочу чёрно-белый окрас.');
  assert.equal(payload.resolutionId, '4k');
  assert.deepEqual(payload.addonIds, ['vrchat-ready']);
  assert.equal(payload.website, '');
});

test('submitOrderToWorker rejects unconfigured endpoint without calling fetch', async () => {
  let called = false;
  const mockFetch = (async () => {
    called = true;
    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  const result = await submitOrderToWorker(
    '',
    buildOrderPayload({
      contact: '@fox',
      avatarBase: 'Avali',
      description: 'Тестовое описание заявки.',
      tierId: 'simple',
      addonIds: [],
      speedId: 'normal',
      currency: 'USD',
    }),
    mockFetch
  );
  assert.equal(result.ok, false);
  assert.equal(called, false);
});

test('submitOrderToWorker posts JSON and returns ok on 200 response', async () => {
  let capturedUrl = '';
  let capturedMethod = '';
  let capturedBody = '';

  const mockFetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(url);
    capturedMethod = init?.method ?? '';
    capturedBody = typeof init?.body === 'string' ? init.body : '';
    return new Response(JSON.stringify({ ok: true, channels: ['telegram'] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  const payload = buildOrderPayload({
    contact: '@buyer',
    avatarBase: 'Novabeast',
    description: 'Окрас в тёмных тонах с белыми полосами.',
    tierId: 'premium',
    addonIds: ['vrchat-ready'],
    speedId: 'fast',
    currency: 'RUB',
  });

  const result = await submitOrderToWorker(
    'https://vrchat-orders.example.workers.dev',
    payload,
    mockFetch
  );
  assert.equal(result.ok, true);
  assert.equal(capturedUrl, 'https://vrchat-orders.example.workers.dev');
  assert.equal(capturedMethod, 'POST');
  assert.deepEqual(JSON.parse(capturedBody), payload);
});

test('submitOrderToWorker returns friendly Russian messages on 429 and network failure', async () => {
  const rateLimited = await submitOrderToWorker(
    'https://vrchat-orders.example.workers.dev',
    buildOrderPayload({
      contact: '@buyer',
      avatarBase: 'Mayu',
      description: 'Описание минимум 10 символов.',
      tierId: 'standard',
      addonIds: [],
      speedId: 'normal',
      currency: 'USD',
    }),
    (async () =>
      new Response(JSON.stringify({ ok: false, error: 'Слишком много заявок.' }), {
        status: 429,
      })) as typeof fetch
  );
  assert.equal(rateLimited.ok, false);
  assert.match(rateLimited.error ?? '', /Слишком много/);

  const offline = await submitOrderToWorker(
    'https://vrchat-orders.example.workers.dev',
    buildOrderPayload({
      contact: '@buyer',
      avatarBase: 'Mayu',
      description: 'Описание минимум 10 символов.',
      tierId: 'standard',
      addonIds: [],
      speedId: 'normal',
      currency: 'USD',
    }),
    (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch
  );
  assert.equal(offline.ok, false);
  assert.match(offline.error ?? '', /Нет соединения/);
});
