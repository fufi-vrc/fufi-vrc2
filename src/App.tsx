import { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Copy } from 'lucide-react';
import { AnimatedBackdrop } from './components/AnimatedBackdrop';
import { BottomSnowBank } from './components/BottomSnowBank';
import { CommissionCalculator } from './components/CommissionCalculator';
import { FoxToggleButton } from './components/FoxToggleButton';
import { Header } from './components/Header';
import { OrderModal, type SavedOrderDraft } from './components/OrderModal';
import { PanelSnow } from './components/PanelSnow';
import { PixelFox } from './components/PixelFox';
import { SideFrostPines } from './components/SideFrostPines';
import { TopSnowfall } from './components/TopSnowfall';
import {
  ARTIST_CONTACTS,
  CURRENCY_META,
  CURRENCY_ORDER,
  DEFAULT_RATES,
  FAQ_ITEMS,
  PORTFOLIO_FILTERS,
  PORTFOLIO_SLOTS,
  PRICE_TIERS,
  type CurrencyCode,
  type PortfolioCategory,
  type ResolutionId,
  type SpeedId,
  type TierId,
} from './data/catalog';
import { formatUsdInCurrency } from './utils/pricing';
import { classifyClickElement, playSnowClick } from './utils/snowAudio';

const STORAGE_CURRENCY_KEY = 'vrchat_tex_currency_v1';
const STORAGE_DRAFTS_KEY = 'vrchat_tex_drafts_v1';
const STORAGE_FOX_ENABLED_KEY = 'vrchat_tex_fox_enabled_v1';

const PROCESS_STEPS = [
  {
    index: '01.',
    title: 'Референс и база',
    text: 'Присылаете название базы (Rexouium, Novabeast, Mayu, Avali и т.п.), референс или палитру и выбираете уровень сложности.',
  },
  {
    index: '02.',
    title: 'Отрисовка и правки',
    text: 'Показываю промежуточные рендеры морды и тела, аккуратно вношу все правки.',
  },
  {
    index: '03.',
    title: 'Финальные файлы',
    text: 'Отдаю готовые текстуры и оригинальные .spp файлы для Substance 3D Painter. Главное, чтобы у вас был легальный пакет с UV-развёрткой или файл базы.',
  },
];

const MARQUEE_ITEMS = [
  'Rexouium',
  'Novabeast',
  'Mayu',
  'Avali',
  'до 4K Текстуры',
  'Substance 3D Painter',
  'USD · EUR · UAH · RUB',
];

function readSavedCurrency(): CurrencyCode {
  try {
    const val = window.localStorage.getItem(STORAGE_CURRENCY_KEY);
    if (val === 'USD' || val === 'EUR' || val === 'UAH' || val === 'RUB') return val;
  } catch {
    // Ignore storage access errors
  }
  return 'USD';
}

function readSavedDrafts(): SavedOrderDraft[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSavedFoxEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(STORAGE_FOX_ENABLED_KEY);
    if (val === '0' || val === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

export default function App() {
  const [currency, setCurrency] = useState<CurrencyCode>(() => readSavedCurrency());
  const [filter, setFilter] = useState<PortfolioCategory>('all');
  const [selectedTier, setSelectedTier] = useState<TierId>('premium');
  const [resolutionId, setResolutionId] = useState<ResolutionId>('2k');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [speedId, setSpeedId] = useState<SpeedId>('normal');
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const [savedDrafts, setSavedDrafts] = useState<SavedOrderDraft[]>(() => readSavedDrafts());
  const [copiedContact, setCopiedContact] = useState<'tg' | 'dc' | 'pp' | null>(null);
  const [foxEnabled, setFoxEnabled] = useState<boolean>(() => readSavedFoxEnabled());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CURRENCY_KEY, currency);
    } catch {
      // Ignore storage access errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(savedDrafts));
    } catch {
      // Ignore storage access errors
    }
  }, [savedDrafts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FOX_ENABLED_KEY, foxEnabled ? '1' : '0');
    } catch {
      // Ignore storage access errors
    }
  }, [foxEnabled]);

  useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      const variant = classifyClickElement(event.target);
      if (variant) {
        playSnowClick(variant);
      }
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => {
      document.removeEventListener('click', handleGlobalClick, true);
    };
  }, []);

  const filteredSlots =
    filter === 'all'
      ? PORTFOLIO_SLOTS
      : PORTFOLIO_SLOTS.filter((slot) => slot.category === filter);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectTierAndScroll = (tierId: TierId) => {
    setSelectedTier(tierId);
    const el = document.getElementById('calculator');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveDraft = (draft: SavedOrderDraft) => {
    setSavedDrafts((prev) => [draft, ...prev].slice(0, 10));
  };

  const handleDeleteDraft = (id: string) => {
    setSavedDrafts((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopyContact = async (kind: 'tg' | 'dc' | 'pp') => {
    const value =
      kind === 'tg'
        ? ARTIST_CONTACTS.telegram
        : kind === 'dc'
          ? ARTIST_CONTACTS.discord
          : ARTIST_CONTACTS.paypal;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedContact(kind);
      window.setTimeout(() => setCopiedContact(null), 1800);
    } catch {
      setCopiedContact(null);
    }
  };

  const minLabel = formatUsdInCurrency(5, currency, DEFAULT_RATES);
  const maxLabel = formatUsdInCurrency(28, currency, DEFAULT_RATES);

  return (
    <div id="top" className="relative isolate min-h-screen text-zinc-100">
      <AnimatedBackdrop />
      <SideFrostPines />
      <TopSnowfall />
      <Header onOrderClick={() => setOrderModalOpen(true)} />
      {foxEnabled && <PixelFox />}

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16">
        {/* Hero Split */}
        <section className="pt-12 pb-10 lg:pt-16 lg:pb-12 animate-hero-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <p className="text-xs font-medium tracking-wide text-zinc-400">
                  Художник текстур · VRChat Furry
                </p>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.12] tracking-tight text-white">
                  <span className="relative inline-block">
                    Т
                    <svg
                      viewBox="0 0 40 34"
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute -top-[18px] -left-[11px] sm:-top-[21px] sm:-left-[13px] h-7 w-8 sm:h-8 sm:w-9 -rotate-[18deg] drop-shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
                    >
                      <defs>
                        <linearGradient id="santa-hat-red" x1="0.15" y1="0" x2="0.85" y2="1">
                          <stop offset="0%" stopColor="#ef4444" />
                          <stop offset="55%" stopColor="#dc2626" />
                          <stop offset="100%" stopColor="#991b1b" />
                        </linearGradient>
                      </defs>
                      {/* Red felt cone curving to left tip */}
                      <path
                        d="M9 24 C10 13 18 5 27 5 C31 5 33 8 32 12 C28 11 26 14 28 24 Z"
                        fill="url(#santa-hat-red)"
                      />
                      {/* Soft folded shading */}
                      <path
                        d="M17 14 C21 9 26 7 31 9 C27 11 24 16 25 23 L17 23 Z"
                        fill="#7f1d1d"
                        opacity="0.32"
                      />
                      {/* White fluffy cuff trim */}
                      <rect x="6.5" y="22.5" width="23.5" height="6.2" rx="3.1" fill="#ffffff" />
                      <rect x="7.5" y="26.2" width="21.5" height="2" rx="1" fill="#d4d4d8" opacity="0.7" />
                      {/* White fluffy pom-pom */}
                      <circle cx="32.5" cy="11.5" r="4" fill="#ffffff" />
                      <circle cx="33.3" cy="12.5" r="2.2" fill="#e4e4e7" opacity="0.6" />
                    </svg>
                  </span>
                  екстуры для VRChat-аватаров
                </h1>

                <p className="max-w-lg text-sm sm:text-[15px] leading-relaxed text-zinc-300">
                  Рисую кастомные окрасы и узоры для фурри-баз Rexouium, Novabeast, Mayu,
                  Avali и т.п. Качество до 4K — от простой заливки до полностью уникальной
                  фурсоны по вашим пожеланиям.
                </p>

                <p className="max-w-lg text-xs sm:text-[13px] leading-relaxed text-zinc-400">
                  Сразу отмечу: я не профессиональный художник, а любитель — рисую для
                  души и стараюсь максимально аккуратно воплотить каждую вашу идею.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#pricing"
                    className="btn-primary-glow inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-zinc-200 hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span>Смотреть прайс</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#works"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap shrink-0 border-b border-white/25 hover:border-white pb-0.5"
                  >
                    Примеры работ
                  </a>
                </div>
              </div>

              <div className="glass-panel glass-panel-hover relative rounded-2xl p-4 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-4">
                <PanelSnow variant="currency" />
                <div className="text-xs text-zinc-400">Отображаемая валюта</div>
                <div
                  role="group"
                  aria-label="Переключатель валюты"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-black/50 p-1 border border-white/10"
                >
                  {CURRENCY_ORDER.map((code) => {
                    const active = currency === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setCurrency(code)}
                        aria-pressed={active}
                        className={`rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-mono font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                          active
                            ? 'bg-white text-zinc-950 shadow-sm'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {code} {CURRENCY_META[code].symbol}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Hero showcase card with avatar artwork */}
            <div className="lg:col-span-6">
              <div className="glass-panel-glow glass-panel-hover relative h-full min-h-[280px] sm:min-h-[360px] lg:min-h-[410px] rounded-2xl">
                <PanelSnow variant="hero" />
                <div className="absolute inset-0 overflow-hidden rounded-2xl">
                  <img
                    src="./hero-avatar.png"
                    alt="Аватар"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none"
                  />

                  <div className="absolute inset-x-0 bottom-0 p-5 border-t border-white/10 bg-black/40 backdrop-blur-md flex items-center justify-between gap-4 text-left">
                    <div className="text-xs text-zinc-300">Диапазон цен</div>
                    <div
                      key={`showcase-range-${currency}`}
                      className="animate-price-pop font-mono tabular-nums text-sm font-semibold text-white whitespace-nowrap shrink-0"
                    >
                      {minLabel} – {maxLabel}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Compact 4-column summary strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="glass-panel glass-panel-hover rounded-xl px-4 py-3.5">
              <div className="text-xs text-zinc-400">Диапазон цен</div>
              <div
                key={`hero-range-${currency}`}
                className="animate-price-pop mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold text-white"
              >
                {minLabel} – {maxLabel}
              </div>
            </div>
            <div className="glass-panel glass-panel-hover rounded-xl px-4 py-3.5">
              <div className="text-xs text-zinc-400">Срок выполнения</div>
              <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold text-white">
                до 14д
              </div>
            </div>
            <div className="glass-panel glass-panel-hover rounded-xl px-4 py-3.5">
              <div className="text-xs text-zinc-400">Качество</div>
              <div className="mt-1 font-mono tabular-nums text-base sm:text-lg font-semibold text-white">
                до 4K
              </div>
            </div>
            <div className="glass-panel glass-panel-hover rounded-xl px-4 py-3.5">
              <div className="text-xs text-zinc-400">Конвертация</div>
              <div className="mt-1 font-mono tabular-nums text-sm sm:text-base font-semibold text-white whitespace-nowrap">
                USD · EUR · UAH · RUB
              </div>
            </div>
          </div>
        </section>

        {/* Subtle editorial marquee divider */}
        <div
          aria-hidden="true"
          className="relative overflow-hidden border-y border-white/[0.08] py-3 mb-14"
        >
          <div className="flex w-max animate-marquee gap-10 text-xs font-medium tracking-wider text-zinc-500 whitespace-nowrap">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
              (item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-10">
                  <span>{item}</span>
                  <span>·</span>
                </span>
              )
            )}
          </div>
        </div>

        {/* Empty "Скоро" Portfolio Placeholders */}
        <section id="works" className="scroll-mt-24 pb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div className="min-w-0">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Примеры работ
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-zinc-400">
                Галерея скоро пополнится новыми примерами. Нажмите на любой слот, чтобы перейти
                к расчёту тарифа.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Фильтр примеров"
              className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-xl bg-white/[0.04] backdrop-blur-md p-1 border border-white/10 shrink-0 self-start md:self-auto"
            >
              {PORTFOLIO_FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      active
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            data-testid="portfolio-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {filteredSlots.map((slot, idx) => {
              const isWide = filter === 'all' && idx === 3;
              const isRowTwo = filter === 'all' && idx >= 3;
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleSelectTierAndScroll(slot.tierId)}
                  aria-label={`Скоро — ${slot.categoryLabel}`}
                  className={`glass-panel glass-panel-hover group relative overflow-hidden rounded-2xl p-6 text-left flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isWide
                      ? 'sm:col-span-2 lg:col-span-2 min-h-[210px] lg:h-[250px]'
                      : isRowTwo
                        ? 'min-h-[210px] lg:h-[250px]'
                        : 'min-h-[195px] lg:h-[220px]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 text-xs text-zinc-400">
                    <span>{slot.categoryLabel}</span>
                    <span
                      key={`${slot.id}-${currency}`}
                      className="animate-price-pop font-mono tabular-nums font-medium text-zinc-200"
                    >
                      {formatUsdInCurrency(slot.priceUsd, currency, DEFAULT_RATES)}
                    </span>
                  </div>

                  <div className="my-auto flex flex-col items-center justify-center text-center py-4">
                    <div className="rounded-xl border border-dashed border-white/18 bg-white/[0.025] px-5 py-2.5 transition-colors duration-200 group-hover:border-white/40 group-hover:bg-white/[0.06]">
                      <span className="font-display text-lg sm:text-xl font-medium tracking-tight text-zinc-300 group-hover:text-white transition-colors">
                        {slot.title}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 text-xs text-zinc-500 group-hover:text-zinc-300 transition-colors">
                    <span className="truncate">{slot.hint}</span>
                    <span className="whitespace-nowrap shrink-0">К расчёту →</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Price List Section */}
        <section id="pricing" className="scroll-mt-24 pb-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Прайс-лист
              </h2>
              <p className="mt-1.5 text-sm text-zinc-400">
                Простая от $5, кастом премиум до $28. Курс пересчёта: 1 USD ={' '}
                {DEFAULT_RATES.EUR} € · {DEFAULT_RATES.UAH} ₴ · {DEFAULT_RATES.RUB} ₽.
              </p>
            </div>

            <div
              role="group"
              aria-label="Валюта прайс-листа"
              className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-white/[0.04] backdrop-blur-md p-1 border border-white/10 self-start md:self-auto"
            >
              {CURRENCY_ORDER.map((code) => {
                const active = currency === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    aria-pressed={active}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      active
                        ? 'bg-white text-zinc-950'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {CURRENCY_META[code].label} ({CURRENCY_META[code].symbol})
                  </button>
                );
              })}
            </div>
          </div>

          <div
            data-testid="pricing-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
          >
            {PRICE_TIERS.map((tier) => {
              const isSelected = selectedTier === tier.id;
              const isGlow = tier.featured || isSelected;
              const others = CURRENCY_ORDER.filter((code) => code !== currency);

              return (
                <article
                  key={tier.id}
                  className={`relative flex flex-col justify-between rounded-2xl p-5 glass-panel-hover ${
                    isGlow ? 'glass-panel-glow' : 'glass-panel'
                  }`}
                >
                  {tier.featured && <PanelSnow variant="featured" />}
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <span>{tier.featured ? 'Популярный' : tier.resolution}</span>
                      <span>до 14д</span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold text-white">
                      {tier.name}
                    </h3>

                    <div
                      key={`${tier.id}-${currency}`}
                      className="animate-price-pop mt-3 font-mono tabular-nums text-3xl font-semibold text-white"
                    >
                      {formatUsdInCurrency(tier.priceUsd, currency, DEFAULT_RATES)}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-mono tabular-nums text-zinc-400">
                      {others.map((code, i) => (
                        <span key={code} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          {i > 0 && <span aria-hidden="true">·</span>}
                          <span>
                            {formatUsdInCurrency(tier.priceUsd, code, DEFAULT_RATES)}
                          </span>
                        </span>
                      ))}
                    </div>

                    <p className="whitespace-pre-line mt-3 text-xs leading-relaxed text-zinc-300">
                      {tier.shortDesc}
                    </p>

                    <ul className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-zinc-300">
                      {tier.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <span aria-hidden="true" className="text-zinc-500 mt-0.5">
                            –
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelectTierAndScroll(tier.id)}
                    className={`mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      isGlow
                        ? 'btn-primary-glow bg-white text-zinc-950 hover:bg-zinc-200'
                        : 'border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.12]'
                    }`}
                  >
                    Выбрать тариф
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        {/* Order Section */}
        <section id="calculator" className="scroll-mt-24 pb-16">
          <div className="mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Оформление заказа
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              Соберите свой комплект и сразу посмотрите итоговую стоимость в USD, EUR, UAH и RUB.
            </p>
          </div>

          <CommissionCalculator
            tierId={selectedTier}
            onTierChange={setSelectedTier}
            resolutionId={resolutionId}
            onResolutionChange={setResolutionId}
            addonIds={selectedAddons}
            onToggleAddon={toggleAddon}
            speedId={speedId}
            onSpeedChange={setSpeedId}
            currency={currency}
            rates={DEFAULT_RATES}
            onOpenOrderModal={() => setOrderModalOpen(true)}
          />
        </section>

        {/* Process & FAQ */}
        <section id="process" className="scroll-mt-24 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  Как проходит работа
                </h2>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Прозрачный процесс без лишних шагов — от идеи до готовых файлов.
                </p>
              </div>

              <ol className="divide-y divide-white/10 border-t border-b border-white/10">
                {PROCESS_STEPS.map((step) => (
                  <li key={step.index} className="py-4 flex gap-4">
                    <span className="font-mono tabular-nums text-xs font-medium text-zinc-500 pt-0.5 shrink-0">
                      {step.index}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{step.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-7 glass-panel glass-panel-hover rounded-2xl p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-white mb-3">Частые вопросы</h3>
              <div className="divide-y divide-white/10">
                {FAQ_ITEMS.map((item) => {
                  const isOpen = openFaqId === item.id;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-sm font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:text-white"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-white' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="pb-4 text-xs sm:text-[13px] leading-relaxed text-zinc-400 pr-6">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Compact PayPal donation panel */}
        <section aria-label="Поддержка автора" className="pt-4">
          <div className="glass-panel glass-panel-hover relative rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <PanelSnow variant="compact" />
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white">
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-5 w-5 fill-current"
                >
                  <path d="M19.554 9.488c.121.563.106 1.246-.04 2.051-.582 2.978-2.477 4.466-5.683 4.466h-.442a.666.666 0 0 0-.444.166.72.72 0 0 0-.239.427l-.041.189-.553 3.479-.021.151a.706.706 0 0 1-.247.426.666.666 0 0 1-.447.166H8.874a.395.395 0 0 1-.331-.15.457.457 0 0 1-.09-.363c.061-.373.148-.938.267-1.689.117-.751.209-1.318.273-1.706.063-.388.149-.938.257-1.648.106-.71.163-1.08.169-1.11.031-.231.116-.403.255-.519.139-.116.322-.174.547-.174h1.353c2.404 0 4.243-.596 5.522-1.787 1.157-1.077 1.925-2.548 2.301-4.412.012-.061.023-.116.034-.168.006-.034.012-.066.017-.096.265.177.493.39.687.64.264.342.444.736.54 1.183zm-1.156-3.79c-.189-.873-.59-1.579-1.204-2.119-.744-.655-1.78-1.078-3.105-1.269C13.437 2.216 12.712 2.17 11.91 2.17H6.727a.977.977 0 0 0-.627.224.892.892 0 0 0-.311.559L3.635 16.597a.513.513 0 0 0 .122.431.49.49 0 0 0 .378.17h2.76l.693-4.382-.021.137a.892.892 0 0 1 .31-.559.977.977 0 0 1 .627-.224h1.307c2.567 0 4.576-.521 6.028-1.563 1.451-1.042 2.313-2.568 2.587-4.578a5.8 5.8 0 0 0-.028-.331z" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">PayPal</span>
                  <span className="text-xs font-mono text-zinc-400">$ · €</span>
                </div>
                <p className="text-xs text-zinc-400">
                  Чисто донат — для тех, кто хочет поддержать меня.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleCopyContact('pp')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-mono text-zinc-200 hover:bg-white/[0.1] hover:border-white/35 hover:text-white transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {copiedContact === 'pp' ? (
                <Check className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {copiedContact === 'pp' ? 'Почта скопирована' : ARTIST_CONTACTS.paypal}
              </span>
            </button>
          </div>

          <div className="mt-5 px-1 flex items-start gap-3 text-sm leading-relaxed text-zinc-300">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="h-5 w-5 shrink-0 fill-white/90 mt-1"
            >
              <path d="M12 1.5C12.45 7.45 16.55 11.55 22.5 12c-5.95.45-10.05 4.55-10.5 10.5C11.55 16.55 7.45 12.45 1.5 12c5.95-.45 10.05-4.55 10.5-10.5Z" />
            </svg>
            <div className="space-y-0.5">
              <p>Сайт сделан ИИ-шкой, а именно..</p>
              <p className="font-mono text-sm font-medium text-white/90">Gemini Helium</p>
              <p className="font-mono text-sm font-medium text-white/90">Gemini Hydrogen</p>
              <p className="text-zinc-400">Идея, дизайн — от меня.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative overflow-hidden border-t border-white/10 bg-black/40 backdrop-blur-md">
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-7 pb-3 sm:pt-8 sm:pb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="text-xs text-zinc-400">
            <span className="font-display font-medium text-white">VRCfufi</span>
            <span className="mx-2 text-zinc-600">·</span>
            <span>Кастомные текстуры для фурри-аватаров</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => handleCopyContact('tg')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-zinc-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
            >
              {copiedContact === 'tg' ? (
                <Check className="h-3.5 w-3.5 text-white shrink-0" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-3.5 w-3.5 fill-white shrink-0"
                >
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                </svg>
              )}
              <span>
                {copiedContact === 'tg' ? 'Telegram скопирован' : ARTIST_CONTACTS.telegram}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyContact('dc')}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-zinc-300 hover:text-white hover:border-white/30 transition-colors cursor-pointer"
            >
              {copiedContact === 'dc' ? (
                <Check className="h-3.5 w-3.5 text-white shrink-0" />
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="h-4 w-4 fill-white shrink-0"
                >
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              )}
              <span>
                {copiedContact === 'dc' ? 'Discord скопирован' : ARTIST_CONTACTS.discord}
              </span>
            </button>
          </div>
        </div>
        <BottomSnowBank />
      </footer>

      <OrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        tierId={selectedTier}
        resolutionId={resolutionId}
        addonIds={selectedAddons}
        speedId={speedId}
        currency={currency}
        rates={DEFAULT_RATES}
        savedDrafts={savedDrafts}
        onSaveDraft={handleSaveDraft}
        onDeleteDraft={handleDeleteDraft}
      />

      <FoxToggleButton
        enabled={foxEnabled}
        onToggle={() => setFoxEnabled((prev) => !prev)}
      />
    </div>
  );
}
