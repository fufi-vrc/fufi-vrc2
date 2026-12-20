import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderBrief,
  calculateEstimate,
  convertUsdToCurrency,
  formatCurrencyAmount,
  validateOrderForm,
} from './pricing';

const RATES = { USD: 1, UAH: 41.5, RUB: 92 };

test('convertUsdToCurrency converts and rounds nicely for USD, UAH, and RUB', () => {
  assert.equal(convertUsdToCurrency(5, 'USD', RATES), 5);
  assert.equal(convertUsdToCurrency(5, 'UAH', RATES), 210);
  assert.equal(convertUsdToCurrency(5, 'RUB', RATES), 460);
  assert.equal(convertUsdToCurrency(40, 'UAH', RATES), 1660);
  assert.equal(convertUsdToCurrency(40, 'RUB', RATES), 3680);
  assert.equal(convertUsdToCurrency(-10, 'UAH', RATES), 0);
});

test('formatCurrencyAmount uses crisp symbols and thousand separators', () => {
  assert.equal(formatCurrencyAmount(5, 'USD'), '$5');
  assert.equal(formatCurrencyAmount(1660, 'UAH'), '1 660 ₴');
  assert.equal(formatCurrencyAmount(3680, 'RUB'), '3 680 ₽');
});

test('calculateEstimate totals tier, VRChat Ready add-on, and Fast speed option', () => {
  const normal = calculateEstimate('standard', ['vrchat-ready'], 'normal', RATES);
  assert.equal(normal.baseUsd, 8);
  assert.equal(normal.addonsUsd, 4);
  assert.equal(normal.speedUsd, 0);
  assert.equal(normal.totalUsd, 12);
  assert.equal(normal.turnaroundLabel, 'до 15д');
  assert.equal(normal.formatted.USD, '$12');

  const fast = calculateEstimate('premium', ['vrchat-ready'], 'fast', RATES);
  assert.equal(fast.baseUsd, 16);
  assert.equal(fast.addonsUsd, 4);
  assert.equal(fast.speedUsd, 2);
  assert.equal(fast.totalUsd, 22);
  assert.equal(fast.turnaroundLabel, 'до 9д');
  assert.equal(fast.formatted.RUB, '2 020 ₽');
});

test('calculateEstimate handles Custom Premium $40 and deduplicates add-ons', () => {
  const est = calculateEstimate('custom', ['vrchat-ready', 'vrchat-ready'], 'normal', RATES);
  assert.equal(est.baseUsd, 40);
  assert.equal(est.addonsUsd, 4);
  assert.equal(est.totalUsd, 44);
  assert.equal(est.formatted.USD, '$44');
});

test('validateOrderForm flags missing or short required fields', () => {
  const invalid = validateOrderForm({
    contact: 'a',
    avatarBase: '',
    description: 'short',
    currency: 'USD',
    tierId: 'simple',
    addonIds: [],
    speedId: 'normal',
  });
  assert.ok(invalid.contact);
  assert.ok(invalid.avatarBase);
  assert.ok(invalid.description);

  const valid = validateOrderForm({
    contact: '@fox_user',
    avatarBase: 'Rexouium',
    description: 'Черно-белая текстура с простыми пятнами.',
    currency: 'RUB',
    tierId: 'standard',
    addonIds: ['vrchat-ready'],
    speedId: 'fast',
  });
  assert.deepEqual(valid, {});
});

test('buildOrderBrief excludes KuroTex and prints speed and all three currencies', () => {
  const text = buildOrderBrief(
    {
      tierId: 'custom',
      addonIds: ['vrchat-ready'],
      speedId: 'fast',
      currency: 'UAH',
      contact: '@buyer',
      avatarBase: 'Avali',
      description: 'Кастомный окрас под мой референс.',
    },
    RATES
  );
  assert.doesNotMatch(text, /KuroTex/i);
  assert.match(text, /Кастом Премиум/);
  assert.match(text, /VRChat Ready/);
  assert.match(text, /Fast \(до 9д\)/);
  assert.match(text, /\$46/);
  assert.match(text, /1 910 ₴/);
  assert.match(text, /4 230 ₽/);
});
