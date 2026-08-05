import { useState } from 'react';
import {
  CheckSquare, FileText, AlertCircle, Plus, Filter, Search,
  CheckCircle2, User, Calendar, Flag,
} from 'lucide-react';
import { useTasks } from '@/lib/hooks';
import type { Task } from '@/types';
import { useToast } from '@/components/Toast';

const statusMeta: Record<string, { label: string; dot: string }> = {
  todo: { label: 'To Do', dot: 'bg-ink-300' },
  'in-progress': { label: 'In Progress', dot: 'bg-royal-500 animate-pulse-soft' },
  done: { label: 'Done', dot: 'bg-emerald-500' },
};
const priorityMeta: Record<string, string> = {
  high: 'bg-coral-100 text-coral-700', medium: 'bg-amber-100 text-amber-700', low: 'bg-ink-300/30 text-ink-500',
};
const typeMeta: Record<string, { icon: typeof CheckSquare; color: string; bg: string }> = {
  approval: { icon: CheckSquare, color: 'text-royal-600', bg: 'bg-royal-50' },
  review: { icon: FileText, color: 'text-accent-600', bg: 'bg-accent-50' },
  action: { icon: AlertCircle, color: 'text-amber-600', bg: 'bg-amber-50' },
};
const columns = ['todo', 'in-progress', 'done'] as const;

export function TaskCenter() {
  const { toast } = useToast();
  const { tasks, loading, updateTask, createTask } = useTasks();
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'kanban' | 'list'>('kanban');

  const filtered = tasks.filter((t) => t.title.toLowerCase().includes(query.toLowerCase()));

  const moveTask = async (id: string, dir: -1 | 1) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const idx = columns.indexOf(task.status as typeof columns[number]);
    const next = columns[Math.max(0, Math.min(columns.length - 1, idx + dir))];
    await updateTask(id, { status: next as Task['status'] });
  };

  const complete = async (id: string) => {
    await updateTask(id, { status: 'done' });
    toast({ kind: 'success', title: 'Task completed' });
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tasks…" className="input pl-10" />
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost px-3 py-2 text-sm"><Filter className="w-4 h-4" /> Filter</button>
          <div className="flex items-center gap-1 clay-sm p-1">
            <button onClick={() => setView('kanban')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === 'kanban' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}>Kanban</button>
            <button onClick={() => setView('list')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === 'list' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}>List</button>
          </div>
          <button onClick={() => createTask({ title: 'New Task', type: 'action', form: '', assignee: 'You', due: 'Today', priority: 'medium', status: 'todo' })} className="btn-primary px-3 py-2 text-sm"><Plus className="w-4 h-4" /> New Task</button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="clay p-4 h-64"><div className="skeleton h-6 w-24 mb-4" /><div className="space-y-2">{Array.from({ length: 3 }).map((_, j) => <div key={j} className="skeleton h-20 w-full rounded-xl" />)}</div></div>)}</div>
      ) : view === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {columns.map((col) => {
            const meta = statusMeta[col];
            const items = filtered.filter((t) => t.status === col);
            return (
              <div key={col} className="clay p-4 min-h-[400px]">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                    <h3 className="text-sm font-bold text-ink-900">{meta.label}</h3>
                    <span className="chip text-[10px] bg-canvas text-ink-500">{items.length}</span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {items.map((t) => {
                    const tm = typeMeta[t.type];
                    const Icon = tm.icon;
                    return (
                      <div key={t.id} className="clay-sm p-3.5 card-hover animate-fade-up">
                        <div className="flex items-start justify-between mb-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tm.bg}`}><Icon className={`w-4 h-4 ${tm.color}`} /></div>
                          <span className={`chip text-[10px] capitalize ${priorityMeta[t.priority]}`}><Flag className="w-2.5 h-2.5" /> {t.priority}</span>
                        </div>
                        <p className="text-sm font-semibold text-ink-900 leading-snug">{t.title}</p>
                        <div className="flex items-center gap-3 mt-3 text-[11px] text-ink-400"><span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {t.form || '—'}</span></div>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-300/20">
                          <div className="flex items-center gap-2 text-[11px] text-ink-400">
                            <span className="flex items-center gap-1"><User className="w-3 h-3" /> {t.assignee}</span>
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {t.due || '—'}</span>
                          </div>
                          {col !== 'done' && (
                            <div className="flex items-center gap-1">
                              {col !== 'todo' && <button onClick={() => moveTask(t.id, -1)} className="p-1 rounded text-ink-400 hover:bg-canvas hover:text-ink-700 text-xs">←</button>}
                              <button onClick={() => moveTask(t.id, 1)} className="p-1 rounded text-ink-400 hover:bg-canvas hover:text-ink-700 text-xs">→</button>
                              <button onClick={() => complete(t.id)} className="p-1 rounded text-emerald-500 hover:bg-emerald-50"><CheckCircle2 className="w-4 h-4" /></button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {items.length === 0 && <p className="text-xs text-ink-400 text-center py-8">No tasks</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="clay overflow-hidden">
          {filtered.map((t) => {
            const tm = typeMeta[t.type];
            const Icon = tm.icon;
            return (
              <div key={t.id} className="flex items-center gap-4 px-5 py-3.5 border-b border-ink-300/10 last:border-0 hover:bg-canvas/50 transition-colors">
                <button onClick={() => complete(t.id)} className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${t.status === 'done' ? 'bg-emerald-500 border-emerald-500' : 'border-ink-300/50 hover:border-royal-400'}`}>{t.status === 'done' && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}</button>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tm.bg}`}><Icon className={`w-4 h-4 ${tm.color}`} /></div>
                <div className="flex-1 min-w-0"><p className={`text-sm font-semibold ${t.status === 'done' ? 'text-ink-400 line-through' : 'text-ink-900'}`}>{t.title}</p><p className="text-xs text-ink-400">{t.form || '—'}</p></div>
                <span className={`chip text-[10px] capitalize ${priorityMeta[t.priority]}`}>{t.priority}</span>
                <span className="text-xs text-ink-400 hidden sm:block">{t.due || '—'}</span>
              </div>
            );
          })}
          {filtered.length === 0 && <div className="p-12 text-center text-sm text-ink-400">No tasks yet.</div>}
        </div>
      )}
    </div>
  );
}
