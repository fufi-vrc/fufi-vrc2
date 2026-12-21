import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderBrief,
  calculateEstimate,
  convertUsdToCurrency,
  formatCurrencyAmount,
  validateOrderForm,
} from './pricing';

const RATES = { USD: 1, EUR: 0.93, UAH: 45.2, RUB: 83 };

test('convertUsdToCurrency converts and rounds nicely for USD, EUR, UAH, and RUB', () => {
  assert.equal(convertUsdToCurrency(5, 'USD', RATES), 5);
  assert.equal(convertUsdToCurrency(5, 'EUR', RATES), 5);
  assert.equal(convertUsdToCurrency(5, 'UAH', RATES), 225);
  assert.equal(convertUsdToCurrency(5, 'RUB', RATES), 420);
  assert.equal(convertUsdToCurrency(40, 'EUR', RATES), 37);
  assert.equal(convertUsdToCurrency(40, 'UAH', RATES), 1810);
  assert.equal(convertUsdToCurrency(40, 'RUB', RATES), 3320);
  assert.equal(convertUsdToCurrency(-10, 'EUR', RATES), 0);
});

test('formatCurrencyAmount uses crisp symbols and thousand separators', () => {
  assert.equal(formatCurrencyAmount(5, 'USD'), '$5');
  assert.equal(formatCurrencyAmount(37, 'EUR'), '€37');
  assert.equal(formatCurrencyAmount(1810, 'UAH'), '1 810 ₴');
  assert.equal(formatCurrencyAmount(3320, 'RUB'), '3 320 ₽');
});

test('calculateEstimate totals tier, resolution, VRChat Ready add-on, and Fast speed option', () => {
  const normal = calculateEstimate('standard', ['vrchat-ready'], 'normal', RATES, '2k');
  assert.equal(normal.baseUsd, 8);
  assert.equal(normal.resolutionUsd, 0);
  assert.equal(normal.addonsUsd, 4);
  assert.equal(normal.speedUsd, 0);
  assert.equal(normal.totalUsd, 12);
  assert.equal(normal.turnaroundLabel, 'до 15д');
  assert.equal(normal.formatted.USD, '$12');
  assert.equal(normal.formatted.EUR, '€11');

  const standard4k = calculateEstimate('standard', [], 'normal', RATES, '4k');
  assert.equal(standard4k.resolutionUsd, 2);
  assert.equal(standard4k.resolutionIncluded, false);
  assert.equal(standard4k.totalUsd, 10);

  const premium4k = calculateEstimate('premium', [], 'normal', RATES, '4k');
  assert.equal(premium4k.resolutionUsd, 0);
  assert.equal(premium4k.resolutionIncluded, true);
  assert.equal(premium4k.totalUsd, 16);

  const fast = calculateEstimate('premium', ['vrchat-ready'], 'fast', RATES, '2k');
  assert.equal(fast.baseUsd, 16);
  assert.equal(fast.addonsUsd, 4);
  assert.equal(fast.speedUsd, 2);
  assert.equal(fast.totalUsd, 22);
  assert.equal(fast.turnaroundLabel, 'до 9д');
  assert.equal(fast.formatted.EUR, '€20');
  assert.equal(fast.formatted.RUB, '1 830 ₽');
});

test('calculateEstimate handles Custom Premium $40, 8K +$6, and deduplicates add-ons', () => {
  const est = calculateEstimate('custom', ['vrchat-ready', 'vrchat-ready'], 'normal', RATES, '8k');
  assert.equal(est.baseUsd, 40);
  assert.equal(est.resolutionUsd, 6);
  assert.equal(est.addonsUsd, 4);
  assert.equal(est.totalUsd, 50);
  assert.equal(est.formatted.USD, '$50');
  assert.equal(est.formatted.EUR, '€47');
});

test('validateOrderForm flags missing or short required fields', () => {
  const invalid = validateOrderForm({
    contact: 'a',
    avatarBase: '',
    description: 'short',
    currency: 'USD',
    tierId: 'simple',
    resolutionId: '2k',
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
    currency: 'EUR',
    tierId: 'standard',
    resolutionId: '4k',
    addonIds: ['vrchat-ready'],
    speedId: 'fast',
  });
  assert.deepEqual(valid, {});
});

test('buildOrderBrief prints speed, resolution, and all four currencies in USD/EUR/UAH/RUB order', () => {
  const text = buildOrderBrief(
    {
      tierId: 'custom',
      resolutionId: '4k',
      addonIds: ['vrchat-ready'],
      speedId: 'fast',
      currency: 'EUR',
      contact: '@buyer',
      avatarBase: 'Avali',
      description: 'Кастомный окрас под мой референс.',
    },
    RATES
  );
  assert.match(text, /Кастом Премиум/);
  assert.match(text, /Разрешение: 4K \(включено в тариф\)/);
  assert.match(text, /VRChat Ready/);
  assert.match(text, /Fast \(до 9д\)/);
  assert.match(text, /\$46 \/ €43 \/ 2 080 ₴ \/ 3 820 ₽/);
});
