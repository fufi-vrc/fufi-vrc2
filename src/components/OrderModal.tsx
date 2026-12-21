import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Loader2, Trash2, X } from 'lucide-react';
import {
  ARTIST_CONTACTS,
  ORDER_API_URL,
  PRICE_TIERS,
  type CurrencyCode,
  type CurrencyRates,
  type ResolutionId,
  type SpeedId,
  type TierId,
} from '../data/catalog';
import {
  buildOrderBrief,
  calculateEstimate,
  formatUsdInCurrency,
  validateOrderForm,
  type OrderValidationErrors,
} from '../utils/pricing';
import {
  buildOrderPayload,
  isValidOrderEndpoint,
  submitOrderToWorker,
} from '../utils/orderClient';

export interface SavedOrderDraft {
  id: string;
  createdAt: string;
  contact: string;
  avatarBase: string;
  description: string;
  tierId: TierId;
  tierName: string;
  resolutionId?: ResolutionId;
  addonIds: string[];
  speedId: SpeedId;
  currency: CurrencyCode;
  totalUsd: number;
  briefText: string;
}

interface OrderModalProps {
  open: boolean;
  onClose: () => void;
  tierId: TierId;
  resolutionId: ResolutionId;
  addonIds: string[];
  speedId: SpeedId;
  currency: CurrencyCode;
  rates: CurrencyRates;
  savedDrafts: SavedOrderDraft[];
  onSaveDraft: (draft: SavedOrderDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export function OrderModal({
  open,
  onClose,
  tierId,
  resolutionId,
  addonIds,
  speedId,
  currency,
  rates,
  savedDrafts,
  onSaveDraft,
  onDeleteDraft,
}: OrderModalProps) {
  const [contact, setContact] = useState('');
  const [avatarBase, setAvatarBase] = useState('');
  const [description, setDescription] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<OrderValidationErrors>({});
  const [submittedBrief, setSubmittedBrief] = useState<string | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<'sent' | 'local' | 'failed' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const workerConfigured = isValidOrderEndpoint(ORDER_API_URL);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setSubmittedBrief(null);
      setDeliveryStatus(null);
      setSubmitError(null);
      setIsSubmitting(false);
      setErrors({});
      setCopied(false);
    }
  }, [open]);

  if (!open) return null;

  const estimate = calculateEstimate(tierId, addonIds, speedId, rates, resolutionId);
  const tier = PRICE_TIERS.find((t) => t.id === tierId) ?? PRICE_TIERS[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validation = validateOrderForm({
      contact,
      avatarBase,
      description,
      currency,
      tierId,
      resolutionId,
      addonIds,
      speedId,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setErrors({});
    setSubmitError(null);

    const briefText = buildOrderBrief(
      { contact, avatarBase, description, currency, tierId, resolutionId, addonIds, speedId },
      rates
    );

    const draft: SavedOrderDraft = {
      id: `ord-${Date.now()}`,
      createdAt: new Date().toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      contact: contact.trim(),
      avatarBase: avatarBase.trim(),
      description: description.trim(),
      tierId,
      tierName: tier.name,
      resolutionId,
      addonIds: [...addonIds],
      speedId,
      currency,
      totalUsd: estimate.totalUsd,
      briefText,
    };

    if (workerConfigured) {
      setIsSubmitting(true);
      const result = await submitOrderToWorker(
        ORDER_API_URL,
        buildOrderPayload({
          contact,
          avatarBase,
          description,
          tierId,
          resolutionId,
          addonIds,
          speedId,
          currency,
          website: honeypot,
        })
      );
      setIsSubmitting(false);
      onSaveDraft(draft);

      if (result.ok) {
        setDeliveryStatus('sent');
        setSubmittedBrief(briefText);
        setContact('');
        setAvatarBase('');
        setDescription('');
        setHoneypot('');
        return;
      }

      setDeliveryStatus('failed');
      setSubmitError(
        result.error ?? 'Не удалось отправить заявку. Скопируйте текст ниже и отправьте вручную.'
      );
      setSubmittedBrief(briefText);
      return;
    }

    onSaveDraft(draft);
    setDeliveryStatus('local');
    setSubmittedBrief(briefText);
    setContact('');
    setAvatarBase('');
    setDescription('');
    setHoneypot('');
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel-glow animate-modal-in relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h3
              id="order-modal-title"
              className="font-display text-xl font-semibold tracking-tight text-white"
            >
              Заявка на текстуру
            </h3>
            <p className="mt-1 text-xs text-zinc-400">
              {estimate.tierName} · {estimate.resolutionLabel} · {estimate.turnaroundLabel} ·{' '}
              {estimate.formatted.USD} / {estimate.formatted.EUR} / {estimate.formatted.UAH} /{' '}
              {estimate.formatted.RUB}
              {estimate.selectedAddonNames.length > 0 ? ' · VRChat Ready' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть форму заказа"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-300 transition-colors hover:bg-white hover:text-zinc-950 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submittedBrief ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/20 bg-white/[0.06] p-4 space-y-2">
              <p className="text-sm font-semibold text-white">
                {deliveryStatus === 'sent'
                  ? 'Заявка отправлена'
                  : deliveryStatus === 'failed'
                    ? 'Не удалось отправить автоматически'
                    : 'Заявка сохранена'}
              </p>
              <p className="text-xs leading-relaxed text-zinc-300">
                {deliveryStatus === 'sent'
                  ? 'Уведомление получено — скоро свяжемся с вами по указанному контакту. На всякий случай текст сохранён в черновиках.'
                  : deliveryStatus === 'failed'
                    ? `${submitError ?? 'Ошибка отправки.'} Текст заявки сохранён в черновиках — его можно скопировать и отправить в Telegram (${ARTIST_CONTACTS.telegram}) или Discord (${ARTIST_CONTACTS.discord}).`
                    : `Скопируйте готовый текст и отправьте его в Telegram (${ARTIST_CONTACTS.telegram}) или Discord (${ARTIST_CONTACTS.discord}).`}
              </p>
            </div>

            <pre className="rounded-xl border border-white/10 bg-black/50 p-4 text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap font-mono">
              {submittedBrief}
            </pre>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleCopy(submittedBrief)}
                className="btn-primary-glow inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-all hover:bg-zinc-200 cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Скопировано' : 'Скопировать текст'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedBrief(null);
                  setDeliveryStatus(null);
                  setSubmitError(null);
                }}
                className="inline-flex items-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {deliveryStatus === 'failed' ? 'Вернуться к форме' : 'Новая заявка'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Скрытое поле-ловушка против спам-ботов */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="order-website">Не заполняйте это поле</label>
              <input
                id="order-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div>
              <label
                htmlFor="order-contact"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Telegram или Discord
              </label>
              <input
                id="order-contact"
                type="text"
                value={contact}
                onChange={(e) => {
                  setContact(e.target.value);
                  if (errors.contact) setErrors((prev) => ({ ...prev, contact: undefined }));
                }}
                placeholder="@username или discord_tag"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-white/50 focus:outline-none"
              />
              {errors.contact && (
                <p role="alert" className="mt-1.5 text-xs text-zinc-200">
                  {errors.contact}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="order-base"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                База аватара
              </label>
              <input
                id="order-base"
                type="text"
                value={avatarBase}
                onChange={(e) => {
                  setAvatarBase(e.target.value);
                  if (errors.avatarBase) setErrors((prev) => ({ ...prev, avatarBase: undefined }));
                }}
                placeholder="Rexouium, Novabeast, Mayu, Avali..."
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-white/50 focus:outline-none"
              />
              {errors.avatarBase && (
                <p role="alert" className="mt-1.5 text-xs text-zinc-200">
                  {errors.avatarBase}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="order-desc"
                className="block text-xs font-medium text-zinc-300 mb-1.5"
              >
                Описание идеи и пожелания
              </label>
              <textarea
                id="order-desc"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description)
                    setErrors((prev) => ({ ...prev, description: undefined }));
                }}
                placeholder="Цвета, узоры, детали, ссылка на референс..."
                className="w-full resize-none rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 transition-colors focus:border-white/50 focus:outline-none"
              />
              {errors.description && (
                <p role="alert" className="mt-1.5 text-xs text-zinc-200">
                  {errors.description}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary-glow inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isSubmitting
                  ? 'Отправка...'
                  : workerConfigured
                    ? 'Отправить заявку'
                    : 'Сформировать и сохранить заявку'}
              </span>
            </button>

            {!workerConfigured && (
              <p className="text-[11px] leading-relaxed text-zinc-500 text-center">
                Автоотправка пока не подключена — после нажатия текст можно скопировать и
                отправить вручную.
              </p>
            )}
          </form>
        )}

        {savedDrafts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <h4 className="text-xs font-semibold text-zinc-300 mb-3">
              Сохранённые черновики ({savedDrafts.length})
            </h4>
            <ul className="space-y-2">
              {savedDrafts.map((draft) => (
                <li
                  key={draft.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {draft.avatarBase} · {draft.tierName} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatUsdInCurrency(draft.totalUsd, currency, rates)}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 truncate mt-0.5">
                      {draft.contact} · {draft.createdAt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDraft(draft.id)}
                    aria-label={`Удалить черновик ${draft.avatarBase}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
