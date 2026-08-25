import { useState } from 'react';
import {
  Search, LayoutGrid, Table as TableIcon, Plus, MoreHorizontal, Copy,
  Archive, Trash2, Share2, Sparkles, Filter, ArrowUpDown,
} from 'lucide-react';
import { useForms } from '@/lib/hooks';
import type { FormDoc } from '@/types';
import type { RouteId } from '@/lib/nav';
import { useToast } from '@/components/Toast';

import { formatDateRealtime } from '@/lib/data';

const colorMap: Record<string, string> = {
  royal: '#6366F1', accent: '#8B5CF6', emerald: '#10B981', amber: '#F59E0B', coral: '#EF4444',
};

export function Forms({ onNavigate, onOpenForm, onNewForm }: { onNavigate: (r: RouteId) => void; onOpenForm: (f: FormDoc) => void; onNewForm: () => void }) {
  const { toast } = useToast();
  const { forms, loading, createForm, duplicateForm, updateForm, deleteForm } = useForms();
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'published' | 'archived'>('all');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const filtered = forms.filter((f) =>
    f.title.toLowerCase().includes(query.toLowerCase()) &&
    (statusFilter === 'all' || f.status === statusFilter),
  );

  const handleNew = async () => {
    const nowIso = new Date().toISOString();
    const todayDate = formatDateRealtime(nowIso);
    const id = await createForm({ title: 'Untitled Form', emoji: '📝', color: 'royal', created_at: nowIso } as any);
    if (id) {
      onOpenForm({
        id,
        title: 'Untitled Form',
        description: '',
        status: 'draft',
        fields: [],
        submissions: 0,
        conversion: 0,
        created_at: nowIso,
        updatedAt: todayDate,
        category: 'General',
        emoji: '📝',
        color: 'royal',
      });
    }
  };

  const actions = [
    { label: 'Open in Workspace', icon: Sparkles, action: (f: FormDoc) => { onOpenForm(f); } },
    { label: 'Duplicate', icon: Copy, action: async (f: FormDoc) => { await duplicateForm(f); toast({ kind: 'success', title: 'Form duplicated', desc: f.title }); } },
    { label: 'Publish', icon: Share2, action: async (f: FormDoc) => { await updateForm(f.id, { status: 'published' }); toast({ kind: 'success', title: 'Form published' }); } },
    { label: 'Archive', icon: Archive, action: async (f: FormDoc) => { await updateForm(f.id, { status: 'archived' }); toast({ kind: 'info', title: 'Form archived' }); } },
    { label: 'Delete', icon: Trash2, action: async (f: FormDoc) => { await deleteForm(f.id); toast({ kind: 'error', title: 'Form deleted' }); } },
  ];

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search forms…" className="input pl-10" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 clay-sm p-1">
            {(['all', 'draft', 'published', 'archived'] as const).map((s) => (
              <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${statusFilter === s ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-500 hover:text-ink-700'}`}>{s}</button>
            ))}
          </div>
          <button className="btn-ghost px-3 py-2 text-sm"><Filter className="w-4 h-4" /> Filter</button>
          <button className="btn-ghost px-3 py-2 text-sm"><ArrowUpDown className="w-4 h-4" /> Sort</button>
          <div className="flex items-center gap-1 clay-sm p-1">
            <button onClick={() => setView('grid')} className={`p-2 rounded-lg transition-all ${view === 'grid' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}><LayoutGrid className="w-4 h-4" /></button>
            <button onClick={() => setView('table')} className={`p-2 rounded-lg transition-all ${view === 'table' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}><TableIcon className="w-4 h-4" /></button>
          </div>
          <button onClick={handleNew} className="btn-primary px-4 py-2 text-sm"><Plus className="w-4 h-4" /> New Form</button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="clay p-5 h-[200px]"><div className="skeleton h-11 w-11 rounded-xl mb-4" /><div className="skeleton h-4 w-3/4 mb-2" /><div className="skeleton h-3 w-full" /><div className="skeleton h-3 w-2/3" /></div>)}
        </div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <button onClick={onNewForm} className="clay p-6 border-2 border-dashed border-ink-300/40 hover:border-royal-400 hover:bg-royal-50/30 transition-all duration-300 flex flex-col items-center justify-center gap-3 min-h-[200px] group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center shadow-clay group-hover:scale-110 transition-transform duration-300"><Sparkles className="w-6 h-6 text-white" /></div>
            <div className="text-center"><p className="font-semibold text-ink-900">Generate with AI</p><p className="text-xs text-ink-400 mt-0.5">Describe a form to build</p></div>
          </button>
          {filtered.map((f, i) => (
            <div key={f.id} className="clay p-5 card-hover animate-fade-up relative group" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center text-xl" style={{ background: `${colorMap[f.color] ?? '#6366F1'}15` }}>{f.emoji}</div>
                <div className="relative">
                  <button onClick={() => setMenuOpen(menuOpen === f.id ? null : f.id)} className="p-1.5 rounded-lg text-ink-400 hover:bg-canvas hover:text-ink-700 transition-colors"><MoreHorizontal className="w-4 h-4" /></button>
                  {menuOpen === f.id && (<>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />
                    <div className="absolute right-0 top-9 z-20 clay-lg p-1.5 w-48 animate-scale-in">
                      {actions.map((a) => { const Icon = a.icon; return (
                        <button key={a.label} onClick={() => { a.action(f); setMenuOpen(null); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-ink-700 hover:bg-canvas transition-colors text-left"><Icon className="w-4 h-4 text-ink-400" /> {a.label}</button>
                      ); })}
                    </div>
                  </>)}
                </div>
              </div>
              <button onClick={() => onOpenForm(f)} className="block text-left w-full">
                <h3 className="font-bold text-ink-900 leading-snug">{f.title}</h3>
                <p className="text-xs text-ink-500 mt-1 line-clamp-2 leading-relaxed">{f.description || 'No description yet.'}</p>
              </button>
              <div className="flex items-center gap-2 mt-4">
                <span className={`chip text-[10px] ${f.status === 'published' ? 'bg-emerald-50 text-emerald-600' : f.status === 'draft' ? 'bg-amber-50 text-amber-600' : 'bg-canvas text-ink-400'}`}>{f.status}</span>
                <span className="chip text-[10px] bg-canvas text-ink-500">{f.category}</span>
              </div>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-ink-300/20">
                <div><p className="text-lg font-bold text-ink-900">{f.submissions.toLocaleString()}</p><p className="text-[10px] text-ink-400 uppercase tracking-wider">Submissions</p></div>
                <p className="text-[11px] text-ink-400">{f.updatedAt}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="clay overflow-hidden animate-fade-up">
          <table className="w-full">
            <thead>
              <tr className="border-b border-ink-300/20 bg-canvas/50">
                <th className="text-left text-[11px] font-bold uppercase tracking-wider text-ink-400 px-5 py-3">Form</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-wider text-ink-400 px-5 py-3">Status</th>
                <th className="text-left text-[11px] font-bold uppercase tracking-wider text-ink-400 px-5 py-3 hidden md:table-cell">Category</th>
                <th className="text-right text-[11px] font-bold uppercase tracking-wider text-ink-400 px-5 py-3">Submissions</th>
                <th className="text-right text-[11px] font-bold uppercase tracking-wider text-ink-400 px-5 py-3 hidden lg:table-cell">Updated</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id} className="border-b border-ink-300/10 last:border-0 hover:bg-canvas/50 transition-colors group">
                  <td className="px-5 py-3.5">
                    <button onClick={() => onOpenForm(f)} className="flex items-center gap-3 text-left">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0" style={{ background: `${colorMap[f.color] ?? '#6366F1'}15` }}>{f.emoji}</div>
                      <div className="min-w-0"><p className="text-sm font-semibold text-ink-900 truncate">{f.title}</p><p className="text-xs text-ink-400 truncate max-w-[280px]">{f.description || 'No description'}</p></div>
                    </button>
                  </td>
                  <td className="px-5 py-3.5"><span className={`chip text-[10px] ${f.status === 'published' ? 'bg-emerald-50 text-emerald-600' : f.status === 'draft' ? 'bg-amber-50 text-amber-600' : 'bg-canvas text-ink-400'}`}>{f.status}</span></td>
                  <td className="px-5 py-3.5 hidden md:table-cell"><span className="text-sm text-ink-500">{f.category}</span></td>
                  <td className="px-5 py-3.5 text-right text-sm font-semibold text-ink-900">{f.submissions.toLocaleString()}</td>
                  <td className="px-5 py-3.5 text-right text-xs text-ink-400 hidden lg:table-cell">{f.updatedAt}</td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => onOpenForm(f)} title="Open Workspace" className="p-1.5 rounded-lg text-ink-400 hover:bg-white hover:text-royal-600 transition-colors">
                        <Sparkles className="w-4 h-4" />
                      </button>
                      <button onClick={() => duplicateForm(f)} title="Duplicate" className="p-1.5 rounded-lg text-ink-400 hover:bg-white hover:text-ink-700 transition-colors">
                        <Copy className="w-4 h-4" />
                      </button>
                      <button onClick={() => deleteForm(f.id)} title="Delete Form" className="p-1.5 rounded-lg text-ink-400 hover:bg-coral-50 hover:text-coral-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && filtered.length === 0 && <div className="clay p-12 text-center"><p className="text-sm text-ink-400">No forms match your filters. Create one to get started.</p></div>}
    </div>
  );
}
