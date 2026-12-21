import type { CurrencyCode, ResolutionId, SpeedId, TierId } from '../data/catalog';

export interface OrderSubmissionPayload {
  contact: string;
  avatarBase: string;
  description: string;
  tierId: TierId;
  resolutionId: ResolutionId;
  addonIds: string[];
  speedId: SpeedId;
  currency: CurrencyCode;
  website: string;
}

export interface SubmitOrderResult {
  ok: boolean;
  error?: string;
}

const REQUEST_TIMEOUT_MS = 12000;

export function isValidOrderEndpoint(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

export function buildOrderPayload(input: {
  contact: string;
  avatarBase: string;
  description: string;
  tierId: TierId;
  resolutionId?: ResolutionId;
  addonIds: string[];
  speedId: SpeedId;
  currency: CurrencyCode;
  website?: string;
}): OrderSubmissionPayload {
  return {
    contact: input.contact.trim(),
    avatarBase: input.avatarBase.trim(),
    description: input.description.trim(),
    tierId: input.tierId,
    resolutionId: input.resolutionId ?? '2k',
    addonIds: Array.from(new Set(input.addonIds)),
    speedId: input.speedId,
    currency: input.currency,
    website: (input.website ?? '').trim(),
  };
}

export async function submitOrderToWorker(
  endpointUrl: string,
  payload: OrderSubmissionPayload,
  fetchImpl: typeof fetch = fetch
): Promise<SubmitOrderResult> {
  if (!isValidOrderEndpoint(endpointUrl)) {
    return { ok: false, error: 'Адрес сервера для отправки заявок не настроен.' };
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetchImpl(endpointUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (response.ok) {
      return { ok: true };
    }

    let serverMessage: string | undefined;
    try {
      const data = (await response.json()) as { error?: unknown };
      if (typeof data?.error === 'string' && data.error.trim()) {
        serverMessage = data.error.trim();
      }
    } catch {
      // Fallback to status message below
    }

    if (response.status === 429) {
      return {
        ok: false,
        error: serverMessage ?? 'Слишком много попыток. Подождите немного и попробуйте снова.',
      };
    }
    if (response.status === 400 || response.status === 413 || response.status === 415) {
      return {
        ok: false,
        error: serverMessage ?? 'Проверьте корректность заполненных полей.',
      };
    }
    if (response.status === 403) {
      return {
        ok: false,
        error: 'Сервер отклонил запрос с этого адреса. Скопируйте текст заявки и отправьте вручную.',
      };
    }
    if (response.status === 503) {
      return {
        ok: false,
        error: 'Уведомления на сервере ещё не подключены. Скопируйте текст заявки и отправьте вручную.',
      };
    }
    return {
      ok: false,
      error: 'Не удалось отправить заявку. Скопируйте текст ниже и отправьте вручную.',
    };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Превышено время ожидания ответа. Скопируйте текст заявки и отправьте вручную.',
      };
    }
    return {
      ok: false,
      error: 'Нет соединения с сервером. Скопируйте текст заявки и отправьте вручную.',
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
