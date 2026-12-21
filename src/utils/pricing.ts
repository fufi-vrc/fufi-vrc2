import {
  ADDONS,
  CURRENCY_META,
  DEFAULT_RATES,
  PRICE_TIERS,
  RESOLUTION_OPTIONS,
  SPEED_OPTIONS,
  type CurrencyCode,
  type CurrencyRates,
  type ResolutionId,
  type SpeedId,
  type TierId,
} from '../data/catalog';

export interface EstimateResult {
  tierId: TierId;
  tierName: string;
  baseUsd: number;
  resolutionId: ResolutionId;
  resolutionLabel: string;
  resolutionUsd: number;
  resolutionIncluded: boolean;
  addonsUsd: number;
  speedId: SpeedId;
  speedName: string;
  speedUsd: number;
  totalUsd: number;
  converted: Record<CurrencyCode, number>;
  formatted: Record<CurrencyCode, string>;
  turnaroundLabel: string;
  selectedAddonNames: string[];
}

export interface OrderFormValues {
  contact: string;
  avatarBase: string;
  description: string;
  currency: CurrencyCode;
  tierId: TierId;
  resolutionId?: ResolutionId;
  addonIds: string[];
  speedId: SpeedId;
}

export interface OrderValidationErrors {
  contact?: string;
  avatarBase?: string;
  description?: string;
}

export function roundByStep(value: number, step: number): number {
  if (step <= 1) {
    return Math.round(value * 100) / 100;
  }
  return Math.round(value / step) * step;
}

export function convertUsdToCurrency(
  usd: number,
  currency: CurrencyCode,
  rates: CurrencyRates = DEFAULT_RATES
): number {
  if (!Number.isFinite(usd) || usd < 0) return 0;
  const rate = rates[currency] ?? DEFAULT_RATES[currency];
  if (currency === 'USD') {
    return Math.round(usd * 100) / 100;
  }
  const raw = usd * rate;
  if (currency === 'EUR') {
    return Number.isInteger(usd) ? Math.round(raw) : Math.round(raw * 100) / 100;
  }
  const step = CURRENCY_META[currency].roundStep;
  return roundByStep(raw, step);
}

export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const { symbol } = CURRENCY_META[currency];
  if (currency === 'USD' || currency === 'EUR') {
    const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    return `${symbol}${formatted}`;
  }
  const intValue = Math.round(amount);
  const spaced = intValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${spaced} ${symbol}`;
}

export function formatUsdInCurrency(
  usd: number,
  currency: CurrencyCode,
  rates: CurrencyRates = DEFAULT_RATES,
  prefix?: string
): string {
  const converted = convertUsdToCurrency(usd, currency, rates);
  const text = formatCurrencyAmount(converted, currency);
  return prefix ? `${prefix} ${text}` : text;
}

export function getResolutionPricing(
  resolutionId: ResolutionId,
  tierId: TierId
): { priceUsd: number; included: boolean; label: string } {
  const option =
    RESOLUTION_OPTIONS.find((item) => item.id === resolutionId) ?? RESOLUTION_OPTIONS[0];
  const includedInTier =
    option.id === '4k' && (tierId === 'premium' || tierId === 'custom');
  return {
    priceUsd: includedInTier ? 0 : option.priceUsd,
    included: includedInTier,
    label: option.label,
  };
}

export function calculateEstimate(
  tierId: TierId,
  addonIds: string[],
  speedId: SpeedId = 'normal',
  rates: CurrencyRates = DEFAULT_RATES,
  resolutionId: ResolutionId = '2k'
): EstimateResult {
  const tier = PRICE_TIERS.find((t) => t.id === tierId) ?? PRICE_TIERS[0];
  const uniqueAddonIds = Array.from(new Set(addonIds));
  const selectedAddons = ADDONS.filter((a) => uniqueAddonIds.includes(a.id));
  const speed = SPEED_OPTIONS.find((s) => s.id === speedId) ?? SPEED_OPTIONS[0];
  const resolution = getResolutionPricing(resolutionId, tier.id);

  const addonsUsd = selectedAddons.reduce((sum, item) => sum + item.priceUsd, 0);
  const speedUsd = speed.priceUsd;
  const totalUsd = Math.round((tier.priceUsd + resolution.priceUsd + addonsUsd + speedUsd) * 100) / 100;

  const converted: Record<CurrencyCode, number> = {
    USD: convertUsdToCurrency(totalUsd, 'USD', rates),
    EUR: convertUsdToCurrency(totalUsd, 'EUR', rates),
    UAH: convertUsdToCurrency(totalUsd, 'UAH', rates),
    RUB: convertUsdToCurrency(totalUsd, 'RUB', rates),
  };

  const formatted: Record<CurrencyCode, string> = {
    USD: formatCurrencyAmount(converted.USD, 'USD'),
    EUR: formatCurrencyAmount(converted.EUR, 'EUR'),
    UAH: formatCurrencyAmount(converted.UAH, 'UAH'),
    RUB: formatCurrencyAmount(converted.RUB, 'RUB'),
  };

  return {
    tierId: tier.id,
    tierName: tier.name,
    baseUsd: tier.priceUsd,
    resolutionId: resolutionId,
    resolutionLabel: resolution.label,
    resolutionUsd: resolution.priceUsd,
    resolutionIncluded: resolution.included,
    addonsUsd,
    speedId: speed.id,
    speedName: speed.id === 'fast' ? 'Fast (до 8д)' : 'Standart (до 14д)',
    speedUsd,
    totalUsd,
    converted,
    formatted,
    turnaroundLabel: speed.deadlineLabel,
    selectedAddonNames: selectedAddons.map((a) => a.name),
  };
}

export function validateOrderForm(values: OrderFormValues): OrderValidationErrors {
  const errors: OrderValidationErrors = {};
  if (!values.contact.trim() || values.contact.trim().length < 3) {
    errors.contact = 'Укажите ваш Telegram или Discord (минимум 3 символа).';
  }
  if (!values.avatarBase.trim()) {
    errors.avatarBase = 'Напишите название базы аватара (например, Rexouium или Novabeast).';
  }
  if (!values.description.trim() || values.description.trim().length < 10) {
    errors.description = 'Коротко опишите желаемый окрас или детали (от 10 символов).';
  }
  return errors;
}

export function buildOrderBrief(
  values: Partial<OrderFormValues> & {
    tierId: TierId;
    resolutionId?: ResolutionId;
    addonIds: string[];
    speedId?: SpeedId;
    currency: CurrencyCode;
  },
  rates: CurrencyRates = DEFAULT_RATES
): string {
  const speedId = values.speedId ?? 'normal';
  const resolutionId = values.resolutionId ?? '2k';
  const estimate = calculateEstimate(tierIdForBrief(values.tierId), values.addonIds, speedId, rates, resolutionId);

  const resPriceSuffix = estimate.resolutionIncluded
    ? ' (включено в тариф)'
    : estimate.resolutionUsd > 0
      ? ` (+${formatUsdInCurrency(estimate.resolutionUsd, 'USD', rates)})`
      : ' ($0)';

  const lines = [
    'Заявка на текстуру VRChat',
    `Уровень: ${estimate.tierName} (${formatUsdInCurrency(estimate.baseUsd, 'USD', rates)})`,
    `Разрешение: ${estimate.resolutionLabel}${resPriceSuffix}`,
    `Скорость: ${estimate.speedName}${estimate.speedUsd > 0 ? ` (+${formatUsdInCurrency(estimate.speedUsd, 'USD', rates)})` : ' ($0)'}`,
    estimate.selectedAddonNames.length > 0
      ? `Опции: ${estimate.selectedAddonNames.join(', ')}`
      : 'Опции: без доп. опций',
    `Ориентир по цене: ${estimate.formatted[values.currency]} (${estimate.formatted.USD} / ${estimate.formatted.EUR} / ${estimate.formatted.UAH} / ${estimate.formatted.RUB})`,
    `Срок: ${estimate.turnaroundLabel}`,
  ];

  if (values.avatarBase?.trim()) {
    lines.push(`База: ${values.avatarBase.trim()}`);
  }
  if (values.contact?.trim()) {
    lines.push(`Контакт: ${values.contact.trim()}`);
  }
  if (values.description?.trim()) {
    lines.push(`Пожелания: ${values.description.trim()}`);
  }

  return lines.join('\n');
}

function tierIdForBrief(tierId: TierId): TierId {
  return tierId;
}
