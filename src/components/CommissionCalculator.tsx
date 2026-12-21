import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  ADDONS,
  CURRENCY_ORDER,
  PRICE_TIERS,
  SPEED_OPTIONS,
  type CurrencyCode,
  type CurrencyRates,
  type SpeedId,
  type TierId,
} from '../data/catalog';
import {
  buildOrderBrief,
  calculateEstimate,
  formatUsdInCurrency,
} from '../utils/pricing';
import { PanelSnow } from './PanelSnow';

interface CommissionCalculatorProps {
  tierId: TierId;
  onTierChange: (tierId: TierId) => void;
  addonIds: string[];
  onToggleAddon: (addonId: string) => void;
  speedId: SpeedId;
  onSpeedChange: (speedId: SpeedId) => void;
  currency: CurrencyCode;
  rates: CurrencyRates;
  onOpenOrderModal: () => void;
}

export function CommissionCalculator({
  tierId,
  onTierChange,
  addonIds,
  onToggleAddon,
  speedId,
  onSpeedChange,
  currency,
  rates,
  onOpenOrderModal,
}: CommissionCalculatorProps) {
  const [copied, setCopied] = useState(false);

  const estimate = calculateEstimate(tierId, addonIds, speedId, rates);

  const handleCopyBrief = async () => {
    const brief = buildOrderBrief({ tierId, addonIds, speedId, currency }, rates);
    try {
      await navigator.clipboard.writeText(brief);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const secondaryCurrencies: CurrencyCode[] = CURRENCY_ORDER.filter((code) => code !== currency);

  return (
    <div className="glass-panel-glow relative rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <PanelSnow variant="wide" />
      <div className="lg:col-span-7 space-y-7">
        {/* 1. Complexity tiers — larger buttons with full descriptions */}
        <div>
          <p className="text-xs font-medium text-zinc-400 mb-3">1. Уровень сложности</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PRICE_TIERS.map((tier) => {
              const active = tier.id === tierId;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onTierChange(tier.id)}
                  aria-pressed={active}
                  className={`flex flex-col justify-between items-start gap-2.5 rounded-2xl p-4 sm:p-5 text-left transition-all duration-200 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    active
                      ? 'bg-white text-zinc-950 border-white shadow-[0_0_32px_-6px_rgba(255,255,255,0.72)] scale-[1.01]'
                      : 'bg-white/[0.035] text-zinc-200 border-white/12 hover:bg-white/[0.09] hover:border-white/35 hover:scale-[1.015] hover:shadow-[0_10px_30px_-14px_rgba(255,255,255,0.3)]'
                  }`}
                >
                  <div className="flex w-full items-baseline justify-between gap-3">
                    <span className="font-display text-sm sm:text-base font-semibold">
                      {tier.name}
                    </span>
                    <span
                      className={`font-mono tabular-nums text-sm sm:text-base font-semibold whitespace-nowrap shrink-0 ${
                        active ? 'text-zinc-900' : 'text-white'
                      }`}
                    >
                      {formatUsdInCurrency(tier.priceUsd, currency, rates)}
                    </span>
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      active ? 'text-zinc-700' : 'text-zinc-400'
                    }`}
                  >
                    {tier.shortDesc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Speed selector (Normal $0 default / Fast +$2) */}
        <div>
          <p className="text-xs font-medium text-zinc-400 mb-3">2. Скорость выполнения</p>
          <div
            role="radiogroup"
            aria-label="Скорость выполнения"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {SPEED_OPTIONS.map((option) => {
              const selected = option.id === speedId;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSpeedChange(option.id)}
                  className={`flex items-start justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    selected
                      ? 'bg-white/[0.13] border-white/50 text-white shadow-[0_0_26px_-10px_rgba(255,255,255,0.45)]'
                      : 'bg-white/[0.025] border-white/12 text-zinc-300 hover:bg-white/[0.08] hover:border-white/30 hover:scale-[1.015]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-white">
                      {option.name}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {option.description}
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 mt-0.5 ${
                      selected ? 'text-white' : 'text-zinc-400'
                    }`}
                  >
                    {option.priceUsd === 0
                      ? formatUsdInCurrency(0, currency, rates)
                      : `+${formatUsdInCurrency(option.priceUsd, currency, rates)}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Additional option: VRChat Ready */}
        <div>
          <p className="text-xs font-medium text-zinc-400 mb-3">3. Дополнительная опция</p>
          <div className="grid grid-cols-1 gap-3">
            {ADDONS.map((addon) => {
              const checked = addonIds.includes(addon.id);
              return (
                <button
                  key={addon.id}
                  type="button"
                  onClick={() => onToggleAddon(addon.id)}
                  aria-pressed={checked}
                  className={`flex items-start justify-between gap-4 rounded-2xl p-4 text-left transition-all duration-200 cursor-pointer border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    checked
                      ? 'bg-white/[0.13] border-white/50 text-white shadow-[0_0_26px_-10px_rgba(255,255,255,0.45)]'
                      : 'bg-white/[0.025] border-white/12 text-zinc-300 hover:bg-white/[0.08] hover:border-white/30 hover:scale-[1.01]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-white">
                      {addon.name}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {addon.description}
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 mt-0.5 ${
                      checked ? 'text-white' : 'text-zinc-400'
                    }`}
                  >
                    +{formatUsdInCurrency(addon.priceUsd, currency, rates)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live estimate summary column */}
      <div className="lg:col-span-5 lg:pl-6 lg:border-l lg:border-white/10 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Предварительный расчёт</span>
            <span>Срок: {estimate.turnaroundLabel}</span>
          </div>

          <div
            key={`${currency}-${estimate.totalUsd}`}
            data-testid="calculator-total"
            className="animate-price-pop font-display text-4xl sm:text-5xl font-semibold tracking-tight text-white tabular-nums"
          >
            {estimate.formatted[currency]}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-zinc-400">
            {secondaryCurrencies.map((code) => (
              <span key={code}>≈ {estimate.formatted[code]}</span>
            ))}
          </div>

          <dl className="divide-y divide-white/10 border-t border-white/10 text-xs pt-1">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-400">Уровень «{estimate.tierName}»</dt>
              <dd className="font-mono tabular-nums text-zinc-200">
                {formatUsdInCurrency(estimate.baseUsd, currency, rates)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-400">Скорость: {estimate.speedName}</dt>
              <dd className="font-mono tabular-nums text-zinc-200">
                {estimate.speedUsd > 0
                  ? `+${formatUsdInCurrency(estimate.speedUsd, currency, rates)}`
                  : formatUsdInCurrency(0, currency, rates)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-zinc-400">VRChat Ready</dt>
              <dd className="font-mono tabular-nums text-zinc-200">
                {estimate.addonsUsd > 0
                  ? `+${formatUsdInCurrency(estimate.addonsUsd, currency, rates)}`
                  : '—'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onOpenOrderModal}
            className="btn-primary-glow inline-flex w-full items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-zinc-200 hover:scale-[1.015] active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Оформить заявку
          </button>
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-zinc-200 transition-all hover:bg-white/[0.1] hover:border-white/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Расчёт скопирован' : 'Скопировать расчёт'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
