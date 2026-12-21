interface FoxToggleButtonProps {
  enabled: boolean;
  onToggle: () => void;
}

export function FoxToggleButton({ enabled, onToggle }: FoxToggleButtonProps) {
  return (
    <button
      type="button"
      data-testid="fox-toggle-button"
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Выключить лисичку' : 'Включить лисичку'}
      title={enabled ? 'Выключить лисичку' : 'Включить лисичку'}
      className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium backdrop-blur-xl transition-all duration-200 cursor-pointer shadow-[0_10px_30px_rgba(0,0,0,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
        enabled
          ? 'border-white/20 bg-black/70 text-white hover:border-white/40 hover:bg-black/85'
          : 'border-white/12 bg-black/55 text-zinc-400 hover:border-white/30 hover:bg-black/75 hover:text-zinc-200'
      }`}
    >
      {/* Crisp tiny pixel-fox icon matching the site mascot */}
      <svg
        viewBox="0 0 12 10"
        aria-hidden="true"
        shapeRendering="crispEdges"
        className={`h-3.5 w-4 shrink-0 transition-opacity duration-200 ${
          enabled ? 'opacity-100' : 'opacity-50'
        }`}
      >
        {/* Ears */}
        <rect x="2" y="1" width="1" height="2" fill="currentColor" />
        <rect x="6" y="1" width="1" height="2" fill="currentColor" />
        {/* Head & body */}
        <rect x="1" y="3" width="7" height="3" fill="currentColor" />
        <rect x="2" y="6" width="6" height="2" fill="currentColor" />
        {/* Tail */}
        <rect x="8" y="4" width="2" height="2" fill="currentColor" />
        <rect x="10" y="3" width="2" height="2" fill="currentColor" />
        {/* Legs */}
        <rect x="2" y="8" width="1" height="1" fill="currentColor" />
        <rect x="7" y="8" width="1" height="1" fill="currentColor" />
        {/* Eye */}
        <rect x="3" y="4" width="1" height="1" fill="#09090b" />
        <rect x="6" y="4" width="1" height="1" fill="#09090b" />
        {!enabled && (
          <line
            x1="1"
            y1="9"
            x2="11"
            y2="1"
            stroke="#f4f4f5"
            strokeWidth="1.2"
            shapeRendering="auto"
          />
        )}
      </svg>
      <span className="whitespace-nowrap">{enabled ? 'Лиса: вкл' : 'Лиса: выкл'}</span>
    </button>
  );
}
