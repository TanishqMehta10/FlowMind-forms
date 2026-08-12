import { Search, Command, Sparkles, Menu } from 'lucide-react';
import { routeMeta, type RouteId } from '@/lib/nav';
import { LanguageSelector } from '@/components/LanguageSelector';
import { NotificationPopover } from '@/components/NotificationPopover';
import { useTranslation } from 'react-i18next';

export function Topbar({
  route,
  onOpenCommand,
  onOpenMobileNav,
  onNewForm,
}: {
  route: RouteId;
  onOpenCommand: () => void;
  onOpenMobileNav: () => void;
  onNewForm: () => void;
}) {
  const { t } = useTranslation();
  const meta = routeMeta[route];
  const translatedTitle = t(route, meta.title);

  return (
    <header className="sticky top-0 z-30 glass px-4 lg:px-8 py-3.5 flex items-center gap-3 border-b border-ink-300/20">
      <button onClick={onOpenMobileNav} className="lg:hidden btn-ghost p-2">
        <Menu className="w-5 h-5" />
      </button>
      <div className="flex-1 min-w-0">
        <h1 className="text-lg lg:text-xl font-bold text-ink-900 leading-tight truncate">{translatedTitle}</h1>
        <p className="text-xs text-ink-400 truncate hidden sm:block">{meta.subtitle}</p>
      </div>

      <button
        onClick={onOpenCommand}
        className="hidden md:flex items-center gap-2 clay-sm px-3 py-2 text-sm text-ink-400 hover:text-ink-700 transition-colors min-w-[200px]"
      >
        <Search className="w-4 h-4" />
        <span className="flex-1 text-left">{t('searchForms', 'Search…')}</span>
        <kbd className="flex items-center gap-0.5 text-[10px] font-semibold text-ink-400 bg-canvas px-1.5 py-0.5 rounded-md border border-ink-300/30">
          <Command className="w-2.5 h-2.5" />K
        </kbd>
      </button>

      {/* Multilingual Language Selector */}
      <LanguageSelector />

      <button onClick={onNewForm} className="btn-soft px-3 py-2 text-sm shrink-0">
        <Sparkles className="w-4 h-4" /> <span className="hidden sm:inline">{t('generateWithAI', 'AI Generate')}</span>
      </button>

      {/* Interactive Real-Time Notifications Popover */}
      <NotificationPopover />
    </header>
  );
}
