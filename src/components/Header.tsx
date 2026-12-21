interface HeaderProps {
  onOrderClick: () => void;
}

export function Header({ onOrderClick }: HeaderProps) {
  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-4 w-4 sm:h-[18px] sm:w-[18px] shrink-0 text-white"
          >
            <ellipse cx="5.2" cy="10.4" rx="2.1" ry="2.7" transform="rotate(-22 5.2 10.4)" />
            <ellipse cx="9.2" cy="6.2" rx="2.15" ry="2.85" transform="rotate(-8 9.2 6.2)" />
            <ellipse cx="14.8" cy="6.2" rx="2.15" ry="2.85" transform="rotate(8 14.8 6.2)" />
            <ellipse cx="18.8" cy="10.4" rx="2.1" ry="2.7" transform="rotate(22 18.8 10.4)" />
            <path d="M12 11.4c-3.15 0-5.85 2.7-6.15 5.6-.2 1.95 1.1 3.55 2.9 3.55 1.2 0 2.05-.65 3.25-.65s2.05.65 3.25.65c1.8 0 3.1-1.6 2.9-3.55-.3-2.9-3-5.6-6.15-5.6Z" />
          </svg>
          <span>VRChat fufi&apos;s store</span>
        </a>

        <nav
          aria-label="Основная навигация"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
        >
          <a
            href="#works"
            className="hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-white"
          >
            Работы
          </a>
          <a
            href="#pricing"
            className="hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-white"
          >
            Прайс
          </a>
          <a
            href="#calculator"
            className="hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-white"
          >
            Оформление
          </a>
          <a
            href="#process"
            className="hover:text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-white"
          >
            Процесс
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOrderClick}
            className="btn-primary-glow inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 transition-all duration-200 hover:bg-zinc-200 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507]"
          >
            Заказать
          </button>
        </div>
      </div>
    </header>
  );
}
