export type CurrencyCode = 'USD' | 'EUR' | 'UAH' | 'RUB';

export type TierId = 'simple' | 'standard' | 'premium' | 'custom';

export type ResolutionId = '2k' | '4k' | '8k';

export type SpeedId = 'normal' | 'fast';

export type PortfolioCategory = 'all' | 'simple' | 'standard' | 'premium' | 'custom';

export interface CurrencyRates {
  USD: number;
  EUR: number;
  UAH: number;
  RUB: number;
}

export interface PriceTier {
  id: TierId;
  name: string;
  priceUsd: number;
  shortDesc: string;
  resolution: string;
  revisions: string;
  features: string[];
  featured?: boolean;
}

export interface SpeedOption {
  id: SpeedId;
  name: string;
  label: string;
  description: string;
  priceUsd: number;
  deadlineLabel: string;
}

export interface ResolutionOption {
  id: ResolutionId;
  name: string;
  label: string;
  description: string;
  note?: string;
  priceUsd: number;
}

export interface AddonItem {
  id: string;
  name: string;
  description: string;
  priceUsd: number;
}

export interface PortfolioSlot {
  id: string;
  title: string;
  category: Exclude<PortfolioCategory, 'all'>;
  categoryLabel: string;
  tierId: TierId;
  priceUsd: number;
  hint: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const CURRENCY_ORDER: CurrencyCode[] = ['USD', 'EUR', 'UAH', 'RUB'];

// Актуальные ориентировочные курсы на декабрь 2026 (к 1 USD)
export const DEFAULT_RATES: CurrencyRates = {
  USD: 1,
  EUR: 0.93,
  UAH: 45.2,
  RUB: 83,
};

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; shortLabel: string; roundStep: number }
> = {
  USD: { symbol: '$', label: 'Доллары', shortLabel: 'USD', roundStep: 1 },
  EUR: { symbol: '€', label: 'Евро', shortLabel: 'EUR', roundStep: 1 },
  UAH: { symbol: '₴', label: 'Гривны', shortLabel: 'UAH', roundStep: 5 },
  RUB: { symbol: '₽', label: 'Рубли', shortLabel: 'RUB', roundStep: 10 },
};

export const PRICE_TIERS: PriceTier[] = [
  {
    id: 'simple',
    name: 'Простая',
    priceUsd: 5,
    shortDesc:
      'Плоская простенькая текстура, подойдет для простых фурсон без замудренных узоров.',
    resolution: 'до 8K PNG',
    revisions: '2 правки',
    features: [
      'Базовая заливка и простые пятна',
      'Цвета морды, лап и глаз',
      'Без сложных узоров и переходов',
      'Готовые файлы для Unity',
    ],
  },
  {
    id: 'standard',
    name: 'Стандарт',
    priceUsd: 8,
    shortDesc: 'Для чуть более детализированных фурсон.',
    resolution: 'до 8K PNG',
    revisions: '3 правки',
    features: [
      'Окрас и разметки по референсу',
      'Градиенты и аккуратные переходы',
      'Проработка глаз, носа и подушечек',
      'Основа и оригинальный .spp файл',
    ],
  },
  {
    id: 'premium',
    name: 'Премиум',
    priceUsd: 16,
    shortDesc:
      'Для фурсон с большим кол-вом узоров и деталей. В Премиум входит 4К текстурка, доплачивать не нужно.',
    resolution: 'до 8K + карты',
    revisions: '4 правки',
    featured: true,
    features: [
      'Большое количество узоров и деталей',
      'Асимметрия, полосы, мелкие элементы',
      'Карта нормалей и эмиссия',
      'Оригинальные .spp для Substance 3D Painter',
    ],
  },
  {
    id: 'custom',
    name: 'Кастом Премиум',
    priceUsd: 40,
    shortDesc:
      'Кастомная текстурка: я сам придумываю вам фурсону и рисую всё сам, без вашего участия — вы выбираете только основной цвет. В Премиум входит 4К текстурка, доплачивать не нужно.',
    resolution: 'до 8K PBR + .spp',
    revisions: '5 правок',
    features: [
      'Уникальный дизайн полностью с нуля',
      'Вы выбираете основной цвет — рисую сам',
      'Основа, карта нормалей и эмиссия',
      'Оригинальные .spp для Substance 3D Painter',
    ],
  },
];

export const RESOLUTION_OPTIONS: ResolutionOption[] = [
  {
    id: '2k',
    name: 'Разрешение 2K',
    label: '2K',
    description:
      'База, хорошая детализация и небольшой жор памяти, подойдет для простых фурсон без кучи мелких деталей.',
    priceUsd: 0,
  },
  {
    id: '4k',
    name: 'Разрешение 4K',
    label: '4K',
    description:
      'Рекомендую данный вариант, для фурсон где есть много деталей, высокое кач-во, но чуть больше жор памяти.',
    note: '4k текстура уже входит в Премиум, не нужно доплачивать.',
    priceUsd: 0.99,
  },
  {
    id: '8k',
    name: 'Разрешение 8K',
    label: '8K',
    description:
      'Максимальное кач-во, детализация, особо смысла нету, но кто хочет - пожалуйста :p',
    priceUsd: 1.49,
  },
];

export const ADDONS: AddonItem[] = [
  {
    id: 'vrchat-ready',
    name: 'VRChat Ready',
    description:
      'Настройка, оптимизация, добавление пары ассетов которые вы захотите и загрузка аватара в VRChat через Unity.',
    priceUsd: 4,
  },
];

export const SPEED_OPTIONS: SpeedOption[] = [
  {
    id: 'normal',
    name: 'Дедлайн Standart',
    label: 'Standart',
    description: 'Ожидание до 14 дней.',
    priceUsd: 0,
    deadlineLabel: 'до 14д',
  },
  {
    id: 'fast',
    name: 'Дедлайн Fast',
    label: 'Fast',
    description: 'Ожидание до 8 дней.',
    priceUsd: 1.49,
    deadlineLabel: 'до 8д',
  },
];

export const PORTFOLIO_SLOTS: PortfolioSlot[] = [
  {
    id: 'slot-simple',
    title: 'Скоро',
    category: 'simple',
    categoryLabel: 'Простая',
    tierId: 'simple',
    priceUsd: 5,
    hint: 'Rexouium · Novabeast',
  },
  {
    id: 'slot-standard',
    title: 'Скоро',
    category: 'standard',
    categoryLabel: 'Стандарт',
    tierId: 'standard',
    priceUsd: 8,
    hint: 'Mayu · Avali',
  },
  {
    id: 'slot-premium-1',
    title: 'Скоро',
    category: 'premium',
    categoryLabel: 'Премиум',
    tierId: 'premium',
    priceUsd: 16,
    hint: 'Скоро здесь появятся примеры',
  },
  {
    id: 'slot-custom',
    title: 'Скоро',
    category: 'custom',
    categoryLabel: 'Кастом Премиум',
    tierId: 'custom',
    priceUsd: 40,
    hint: 'Кастомная фурсона под ваши пожелания',
  },
  {
    id: 'slot-premium-2',
    title: 'Скоро',
    category: 'premium',
    categoryLabel: 'Премиум',
    tierId: 'premium',
    priceUsd: 16,
    hint: 'Узоры и детализация',
  },
];

export const PORTFOLIO_FILTERS: { id: PortfolioCategory; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'simple', label: 'Простая' },
  { id: 'standard', label: 'Стандарт' },
  { id: 'premium', label: 'Премиум' },
  { id: 'custom', label: 'Кастом Премиум' },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'bases',
    question: 'С какими фурри-базами вы работаете?',
    answer:
      'Я рисую на базах Rexouium, Novabeast, Mayu, Avali и т.п. Главное, чтобы у вас был легальный пакет с UV-развёрткой или Substance Painter файл.',
  },
  {
    id: 'files',
    question: 'Какие файлы я получу в итоге?',
    answer:
      'Вы получите готовые 4k текстуры: основа, карта нормалей, эмиссия и оригинальные .spp файлы для Substance 3D Painter.',
  },
  {
    id: 'revisions',
    question: 'Сколько правок включено в стоимость?',
    answer:
      'От 2 до 5 бесплатных раундов правок в зависимости от тарифа. Основные корректировки цвета и линий лучше вносить на этапе черновика.',
  },
  {
    id: 'payment',
    question: 'Как работает конвертация и оплата?',
    answer:
      'Базовый прайс фиксируется в USD ($5–$40). На сайте автоматически рассчитывается ориентир в евро (€), гривнах (₴) и рублях (₽) — точную сумму подтверждаем перед стартом работы.',
  },
];

export const ARTIST_CONTACTS = {
  telegram: '@twtppz',
  discord: 'fufipaws',
  paypal: 'toppaz1808@gmail.com',
};

// Адрес вашего Cloudflare Worker (настройка секретов: cloudflare-worker/README.md)
export const ORDER_API_URL = 'https://fufivrc.toppazik1808.workers.dev';

