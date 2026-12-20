interface HeaderProps {
  onOrderClick: () => void;
}

export function Header({ onOrderClick }: HeaderProps) {
  return (
    <header className="glass-header sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="font-display text-sm sm:text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-sm"
        >
          VRChat Текстуры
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
            Калькулятор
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
