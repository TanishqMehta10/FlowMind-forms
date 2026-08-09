import { useState, useMemo } from 'react';
import {
  Search, Filter, ChevronDown, X, CheckCircle2, Clock, AlertCircle, FileText,
  Download, Layers, Sparkles, FolderCheck, ChevronRight, LayoutGrid, List,
} from 'lucide-react';
import { useSubmissions, useForms } from '@/lib/hooks';
import type { Submission, FormDoc } from '@/types';
import { useToast } from '@/components/Toast';

const statusMeta: Record<string, { color: string; bg: string; icon: typeof Clock }> = {
  pending: { color: 'text-amber-600', bg: 'bg-amber-50', icon: Clock },
  approved: { color: 'text-emerald-600', bg: 'bg-emerald-50', icon: CheckCircle2 },
  rejected: { color: 'text-coral-600', bg: 'bg-coral-50', icon: AlertCircle },
  review: { color: 'text-royal-600', bg: 'bg-royal-50', icon: FileText },
};

const priorityMeta: Record<string, string> = {
  high: 'bg-coral-100 text-coral-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-ink-300/30 text-ink-500',
};

const colorMap: Record<string, string> = {
  royal: '#6366F1',
  accent: '#8B5CF6',
  emerald: '#10B981',
  amber: '#F59E0B',
  coral: '#EF4444',
};

export function Submissions() {
  const { toast } = useToast();
  const { submissions, loading, updateStatus } = useSubmissions();
  const { forms } = useForms();

  const [selectedFormId, setSelectedFormId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grouped' | 'table'>('grouped');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsedForms, setCollapsedForms] = useState<Set<string>>(new Set());

  // Build map of forms for fast lookup
  const formMap = useMemo(() => {
    const map = new Map<string, FormDoc>();
    forms.forEach((f) => map.set(f.id, f));
    return map;
  }, [forms]);

  // Enrich submissions with form metadata
  const enrichedSubmissions = useMemo(() => {
    return submissions.map((s) => {
      const parentForm = formMap.get(s.formId);
      return {
        ...s,
        formTitle: parentForm?.title ?? s.formTitle ?? 'Custom Form',
        emoji: parentForm?.emoji ?? '📝',
        color: parentForm?.color ?? 'royal',
        category: parentForm?.category ?? 'General',
      };
    });
  }, [submissions, formMap]);

  // Group submissions by formId
  const groupedSubmissions = useMemo(() => {
    const groups: Record<string, { form: FormDoc | null; formTitle: string; emoji: string; color: string; items: typeof enrichedSubmissions }> = {};

    enrichedSubmissions.forEach((s) => {
      // Filter check
      const matchesSearch =
        s.respondent.toLowerCase().includes(query.toLowerCase()) ||
        s.email.toLowerCase().includes(query.toLowerCase()) ||
        s.formTitle.toLowerCase().includes(query.toLowerCase()) ||
        Object.values(s.data).some((v) => String(v).toLowerCase().includes(query.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
      const matchesForm = selectedFormId === 'all' || s.formId === selectedFormId;

      if (matchesSearch && matchesStatus && matchesForm) {
        const key = s.formId || 'unknown';
        if (!groups[key]) {
          const parentForm = formMap.get(s.formId) ?? null;
          groups[key] = {
            form: parentForm,
            formTitle: s.formTitle,
            emoji: s.emoji,
            color: s.color,
            items: [],
          };
        }
        groups[key].items.push(s);
      }
    });

    return groups;
  }, [enrichedSubmissions, query, statusFilter, selectedFormId, formMap]);

  // Flattened filtered list for single table view
  const filteredSubmissions = useMemo(() => {
    return Object.values(groupedSubmissions).flatMap((g) => g.items);
  }, [groupedSubmissions]);

  // Count submissions per form for tabs
  const formCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    submissions.forEach((s) => {
      counts[s.formId] = (counts[s.formId] || 0) + 1;
    });
    return counts;
  }, [submissions]);

  const toggleCollapse = (formIdKey: string) => {
    setCollapsedForms((prev) => {
      const next = new Set(prev);
      if (next.has(formIdKey)) next.delete(formIdKey);
      else next.add(formIdKey);
      return next;
    });
  };

  const openDetail = (s: Submission) => {
    setSelectedSubmission(s);
    setDrawerOpen(true);
  };

  const approve = async (id: string) => {
    setSelectedSubmission((prev) => (prev ? { ...prev, status: 'approved' } : null));
    await updateStatus(id, 'approved');
    toast({ kind: 'success', title: 'Submission approved' });
    setDrawerOpen(false);
  };

  const reject = async (id: string) => {
    setSelectedSubmission((prev) => (prev ? { ...prev, status: 'rejected' } : null));
    await updateStatus(id, 'rejected');
    toast({ kind: 'error', title: 'Submission rejected' });
    setDrawerOpen(false);
  };

  const exportCSV = (formTitle: string, items: typeof enrichedSubmissions) => {
    if (!items.length) return;
    const keys = Array.from(new Set(items.flatMap((i) => Object.keys(i.data))));
    const headers = ['Respondent', 'Email', 'Status', 'Submitted At', ...keys];
    const rows = items.map((i) => [
      `"${i.respondent}"`,
      `"${i.email}"`,
      `"${i.status}"`,
      `"${i.submittedAt}"`,
      ...keys.map((k) => `"${(i.data[k] || '').replace(/"/g, '""')}"`),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${formTitle.replace(/\s+/g, '_')}_Submissions.csv`;
    link.click();
    toast({ kind: 'success', title: `Exported ${items.length} responses for ${formTitle}` });
  };

  if (loading) {
    return (
      <div className="p-4 lg:p-8 space-y-4 max-w-[1400px] mx-auto">
        <div className="skeleton h-12 w-full rounded-2xl" />
        <div className="skeleton h-10 w-3/4 rounded-xl" />
        <div className="space-y-4 pt-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton h-48 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      {/* Top Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by respondent, email, or answer content…"
            className="input pl-10"
          />
        </div>

        {/* View Mode & Global Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Status Filter */}
          <div className="flex items-center gap-1 clay-sm p-1">
            {['all', 'pending', 'review', 'approved', 'rejected'].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  statusFilter === s ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-500 hover:text-ink-700'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Grouped vs Table Toggle */}
          <div className="flex items-center gap-1 clay-sm p-1">
            <button
              onClick={() => setViewMode('grouped')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'grouped' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-500 hover:text-ink-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Grouped
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'table' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-500 hover:text-ink-700'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Flat Table
            </button>
          </div>

          <button
            onClick={() => exportCSV('All_Forms', filteredSubmissions)}
            className="btn-ghost px-3 py-2 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5" /> Export All CSV
          </button>
        </div>
      </div>

      {/* Form Categorization Tabs */}
      <div className="clay-sm p-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setSelectedFormId('all')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
            selectedFormId === 'all'
              ? 'bg-royal-600 text-white shadow-clay-sm'
              : 'bg-white text-ink-600 hover:bg-canvas border border-ink-300/30'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>All Forms</span>
          <span
            className={`chip text-[10px] px-1.5 py-0.5 ${
              selectedFormId === 'all' ? 'bg-white/20 text-white' : 'bg-canvas text-ink-500'
            }`}
          >
            {submissions.length}
          </span>
        </button>

        {forms.map((f) => {
          const active = selectedFormId === f.id;
          const count = formCounts[f.id] || 0;
          return (
            <button
              key={f.id}
              onClick={() => setSelectedFormId(f.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                active
                  ? 'bg-royal-600 text-white shadow-clay-sm'
                  : 'bg-white text-ink-700 hover:border-royal-300 border border-ink-300/30'
              }`}
            >
              <span className="text-base leading-none">{f.emoji}</span>
              <span className="max-w-[150px] truncate">{f.title}</span>
              <span
                className={`chip text-[10px] px-1.5 py-0.5 ${
                  active ? 'bg-white/20 text-white' : 'bg-canvas text-ink-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      {viewMode === 'grouped' ? (
        /* Grouped by Form Cards */
        <div className="space-y-6">
          {Object.keys(groupedSubmissions).length === 0 ? (
            <div className="clay-lg p-12 text-center text-sm text-ink-400">
              <FolderCheck className="w-10 h-10 mx-auto mb-3 text-ink-300" />
              No submissions match your search or filter criteria.
            </div>
          ) : (
            Object.entries(groupedSubmissions).map(([formIdKey, group]) => {
              const isCollapsed = collapsedForms.has(formIdKey);
              const items = group.items;
              const pendingCount = items.filter((i) => i.status === 'pending').length;
              const approvedCount = items.filter((i) => i.status === 'approved').length;

              return (
                <div key={formIdKey} className="clay-lg overflow-hidden animate-fade-up">
                  {/* Form Group Header */}
                  <div
                    onClick={() => toggleCollapse(formIdKey)}
                    className="p-5 border-b border-ink-300/20 bg-gradient-to-r from-canvas/60 via-white to-canvas/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-canvas/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <button className="p-1 rounded text-ink-400 hover:text-ink-700">
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                        />
                      </button>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 shadow-clay-sm"
                        style={{ background: `${colorMap[group.color] ?? '#6366F1'}15` }}
                      >
                        {group.emoji}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-ink-900 truncate">{group.formTitle}</h3>
                          <span className="chip text-[10px] bg-royal-50 text-royal-700">
                            {items.length} {items.length === 1 ? 'submission' : 'submissions'}
                          </span>
                        </div>
                        <p className="text-xs text-ink-400 mt-0.5">
                          {pendingCount > 0 ? `${pendingCount} pending review · ` : ''}
                          {approvedCount} approved
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          exportCSV(group.formTitle, items);
                        }}
                        className="btn-soft px-3 py-1.5 text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" /> CSV
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFormId(formIdKey);
                        }}
                        className="btn-ghost px-3 py-1.5 text-xs font-semibold"
                      >
                        Focus Form <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Form Submissions Table */}
                  {!isCollapsed && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-ink-300/10 bg-canvas/30 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                            <th className="px-5 py-3">Respondent</th>
                            <th className="px-5 py-3">Status</th>
                            <th className="px-5 py-3 hidden sm:table-cell">Priority</th>
                            <th className="px-5 py-3 hidden md:table-cell">Key Answer</th>
                            <th className="px-5 py-3 hidden lg:table-cell">Submitted</th>
                            <th className="px-5 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((s) => {
                            const sm = statusMeta[s.status];
                            const Icon = sm.icon;
                            const firstAnswer = Object.entries(s.data)[0];
                            const answerPreview = firstAnswer ? `${firstAnswer[0]}: ${firstAnswer[1]}` : '—';

                            return (
                              <tr
                                key={s.id}
                                onClick={() => openDetail(s)}
                                className="border-b border-ink-300/10 last:border-0 hover:bg-canvas/40 transition-colors cursor-pointer group"
                              >
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-royal-400 to-accent-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                                      {s.respondent.split(' ').map((n) => n[0]).join('') || '?'}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-semibold text-ink-900 truncate">
                                        {s.respondent || 'Anonymous'}
                                      </p>
                                      <p className="text-xs text-ink-400 truncate">{s.email}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-5 py-3.5">
                                  <span className={`chip text-[10px] ${sm.bg} ${sm.color}`}>
                                    <Icon className="w-3 h-3" /> {s.status}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 hidden sm:table-cell">
                                  <span className={`chip text-[10px] capitalize ${priorityMeta[s.priority]}`}>
                                    {s.priority}
                                  </span>
                                </td>
                                <td className="px-5 py-3.5 hidden md:table-cell max-w-xs">
                                  <p className="text-xs text-ink-700 truncate">{answerPreview}</p>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-ink-400 hidden lg:table-cell">
                                  {s.submittedAt}
                                </td>
                                <td className="px-5 py-3.5 text-right">
                                  <button className="btn-ghost p-1.5 text-xs text-ink-400 group-hover:text-royal-600">
                                    View <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* Flat Table View */
        <div className="clay-lg overflow-hidden animate-fade-up">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-ink-300/20 bg-canvas/50 text-[11px] font-bold uppercase tracking-wider text-ink-400">
                  <th className="px-5 py-3">Respondent</th>
                  <th className="px-5 py-3">Form</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 hidden sm:table-cell">Priority</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Submitted</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubmissions.map((s) => {
                  const sm = statusMeta[s.status];
                  const Icon = sm.icon;
                  return (
                    <tr
                      key={s.id}
                      onClick={() => openDetail(s)}
                      className="border-b border-ink-300/10 last:border-0 hover:bg-canvas/50 transition-colors cursor-pointer group"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-royal-400 to-accent-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {s.respondent.split(' ').map((n) => n[0]).join('') || '?'}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink-900 truncate">{s.respondent || 'Anonymous'}</p>
                            <p className="text-xs text-ink-400 truncate">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{s.emoji}</span>
                          <span className="text-sm text-ink-900 font-medium truncate">{s.formTitle}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`chip text-[10px] ${sm.bg} ${sm.color}`}>
                          <Icon className="w-3 h-3" /> {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 hidden sm:table-cell">
                        <span className={`chip text-[10px] capitalize ${priorityMeta[s.priority]}`}>{s.priority}</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-400 hidden lg:table-cell">{s.submittedAt}</td>
                      <td className="px-5 py-3.5 text-right">
                        <button className="btn-ghost p-1.5 text-xs text-ink-400 group-hover:text-royal-600">
                          View <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredSubmissions.length === 0 && (
              <div className="p-12 text-center text-sm text-ink-400">
                No submissions found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Submission Detail Drawer */}
      {drawerOpen && selectedSubmission && (
        <div className="fixed inset-0 z-[120] flex justify-end">
          <div className="absolute inset-0 bg-ink-900/20 backdrop-blur-sm animate-fade-in" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-full max-w-md bg-white shadow-clay-lg h-full overflow-y-auto animate-slide-in-right">
            <div className="sticky top-0 glass px-5 py-4 flex items-center justify-between border-b border-ink-300/20 z-10">
              <div>
                <p className="text-sm font-bold text-ink-900">{selectedSubmission.formTitle}</p>
                <p className="text-xs text-ink-400">Submission ID: {selectedSubmission.id.slice(0, 8)}</p>
              </div>
              <button onClick={() => setDrawerOpen(false)} className="p-2 rounded-lg text-ink-400 hover:bg-canvas">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-400 to-accent-400 flex items-center justify-center text-white font-bold text-base shadow-clay-sm">
                  {selectedSubmission.respondent.split(' ').map((n) => n[0]).join('') || '?'}
                </div>
                <div>
                  <p className="font-bold text-ink-900">{selectedSubmission.respondent || 'Anonymous'}</p>
                  <p className="text-xs text-ink-400">{selectedSubmission.email}</p>
                </div>
                <span className={`chip text-[10px] ml-auto ${statusMeta[selectedSubmission.status].bg} ${statusMeta[selectedSubmission.status].color}`}>
                  {selectedSubmission.status}
                </span>
              </div>

              <div className="clay-sm p-4 space-y-2.5">
                <p className="label">Submission Audit Trail</p>
                {[
                  { icon: FileText, label: 'Form submitted', time: selectedSubmission.submittedAt, color: 'text-royal-600', bg: 'bg-royal-50' },
                  { icon: Clock, label: 'Workflow trigger executed', time: 'Immediate', color: 'text-amber-600', bg: 'bg-amber-50' },
                  {
                    icon: CheckCircle2,
                    label: selectedSubmission.status === 'approved' ? 'Approved by Manager' : selectedSubmission.status === 'rejected' ? 'Rejected' : 'Awaiting review',
                    time: selectedSubmission.status !== 'pending' ? 'Reviewed' : 'Pending',
                    color: selectedSubmission.status === 'rejected' ? 'text-coral-600' : 'text-emerald-600',
                    bg: selectedSubmission.status === 'rejected' ? 'bg-coral-50' : 'bg-emerald-50',
                  },
                ].map((t, i) => {
                  const Icon = t.icon;
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${t.bg}`}>
                        <Icon className={`w-3.5 h-3.5 ${t.color}`} />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-ink-900">{t.label}</p>
                        <p className="text-xs text-ink-400">{t.time}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <p className="label mb-2">Captured Response Data</p>
                <div className="clay-sm p-4 space-y-3 bg-canvas/30">
                  {Object.entries(selectedSubmission.data).length === 0 ? (
                    <p className="text-sm text-ink-400">No response data captured.</p>
                  ) : (
                    Object.entries(selectedSubmission.data).map(([k, v]) => (
                      <div key={k} className="border-b border-ink-300/10 pb-2 last:border-0 last:pb-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-ink-500">{k}</p>
                        <p className="text-sm text-ink-900 font-medium mt-0.5 break-words">{v}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button onClick={() => approve(selectedSubmission.id)} className="btn-primary flex-1 py-2.5 text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Approve
                </button>
                <button onClick={() => reject(selectedSubmission.id)} className="btn-danger flex-1 py-2.5 text-sm">
                  <X className="w-4 h-4" /> Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
