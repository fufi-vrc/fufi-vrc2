/**
 * Cloudflare Worker для приёма заявок с сайта «Текстуры для VRChat-аватаров».
 * Поддерживает отправку в Telegram и/или Discord (настраивается секретами в панели Cloudflare).
 *
 * Переменные / секреты в Cloudflare Workers (Settings -> Variables and Secrets):
 * - TELEGRAM_BOT_TOKEN   (Secret, опционально) — токен от @BotFather
 * - TELEGRAM_CHAT_ID     (Secret, опционально) — ваш числовой chat_id или ID канала/группы
 * - DISCORD_WEBHOOK_URL  (Secret, опционально) — ссылка Webhook канала Discord
 * - ALLOWED_ORIGINS      (Text, опционально)   — разрешённые сайты через запятую
 *                                                по умолчанию: https://fufi-vrc.github.io
 */

const DEFAULT_ALLOWED_ORIGINS = ['https://fufi-vrc.github.io'];
const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const MAX_RATE_LIMIT_KEYS = 2000;

const RATES = {
  USD: 1,
  EUR: 0.93,
  UAH: 45.2,
  RUB: 83,
};

const TIERS = {
  simple: { name: 'Простая', priceUsd: 5 },
  standard: { name: 'Стандарт', priceUsd: 8 },
  premium: { name: 'Премиум', priceUsd: 16 },
  custom: { name: 'Кастом Премиум', priceUsd: 40 },
};

const SPEEDS = {
  normal: { name: 'Обычная (до 15д)', deadlineLabel: 'до 15д', priceUsd: 0 },
  fast: { name: 'Fast (до 9д)', deadlineLabel: 'до 9д', priceUsd: 2 },
};

const RESOLUTIONS = {
  '2k': { label: '2K', priceUsd: 0 },
  '4k': { label: '4K', priceUsd: 2 },
  '8k': { label: '8K', priceUsd: 6 },
};

const ADDONS = {
  'vrchat-ready': { name: 'VRChat Ready', priceUsd: 4 },
};

const CURRENCY_META = {
  USD: { symbol: '$', roundStep: 1 },
  EUR: { symbol: '€', roundStep: 1 },
  UAH: { symbol: '₴', roundStep: 5 },
  RUB: { symbol: '₽', roundStep: 10 },
};

// Простой лимитер внутри одного инстанса воркера (дополнительно можно включить Rate Limiting в Cloudflare).
const rateLimitStore = new Map();

function getAllowedOrigins(env) {
  const raw = typeof env.ALLOWED_ORIGINS === 'string' ? env.ALLOWED_ORIGINS.trim() : '';
  if (!raw) return DEFAULT_ALLOWED_ORIGINS;
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter((item) => {
      try {
        const parsed = new URL(item);
        return parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      } catch {
        return false;
      }
    });
}

function buildCorsHeaders(origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(origin),
    },
  });
}

function checkRateLimit(ip) {
  const now = Date.now();
  if (rateLimitStore.size > MAX_RATE_LIMIT_KEYS) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitStore.delete(key);
      }
    }
  }

  const key = ip || 'unknown';
  const entry = rateLimitStore.get(key);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(key, { windowStart: now, count: 1 });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

function formatAmount(usd, currency) {
  const meta = CURRENCY_META[currency];
  if (currency === 'USD') {
    return `$${Number.isInteger(usd) ? usd : usd.toFixed(2)}`;
  }
  const raw = usd * RATES[currency];
  if (currency === 'EUR') {
    return `€${Math.round(raw)}`;
  }
  const rounded = Math.round(raw / meta.roundStep) * meta.roundStep;
  const spaced = Math.round(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${spaced} ${meta.symbol}`;
}

function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function validateAndBuildOrder(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { error: 'Некорректный формат запроса.' };
  }

  // Honeypot против спам-ботов: если скрытое поле заполнено — тихо принимаем без отправки.
  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return { spam: true };
  }

  const contact = sanitizeText(payload.contact, 120);
  const avatarBase = sanitizeText(payload.avatarBase, 120);
  const description = sanitizeText(payload.description, 1500);

  if (contact.length < 3) {
    return { error: 'Укажите Telegram или Discord (минимум 3 символа).' };
  }
  if (avatarBase.length < 1) {
    return { error: 'Укажите название базы аватара.' };
  }
  if (description.length < 10) {
    return { error: 'Опишите пожелания (минимум 10 символов).' };
  }

  const tier = Object.prototype.hasOwnProperty.call(TIERS, payload.tierId) ? TIERS[payload.tierId] : null;
  if (!tier) {
    return { error: 'Выбран неизвестный тариф.' };
  }

  const speed = Object.prototype.hasOwnProperty.call(SPEEDS, payload.speedId)
    ? SPEEDS[payload.speedId]
    : SPEEDS.normal;

  const resolutionKey = Object.prototype.hasOwnProperty.call(RESOLUTIONS, payload.resolutionId)
    ? payload.resolutionId
    : '2k';
  const resolution = RESOLUTIONS[resolutionKey];
  const resolutionIncluded =
    resolutionKey === '4k' && (payload.tierId === 'premium' || payload.tierId === 'custom');
  const resolutionUsd = resolutionIncluded ? 0 : resolution.priceUsd;
  const resolutionPriceLabel = resolutionIncluded
    ? ' (включено в тариф)'
    : resolutionUsd > 0
      ? ` (+$${resolutionUsd})`
      : ' ($0)';

  const currency = Object.prototype.hasOwnProperty.call(CURRENCY_META, payload.currency)
    ? payload.currency
    : 'USD';

  const rawAddons = Array.isArray(payload.addonIds) ? payload.addonIds : [];
  const validAddons = Array.from(
    new Set(
      rawAddons.filter(
        (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(ADDONS, id)
      )
    )
  ).map((id) => ADDONS[id]);

  const addonsUsd = validAddons.reduce((sum, item) => sum + item.priceUsd, 0);
  const totalUsd = tier.priceUsd + resolutionUsd + addonsUsd + speed.priceUsd;

  const usdLabel = formatAmount(totalUsd, 'USD');
  const eurLabel = formatAmount(totalUsd, 'EUR');
  const uahLabel = formatAmount(totalUsd, 'UAH');
  const rubLabel = formatAmount(totalUsd, 'RUB');
  const primaryLabel = formatAmount(totalUsd, currency);
  const addonsLabel = validAddons.length > 0 ? validAddons.map((a) => a.name).join(', ') : 'без доп. опций';

  const messageText = [
    'Новая заявка на текстуру VRChat',
    '────────────────────────',
    `Контакт: ${contact}`,
    `База: ${avatarBase}`,
    `Уровень: ${tier.name} ($${tier.priceUsd})`,
    `Разрешение: ${resolution.label}${resolutionPriceLabel}`,
    `Скорость: ${speed.name}${speed.priceUsd > 0 ? ` (+$${speed.priceUsd})` : ' ($0)'}`,
    `Опции: ${addonsLabel}`,
    `Ориентир: ${primaryLabel} (${usdLabel} / ${eurLabel} / ${uahLabel} / ${rubLabel})`,
    '────────────────────────',
    `Пожелания:\n${description}`,
  ].join('\n');

  return { messageText };
}

function isAllowedDiscordWebhook(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const validHost =
      parsed.hostname === 'discord.com' ||
      parsed.hostname === 'discordapp.com' ||
      parsed.hostname === 'ptb.discord.com' ||
      parsed.hostname === 'canary.discord.com';
    return parsed.protocol === 'https:' && validHost && parsed.pathname.startsWith('/api/webhooks/');
  } catch {
    return false;
  }
}

async function sendToTelegram(env, text) {
  const token = typeof env.TELEGRAM_BOT_TOKEN === 'string' ? env.TELEGRAM_BOT_TOKEN.trim() : '';
  const chatId = typeof env.TELEGRAM_CHAT_ID === 'string' ? env.TELEGRAM_CHAT_ID.trim() : '';
  if (!token || !chatId) return null;
  if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error('telegram_invalid_token');
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      disable_web_page_preview: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`telegram_${response.status}`);
  }
  return 'telegram';
}

async function sendToDiscord(env, text) {
  const webhookUrl = typeof env.DISCORD_WEBHOOK_URL === 'string' ? env.DISCORD_WEBHOOK_URL.trim() : '';
  if (!webhookUrl) return null;
  if (!isAllowedDiscordWebhook(webhookUrl)) {
    throw new Error('discord_invalid_url');
  }

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: text.slice(0, 1950),
      allowed_mentions: { parse: [] },
    }),
  });

  if (!response.ok) {
    throw new Error(`discord_${response.status}`);
  }
  return 'discord';
}

export default {
  async fetch(request, env) {
    const originHeader = (request.headers.get('Origin') || '').replace(/\/+$/, '');
    const allowedOrigins = getAllowedOrigins(env);
    const isOriginAllowed = originHeader && allowedOrigins.includes(originHeader);
    const responseOrigin = isOriginAllowed ? originHeader : null;

    if (request.method === 'OPTIONS') {
      if (!isOriginAllowed) {
        return new Response(null, { status: 403, headers: buildCorsHeaders(null) });
      }
      return new Response(null, { status: 204, headers: buildCorsHeaders(responseOrigin) });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Метод не поддерживается.' }, 405, responseOrigin);
    }

    if (!isOriginAllowed) {
      return jsonResponse({ ok: false, error: 'Доступ с этого адреса запрещён.' }, 403, null);
    }

    const contentType = request.headers.get('Content-Type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return jsonResponse({ ok: false, error: 'Ожидается JSON-запрос.' }, 415, responseOrigin);
    }

    const ip = request.headers.get('CF-Connecting-IP') || '';
    if (!checkRateLimit(ip)) {
      return jsonResponse(
        { ok: false, error: 'Слишком много заявок. Попробуйте снова через 10 минут.' },
        429,
        responseOrigin
      );
    }

    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Заявка слишком большая.' }, 413, responseOrigin);
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ ok: false, error: 'Не удалось прочитать данные формы.' }, 400, responseOrigin);
    }

    const checked = validateAndBuildOrder(payload);
    if (checked.spam) {
      return jsonResponse({ ok: true }, 200, responseOrigin);
    }
    if (checked.error) {
      return jsonResponse({ ok: false, error: checked.error }, 400, responseOrigin);
    }

    const hasTelegram = Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID);
    const hasDiscord = Boolean(env.DISCORD_WEBHOOK_URL);
    if (!hasTelegram && !hasDiscord) {
      return jsonResponse(
        { ok: false, error: 'Каналы уведомлений ещё не настроены.' },
        503,
        responseOrigin
      );
    }

    const settled = await Promise.allSettled([
      hasTelegram ? sendToTelegram(env, checked.messageText) : Promise.resolve(null),
      hasDiscord ? sendToDiscord(env, checked.messageText) : Promise.resolve(null),
    ]);

    const delivered = [];
    for (const item of settled) {
      if (item.status === 'fulfilled' && item.value) {
        delivered.push(item.value);
      }
    }

    if (delivered.length === 0) {
      return jsonResponse(
        { ok: false, error: 'Не удалось доставить уведомление. Попробуйте позже.' },
        502,
        responseOrigin
      );
    }

    return jsonResponse({ ok: true, channels: delivered }, 200, responseOrigin);
  },
};
