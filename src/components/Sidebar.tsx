import { navItems, bottomNav, type RouteId } from '@/lib/nav';
import { Sparkles, ChevronsUpDown, Plus, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useStats } from '@/lib/hooks';
import { useTranslation } from 'react-i18next';

export function Sidebar({
  route,
  onNavigate,
  onNewForm,
}: {
  route: RouteId;
  onNavigate: (r: RouteId) => void;
  onNewForm: () => void;
}) {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const { stats } = useStats();

  const email = user?.email ?? 'user@flowmind.ai';
  const name = user?.full_name ?? email.split('@')[0];
  const initials = name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  // Dynamic live badges based on active user's actual database count
  const badgeMap: Record<string, number> = {
    submissions: stats.totalSubmissions,
    tasks: stats.pendingTasks,
  };

  return (
    <aside className="hidden lg:flex w-[248px] shrink-0 flex-col p-4 gap-4 h-screen sticky top-0">
      <div className="flex items-center gap-2.5 px-2 py-2">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center shadow-clay-sm">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-ink-900 leading-tight">FlowMind AI</p>
          <p className="text-[10px] text-ink-400 font-medium">Workspace · Pro</p>
        </div>
        <ChevronsUpDown className="w-4 h-4 text-ink-400" />
      </div>

      <button onClick={onNewForm} className="btn-primary mx-1 py-2.5">
        <Plus className="w-4 h-4" /> {t('newForm', 'New Form')}
      </button>

      <nav className="flex-1 overflow-y-auto no-scrollbar flex flex-col gap-0.5 mt-1">
        <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">
          {t('workspace', 'WORKSPACE')}
        </p>
        {navItems.map((item) => {
          const active = route === item.id;
          const Icon = item.icon;
          const liveBadgeCount = badgeMap[item.id];
          const hasBadge = typeof liveBadgeCount === 'number' && liveBadgeCount > 0;
          const translatedLabel = t(item.id, item.label);

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`nav-link ${active ? 'nav-link-active' : ''}`}
            >
              <Icon className={`w-[18px] h-[18px] ${active ? 'text-royal-600' : ''}`} />
              <span className="flex-1 text-left">{translatedLabel}</span>
              {hasBadge && (
                <span className={`chip text-[10px] ${active ? 'bg-royal-100 text-royal-700' : 'bg-canvas text-ink-500'}`}>
                  {liveBadgeCount}
                </span>
              )}
            </button>
          );
        })}
        <div className="h-px bg-ink-300/30 my-2" />
        {bottomNav.map((item) => {
          const active = route === item.id;
          const Icon = item.icon;
          const translatedLabel = t(item.id, item.label);
          return (
            <button key={item.id} onClick={() => onNavigate(item.id)} className={`nav-link ${active ? 'nav-link-active' : ''}`}>
              <Icon className={`w-[18px] h-[18px] ${active ? 'text-royal-600' : ''}`} />
              <span className="flex-1 text-left">{translatedLabel}</span>
            </button>
          );
        })}
        <button onClick={() => signOut()} className="nav-link text-coral-600 mt-1">
          <LogOut className="w-[18px] h-[18px]" />
          <span className="flex-1 text-left">{t('signOut', 'Sign out')}</span>
        </button>
      </nav>

      <div className="clay p-3.5 flex items-center gap-3">
        {user?.avatar_url ? (
          <img src={user.avatar_url} alt={name} className="w-9 h-9 rounded-xl object-cover shrink-0 border border-white/40 shadow-sm" />
        ) : (
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-coral-400 flex items-center justify-center text-white font-bold text-sm shrink-0">
            {initials}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-900 truncate">{name}</p>
          <p className="text-[11px] text-ink-400 truncate">{email}</p>
        </div>
        <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
      </div>
    </aside>
  );
}
