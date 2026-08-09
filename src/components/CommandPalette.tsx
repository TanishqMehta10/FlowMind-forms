import { useEffect, useState } from 'react';
import { Search, Command, ArrowRight, type LucideIcon } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  action: () => void;
  group: string;
}

export function CommandPalette({
  open,
  onClose,
  items,
}: {
  open: boolean;
  onClose: () => void;
  items: CommandItem[];
}) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) { setQuery(''); setActive(0); }
  }, [open]);

  const filtered = items.filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase()) ||
    i.group.toLowerCase().includes(query.toLowerCase()),
  );

  const grouped = filtered.reduce<Record<string, CommandItem[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});
  const flat = Object.values(grouped).flat();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!open) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)); }
      if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
      if (e.key === 'Enter') { e.preventDefault(); flat[active]?.action(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, flat, active]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-start justify-center pt-[12vh] px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-ink-900/20 backdrop-blur-sm animate-fade-in" />
      <div
        className="relative w-full max-w-xl clay-lg overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-ink-300/30">
          <Search className="w-5 h-5 text-ink-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder="Search or run a command…"
            className="flex-1 bg-transparent outline-none text-sm text-ink-900 placeholder:text-ink-400"
          />
          <kbd className="text-[10px] font-semibold text-ink-400 bg-canvas px-1.5 py-0.5 rounded-md border border-ink-300/30">ESC</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-2">
          {Object.entries(grouped).map(([group, gItems]) => (
            <div key={group} className="mb-1">
              <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-400">{group}</p>
              {gItems.map((item) => {
                const idx = flat.indexOf(item);
                const isActive = idx === active;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onMouseEnter={() => setActive(idx)}
                    onClick={() => item.action()}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 ${
                      isActive ? 'bg-royal-50 text-royal-700' : 'text-ink-700 hover:bg-canvas'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-sm font-medium">{item.label}</span>
                    {item.hint && <span className="text-xs text-ink-400">{item.hint}</span>}
                    {isActive && <ArrowRight className="w-4 h-4 text-royal-500" />}
                  </button>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <div className="px-3 py-10 text-center text-sm text-ink-400">No results for "{query}"</div>
          )}
        </div>
        <div className="px-4 py-2.5 border-t border-ink-300/30 flex items-center gap-4 text-[11px] text-ink-400">
          <span className="flex items-center gap-1"><Command className="w-3 h-3" /> Navigate</span>
          <span className="flex items-center gap-1">↵ Select</span>
          <span className="flex items-center gap-1">↑↓ Move</span>
        </div>
      </div>
    </div>
  );
}
