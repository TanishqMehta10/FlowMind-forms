import { useState } from 'react';
import {
  CheckSquare, FileText, AlertCircle, Plus, Filter, Search,
  CheckCircle2, User, Calendar, Flag, X, ArrowRight, Trash2, ExternalLink, Sparkles
} from 'lucide-react';
import { useTasks, useForms } from '@/lib/hooks';
import type { Task, FormDoc } from '@/types';
import type { RouteId } from '@/lib/nav';
import { useToast } from '@/components/Toast';

const statusMeta: Record<string, { label: string; dot: string; bg: string; color: string }> = {
  todo: { label: 'To Do', dot: 'bg-ink-300', bg: 'bg-canvas', color: 'text-ink-600' },
  'in-progress': { label: 'In Progress', dot: 'bg-royal-500 animate-pulse-soft', bg: 'bg-royal-50', color: 'text-royal-700' },
  done: { label: 'Done', dot: 'bg-emerald-500', bg: 'bg-emerald-50', color: 'text-emerald-700' },
};

const priorityMeta: Record<string, string> = {
  high: 'bg-coral-100 text-coral-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-ink-300/30 text-ink-500',
};

const typeMeta: Record<string, { icon: typeof CheckSquare; label: string; color: string; bg: string }> = {
  approval: { icon: CheckSquare, label: 'Approval Request', color: 'text-royal-600', bg: 'bg-royal-50' },
  review: { icon: FileText, label: 'Review Submission', color: 'text-accent-600', bg: 'bg-accent-50' },
  action: { icon: AlertCircle, label: 'Action Required', color: 'text-amber-600', bg: 'bg-amber-50' },
};

const columns = ['todo', 'in-progress', 'done'] as const;

export function TaskCenter({
  onNavigate,
  onOpenForm,
}: {
  onNavigate?: (r: RouteId) => void;
  onOpenForm?: (f: FormDoc) => void;
}) {
  const { toast } = useToast();
  const { tasks, loading, updateTask, createTask, deleteTask } = useTasks();
  const { forms } = useForms();

  const [query, setQuery] = useState('');
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // New task form state
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<Task['type']>('review');
  const [newFormId, setNewFormId] = useState('');
  const [newAssignee, setNewAssignee] = useState('Tanishq Mehta');
  const [newDue, setNewDue] = useState('Today');
  const [newPriority, setNewPriority] = useState<Task['priority']>('medium');
  const [newDescription, setNewDescription] = useState('');

  const filtered = tasks.filter((t) =>
    t.title.toLowerCase().includes(query.toLowerCase()) ||
    t.form.toLowerCase().includes(query.toLowerCase()) ||
    t.assignee.toLowerCase().includes(query.toLowerCase())
  );

  const moveTask = async (id: string, dir: -1 | 1) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const idx = columns.indexOf(task.status as typeof columns[number]);
    const next = columns[Math.max(0, Math.min(columns.length - 1, idx + dir))];
    await updateTask(id, { status: next as Task['status'] });
    if (selectedTask && selectedTask.id === id) {
      setSelectedTask({ ...selectedTask, status: next as Task['status'] });
    }
  };

  const complete = async (id: string) => {
    await updateTask(id, { status: 'done' });
    if (selectedTask && selectedTask.id === id) {
      setSelectedTask({ ...selectedTask, status: 'done' });
    }
    toast({ kind: 'success', title: 'Task marked as completed' });
  };

  const handleDelete = async (id: string) => {
    await deleteTask(id);
    setSelectedTask(null);
    toast({ kind: 'info', title: 'Task deleted' });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      toast({ kind: 'error', title: 'Title is required' });
      return;
    }

    const matchedForm = forms.find((f) => f.id === newFormId);
    const formName = matchedForm ? matchedForm.title : (newFormId || 'General Form');

    const success = await createTask({
      title: newTitle.trim(),
      type: newType,
      form: formName,
      form_id: matchedForm?.id || '',
      assignee: newAssignee.trim() || 'You',
      due: newDue.trim() || 'Today',
      priority: newPriority,
      status: 'todo',
      description: newDescription.trim(),
    });

    if (success) {
      toast({ kind: 'success', title: 'Task created successfully!' });
      setCreateModalOpen(false);
      setNewTitle('');
      setNewDescription('');
    } else {
      toast({ kind: 'error', title: 'Failed to create task' });
    }
  };

  const handleOpenAssociatedForm = (task: Task) => {
    const matchedForm = forms.find((f) => f.id === task.form_id || f.title.toLowerCase() === task.form.toLowerCase());
    if (matchedForm && onOpenForm) {
      onOpenForm(matchedForm);
    } else if (onNavigate) {
      onNavigate('forms');
    }
  };

  const handleOpenAssociatedSubmissions = () => {
    if (onNavigate) {
      onNavigate('submissions');
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-5">
      {/* Search & Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks by title, form name, or assignee…"
            className="input pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 clay-sm p-1">
            <button
              onClick={() => setView('kanban')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === 'kanban' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}
            >
              Kanban
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${view === 'list' ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-400'}`}
            >
              List
            </button>
          </div>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="btn-primary px-4 py-2 text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> New Task
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="clay p-4 h-64">
              <div className="skeleton h-6 w-24 mb-4" />
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, j) => (
                  <div key={j} className="skeleton h-20 w-full rounded-xl" />
                ))}
              </div>
            </div>
          ))}
        </div>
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
                    const tm = typeMeta[t.type] || typeMeta['action'];
                    const Icon = tm.icon;
                    return (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTask(t)}
                        className="clay-sm p-3.5 card-hover cursor-pointer animate-fade-up border border-transparent hover:border-royal-300 transition-all group"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tm.bg}`}>
                            <Icon className={`w-4 h-4 ${tm.color}`} />
                          </div>
                          <span className={`chip text-[10px] capitalize ${priorityMeta[t.priority]}`}>
                            <Flag className="w-2.5 h-2.5" /> {t.priority}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-ink-900 leading-snug group-hover:text-royal-600 transition-colors">
                          {t.title}
                        </p>
                        <div className="flex items-center gap-3 mt-2 text-[11px] text-ink-500 font-medium">
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3 text-royal-500" /> {t.form || 'General Form'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-ink-300/20" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2 text-[11px] text-ink-400">
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" /> {t.assignee}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {t.due || 'Today'}
                            </span>
                          </div>
                          {col !== 'done' && (
                            <div className="flex items-center gap-1">
                              {col !== 'todo' && (
                                <button
                                  onClick={() => moveTask(t.id, -1)}
                                  className="p-1 rounded text-ink-400 hover:bg-canvas hover:text-ink-700 text-xs"
                                  title="Move Left"
                                >
                                  ←
                                </button>
                              )}
                              <button
                                onClick={() => moveTask(t.id, 1)}
                                className="p-1 rounded text-ink-400 hover:bg-canvas hover:text-ink-700 text-xs"
                                title="Move Right"
                              >
                                →
                              </button>
                              <button
                                onClick={() => complete(t.id)}
                                className="p-1 rounded text-emerald-500 hover:bg-emerald-50"
                                title="Mark Completed"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {items.length === 0 && <p className="text-xs text-ink-400 text-center py-8">No tasks in this column</p>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="clay overflow-hidden">
          {filtered.map((t) => {
            const tm = typeMeta[t.type] || typeMeta['action'];
            const Icon = tm.icon;
            return (
              <div
                key={t.id}
                onClick={() => setSelectedTask(t)}
                className="flex items-center gap-4 px-5 py-3.5 border-b border-ink-300/10 last:border-0 hover:bg-canvas/50 transition-colors cursor-pointer"
              >
                <button
                  onClick={(e) => { e.stopPropagation(); complete(t.id); }}
                  className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${t.status === 'done' ? 'bg-emerald-500 border-emerald-500' : 'border-ink-300/50 hover:border-royal-400'}`}
                >
                  {t.status === 'done' && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                </button>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${tm.bg}`}>
                  <Icon className={`w-4 h-4 ${tm.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${t.status === 'done' ? 'text-ink-400 line-through' : 'text-ink-900'}`}>{t.title}</p>
                  <p className="text-xs text-ink-400">{t.form || 'General Form'}</p>
                </div>
                <span className={`chip text-[10px] capitalize ${priorityMeta[t.priority]}`}>{t.priority}</span>
                <span className="text-xs text-ink-400 hidden sm:block">{t.due || 'Today'}</span>
              </div>
            );
          })}
          {filtered.length === 0 && <div className="p-12 text-center text-sm text-ink-400">No tasks found.</div>}
        </div>
      )}

      {/* Task Details Drawer */}
      {selectedTask && (
        <div className="fixed inset-0 z-[120] flex justify-end animate-fade-in">
          <div className="absolute inset-0 bg-ink-900/30 backdrop-blur-sm" onClick={() => setSelectedTask(null)} />
          <div className="relative w-full max-w-md bg-white shadow-clay-lg h-full overflow-y-auto animate-slide-in-right p-6 space-y-6 flex flex-col justify-between">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-ink-300/20 pb-4">
                <div className="flex items-center gap-2">
                  <span className={`chip text-xs font-bold uppercase ${typeMeta[selectedTask.type]?.bg} ${typeMeta[selectedTask.type]?.color}`}>
                    {typeMeta[selectedTask.type]?.label || 'Task'}
                  </span>
                  <span className={`chip text-xs font-bold capitalize ${priorityMeta[selectedTask.priority]}`}>
                    {selectedTask.priority} priority
                  </span>
                </div>
                <button onClick={() => setSelectedTask(null)} className="p-1.5 rounded-lg text-ink-400 hover:bg-canvas">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Title & Status */}
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-ink-900 leading-snug">{selectedTask.title}</h2>
                <div className="flex items-center gap-2 pt-1">
                  <p className="text-xs font-semibold text-ink-500">Status:</p>
                  <div className="flex items-center gap-1 clay-sm p-1">
                    {(['todo', 'in-progress', 'done'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => updateTask(selectedTask.id, { status: st })}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition-all ${selectedTask.status === st ? statusMeta[st].bg + ' ' + statusMeta[st].color + ' shadow-clay-sm' : 'text-ink-400'}`}
                      >
                        {statusMeta[st].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Associated Form Integration Card */}
              <div className="clay-sm p-4 space-y-3 bg-royal-50/40 border border-royal-200/50">
                <p className="label flex items-center gap-1.5 text-royal-700">
                  <FileText className="w-4 h-4 text-royal-600" /> Associated Form
                </p>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-ink-900">{selectedTask.form || 'General Form'}</p>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => handleOpenAssociatedForm(selectedTask)}
                    className="btn-secondary flex-1 text-xs py-2 flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-royal-600" /> Open Workspace
                  </button>
                  <button
                    onClick={handleOpenAssociatedSubmissions}
                    className="btn-ghost flex-1 text-xs py-2 flex items-center justify-center gap-1.5 bg-white border border-ink-300/30"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Submissions
                  </button>
                </div>
              </div>

              {/* Metadata details */}
              <div className="space-y-3 clay-sm p-4">
                <div className="flex items-center justify-between text-xs border-b border-ink-300/10 pb-2">
                  <span className="text-ink-400 font-medium">Assignee</span>
                  <span className="font-bold text-ink-900 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-royal-500" /> {selectedTask.assignee}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-ink-400 font-medium">Due Date</span>
                  <span className="font-bold text-ink-900 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" /> {selectedTask.due || 'Today'}
                  </span>
                </div>
              </div>

              {/* Description */}
              {selectedTask.description && (
                <div className="space-y-1.5">
                  <p className="label">Instructions / Notes</p>
                  <p className="text-sm text-ink-700 clay-sm p-3.5 leading-relaxed bg-canvas/40">
                    {selectedTask.description}
                  </p>
                </div>
              )}
            </div>

            {/* Actions footer */}
            <div className="pt-4 border-t border-ink-300/20 flex items-center justify-between gap-2">
              <button
                onClick={() => handleDelete(selectedTask.id)}
                className="btn-danger py-2.5 px-3 text-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" /> Delete Task
              </button>
              {selectedTask.status !== 'done' ? (
                <button
                  onClick={() => complete(selectedTask.id)}
                  className="btn-primary py-2.5 px-4 text-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark Complete
                </button>
              ) : (
                <button
                  onClick={() => updateTask(selectedTask.id, { status: 'todo' })}
                  className="btn-ghost py-2.5 px-4 text-xs border border-ink-300/40"
                >
                  Reopen Task
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 animate-fade-in">
          <div className="absolute inset-0 bg-ink-900/30 backdrop-blur-sm" onClick={() => setCreateModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-white shadow-clay-lg rounded-2xl p-6 space-y-5 animate-scale-up">
            <div className="flex items-center justify-between border-b border-ink-300/20 pb-3">
              <h3 className="text-lg font-bold text-ink-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-royal-600" /> Create New Task
              </h3>
              <button onClick={() => setCreateModalOpen(false)} className="p-1 rounded-lg text-ink-400 hover:bg-canvas">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="label mb-1">Task Title *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Review Course Enrollment Applications"
                  className="input"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label mb-1">Task Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as Task['type'])}
                    className="input"
                  >
                    <option value="review">Review Submission</option>
                    <option value="approval">Approval Request</option>
                    <option value="action">Action Required</option>
                  </select>
                </div>
                <div>
                  <label className="label mb-1">Priority</label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value as Task['priority'])}
                    className="input"
                  >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label mb-1">Associated Form</label>
                <select
                  value={newFormId}
                  onChange={(e) => setNewFormId(e.target.value)}
                  className="input"
                >
                  <option value="">Select a Form (Optional)</option>
                  {forms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.emoji} {f.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label mb-1">Assignee</label>
                  <input
                    type="text"
                    value={newAssignee}
                    onChange={(e) => setNewAssignee(e.target.value)}
                    placeholder="Assignee Name"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label mb-1">Due Date</label>
                  <input
                    type="text"
                    value={newDue}
                    onChange={(e) => setNewDue(e.target.value)}
                    placeholder="e.g. Today or 2026-08-15"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label mb-1">Description / Instructions</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Add details, evaluation criteria, or instructions for this task…"
                  className="input min-h-[80px]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="btn-ghost px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary px-5 py-2 text-sm flex items-center gap-1.5">
                  <Plus className="w-4 h-4" /> Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
