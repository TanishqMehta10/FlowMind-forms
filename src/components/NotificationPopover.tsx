import { useState, useRef, useEffect } from 'react';
import { Bell, Check, Trash2, FileText, CheckSquare, Sparkles, ExternalLink, X } from 'lucide-react';
import { useSubmissions, useTasks } from '@/lib/hooks';

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const { submissions } = useSubmissions();
  const { tasks } = useTasks();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Generate notifications list from real active submissions and tasks
  const notifications = [
    ...submissions.map((s) => ({
      id: `sub_${s.id}`,
      title: `New submission for ${s.formTitle || 'Form'}`,
      description: `${s.respondent} (${s.email}) submitted response`,
      time: s.submittedAt || 'Just now',
      type: 'submission' as const,
      status: s.status,
    })),
    ...tasks.map((t) => ({
      id: `task_${t.id}`,
      title: `Task: ${t.title}`,
      description: `Assigned to ${t.assignee} · Priority ${t.priority}`,
      time: t.due || 'Today',
      type: 'task' as const,
      status: t.status,
    })),
  ];

  const unreadItems = notifications.filter((n) => !readIds.includes(n.id));
  const unreadCount = unreadItems.length;

  const markAllRead = () => {
    setReadIds(notifications.map((n) => n.id));
  };

  const markSingleRead = (id: string) => {
    if (!readIds.includes(id)) {
      setReadIds((prev) => [...prev, id]);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Button */}
      <button
        onClick={() => setOpen(!open)}
        className="relative clay-sm p-2.5 hover:text-royal-600 transition-colors group shrink-0"
        title="Workspace Notifications"
      >
        <Bell className="w-[18px] h-[18px] text-ink-500 group-hover:text-royal-600" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 px-1 min-w-[16px] h-4 text-[9px] font-bold leading-none text-white bg-coral-500 rounded-full flex items-center justify-center ring-2 ring-white animate-pulse-soft">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown Panel */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white shadow-clay-lg rounded-2xl border border-ink-300/20 z-[100] overflow-hidden animate-scale-up">
          {/* Panel Header */}
          <div className="p-4 bg-gradient-to-r from-royal-50/50 to-canvas border-b border-ink-300/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-royal-600" />
              <h3 className="text-sm font-bold text-ink-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="chip text-[10px] bg-royal-100 text-royal-700 font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-xs text-royal-600 hover:text-royal-700 font-semibold flex items-center gap-1 hover:underline"
                >
                  <Check className="w-3 h-3" /> Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-ink-400 hover:bg-canvas"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-ink-300/10">
            {notifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-canvas mx-auto flex items-center justify-center text-ink-400">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-ink-700">All caught up!</p>
                <p className="text-[11px] text-ink-400">No active workspace alerts or notifications right now.</p>
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = readIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => markSingleRead(item.id)}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-canvas/60 ${
                      !isRead ? 'bg-royal-50/20' : ''
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        item.type === 'submission'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-royal-50 text-royal-600'
                      }`}
                    >
                      {item.type === 'submission' ? (
                        <FileText className="w-3.5 h-3.5" />
                      ) : (
                        <CheckSquare className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className={`text-xs font-bold truncate ${!isRead ? 'text-ink-900' : 'text-ink-600'}`}>
                          {item.title}
                        </p>
                        <span className="text-[10px] text-ink-400 shrink-0">{item.time}</span>
                      </div>
                      <p className="text-[11px] text-ink-500 mt-0.5 truncate">{item.description}</p>
                    </div>
                    {!isRead && (
                      <span className="w-2 h-2 rounded-full bg-royal-500 shrink-0 mt-1.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-2.5 bg-canvas/40 border-t border-ink-300/10 text-center">
              <button
                onClick={markAllRead}
                className="text-[11px] font-semibold text-ink-500 hover:text-ink-800 transition-colors"
              >
                Clear Unread Badges
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
