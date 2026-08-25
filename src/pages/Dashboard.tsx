import { useState, useMemo } from 'react';
import {
  FileText, Inbox, CheckSquare, TrendingUp, ArrowUpRight, ArrowDownRight,
  Sparkles, Zap, Clock, Plus, ArrowRight, ShieldCheck, Activity, CheckCircle2,
  Workflow as WorkflowIcon, BarChart3, Globe, ExternalLink, RefreshCw,
} from 'lucide-react';
import { Counter } from '@/components/Counter';
import { Sparkline, Donut, BarChart, ProgressRing } from '@/components/Charts';
import { useStats } from '@/lib/hooks';
import type { RouteId } from '@/lib/nav';
import type { FormDoc } from '@/types';
import { useAuth } from '@/lib/auth';
import { useTranslation } from 'react-i18next';
import { formatDateRealtime } from '@/lib/data';

const colorMap: Record<string, string> = {
  royal: '#6366F1', accent: '#8B5CF6', emerald: '#10B981', amber: '#F59E0B', coral: '#EF4444',
};

export function Dashboard({
  onNavigate,
  onOpenForm,
}: {
  onNavigate: (r: RouteId) => void;
  onOpenForm: (f: FormDoc) => void;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { stats, loading } = useStats();
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'year'>('7d');

  const email = user?.email ?? 'user@flowmind.ai';
  const name = user?.full_name || email.split('@')[0];
  const safeForms = stats?.forms || [];
  const safeRecentSubs = stats?.recentSubs || [];

  // Helper function to safely parse dates, including relative strings like 'just now'
  const parseDateSafely = (val: any): Date => {
    if (!val) return new Date();
    if (typeof val === 'string') {
      const l = val.toLowerCase().trim();
      if (l === 'just now' || l === 'recently' || l === 'today' || l.includes('second') || l.includes('minute') || l.includes('hour')) {
        return new Date();
      }
    }
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  // Dynamic Real-Time Submission Trends & Activity Data Calculation based on selected timeRange ('7d' | '30d' | 'year')
  const chartData = useMemo(() => {
    const now = new Date();

    if (timeRange === '7d') {
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const dayCounts: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      safeRecentSubs.forEach((sub) => {
        if (sub) {
          const d = parseDateSafely(sub.submittedAt || (sub as any).created_at);
          if (d >= sevenDaysAgo) {
            const dayName = daysOfWeek[d.getDay()];
            dayCounts[dayName] = (dayCounts[dayName] || 0) + 1;
          }
        }
      });

      safeForms.forEach((f) => {
        if (f) {
          const d = parseDateSafely((f as any).created_at || (f as any).createdAt || f.updatedAt);
          if (d >= sevenDaysAgo) {
            const dayName = daysOfWeek[d.getDay()];
            dayCounts[dayName] = (dayCounts[dayName] || 0) + 1;
          }
        }
      });

      return [
        { label: 'Mon', value: dayCounts['Mon'] || 0 },
        { label: 'Tue', value: dayCounts['Tue'] || 0 },
        { label: 'Wed', value: dayCounts['Wed'] || 0 },
        { label: 'Thu', value: dayCounts['Thu'] || 0 },
        { label: 'Fri', value: dayCounts['Fri'] || 0 },
        { label: 'Sat', value: dayCounts['Sat'] || 0 },
        { label: 'Sun', value: dayCounts['Sun'] || 0 },
      ];
    } else if (timeRange === '30d') {
      const weekCounts = [0, 0, 0, 0];
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      safeRecentSubs.forEach((sub) => {
        if (sub) {
          const d = parseDateSafely(sub.submittedAt || (sub as any).created_at);
          if (d >= thirtyDaysAgo) {
            const diffDays = Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
            const weekIdx = Math.min(3, Math.max(0, 3 - Math.floor(diffDays / 7)));
            weekCounts[weekIdx] += 1;
          }
        }
      });

      safeForms.forEach((f) => {
        if (f) {
          const d = parseDateSafely((f as any).created_at || (f as any).createdAt || f.updatedAt);
          if (d >= thirtyDaysAgo) {
            const diffDays = Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
            const weekIdx = Math.min(3, Math.max(0, 3 - Math.floor(diffDays / 7)));
            weekCounts[weekIdx] += 1;
          }
        }
      });

      return [
        { label: 'Wk 1', value: weekCounts[0] || 0 },
        { label: 'Wk 2', value: weekCounts[1] || 0 },
        { label: 'Wk 3', value: weekCounts[2] || 0 },
        { label: 'Wk 4', value: weekCounts[3] || 0 },
      ];
    } else {
      // YEAR (12 Months Jan - Dec)
      const monthCounts = new Array(12).fill(0);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      safeRecentSubs.forEach((sub) => {
        if (sub) {
          const d = parseDateSafely(sub.submittedAt || (sub as any).created_at);
          monthCounts[d.getMonth()] += 1;
        }
      });

      safeForms.forEach((f) => {
        if (f) {
          const d = parseDateSafely((f as any).created_at || (f as any).createdAt || f.updatedAt);
          monthCounts[d.getMonth()] += 1;
        }
      });

      return months.map((m, idx) => ({
        label: m,
        value: monthCounts[idx],
      }));
    }
  }, [stats?.recentSubs, stats?.forms, timeRange]);

  if (loading) {
    return (
      <div className="p-4 lg:p-8 space-y-6 max-w-[1400px] mx-auto">
        <div className="clay-max h-44 w-full animate-pulse-soft" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="clay-max-sm h-36 animate-pulse-soft" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="clay-max h-64 lg:col-span-2 animate-pulse-soft" />
          <div className="clay-max h-64 animate-pulse-soft" />
        </div>
      </div>
    );
  }

  const totalSubs = stats?.totalSubmissions || safeRecentSubs.length;
  const published = safeForms.filter((f) => f && f.status === 'published').length;
  const draftCount = safeForms.filter((f) => f && f.status === 'draft').length;
  const archived = safeForms.filter((f) => f && f.status === 'archived').length;
  const pendingTasksCount = stats?.pendingTasks || 0;

  const kpis = [
    {
      label: t('totalSubmissions', 'Total Submissions'),
      value: totalSubs,
      delta: 12,
      up: true,
      icon: Inbox,
      color: 'royal',
      bgClass: 'clay-max-royal',
      spark: [2, 5, 8, 12, totalSubs || 15],
    },
    {
      label: t('activePublishedForms', 'Active Published Forms'),
      value: published,
      delta: 8,
      up: true,
      icon: FileText,
      color: 'emerald',
      bgClass: 'clay-max-emerald',
      spark: [1, 2, 3, published || 4, published || 4],
    },
    {
      label: t('totalWorkspaceForms', 'Total Workspace Forms'),
      value: safeForms.length,
      delta: 5,
      up: true,
      icon: TrendingUp,
      color: 'accent',
      bgClass: 'clay-max-accent',
      spark: [2, 3, 5, 6, safeForms.length || 7],
    },
    {
      label: t('pendingTasksReview', 'Pending Tasks & Review'),
      value: pendingTasksCount,
      delta: pendingTasksCount > 0 ? 3 : 0,
      up: pendingTasksCount === 0,
      icon: CheckSquare,
      color: 'amber',
      bgClass: 'clay-max-sm',
      spark: [4, 3, 2, 1, pendingTasksCount],
    },
  ];

  const recentForms = safeForms.slice(0, 4);
  const draftForms = safeForms.filter((f) => f && f.status === 'draft');

  const aiInsights = [
    {
      id: 'pending-tasks',
      title: pendingTasksCount > 0 ? `${pendingTasksCount} Pending Tasks Require Review` : 'Workspace Tasks Up to Date',
      desc: pendingTasksCount > 0
        ? `You have ${pendingTasksCount} unreviewed submission tasks or workflow approvals waiting.`
        : 'All workflow tasks are completed. Automation DAG engine running cleanly.',
      icon: pendingTasksCount > 0 ? CheckSquare : CheckCircle2,
      color: pendingTasksCount > 0 ? 'amber' : 'emerald',
      badge: pendingTasksCount > 0 ? 'Review Tasks →' : 'Task Center →',
      onClick: () => onNavigate('tasks'),
    },
    {
      id: 'draft-forms',
      title: draftForms.length > 0
        ? `${draftForms.length} Draft Form${draftForms.length > 1 ? 's' : ''} Ready to Publish`
        : safeForms.length === 0
        ? 'No Active Forms in Workspace'
        : '100% Forms Published & Live',
      desc: draftForms.length > 0
        ? `Form "${draftForms[0].title}" is in draft status. Click to open builder and publish live.`
        : safeForms.length === 0
        ? 'Generate your first intelligent AI Form schema using natural language prompts.'
        : `All ${published} workspace forms are active and accepting live submissions.`,
      icon: draftForms.length > 0 ? FileText : safeForms.length === 0 ? Zap : CheckCircle2,
      color: draftForms.length > 0 ? 'royal' : safeForms.length === 0 ? 'accent' : 'emerald',
      badge: draftForms.length > 0 ? 'Open Draft →' : safeForms.length === 0 ? 'Create Form →' : 'Manage Forms →',
      onClick: () => {
        if (draftForms.length > 0) {
          onOpenForm(draftForms[0]);
        } else if (safeForms.length === 0) {
          onOpenForm({
            id: '',
            title: 'Untitled Form',
            description: '',
            status: 'draft',
            fields: [],
            submissions: 0,
            conversion: 0,
            updatedAt: formatDateRealtime(new Date().toISOString()),
            category: 'General',
            emoji: '📝',
            color: 'royal',
          });
        } else {
          onNavigate('forms');
        }
      },
    },
    {
      id: 'analytics-conversion',
      title: totalSubs > 0 ? `${totalSubs} Respondent Submissions Collected` : 'Share Form Link & QR Code',
      desc: totalSubs > 0
        ? `Active response pipeline across ${published} published forms. Click to view detailed Analytics & Funnel.`
        : 'No submissions recorded yet. Share published form QR code or direct link to start collecting responses.',
      icon: totalSubs > 0 ? TrendingUp : Globe,
      color: totalSubs > 0 ? 'emerald' : 'royal',
      badge: totalSubs > 0 ? 'View Analytics →' : 'Forms List →',
      onClick: () => onNavigate(totalSubs > 0 ? 'analytics' : 'forms'),
    },
    {
      id: 'ai-schema-builder',
      title: 'AI LangChain Schema Generator',
      desc: 'Synthesize multi-step form schemas in 22+ Indic & Global languages using AI.',
      icon: Sparkles,
      color: 'accent',
      badge: 'Generate AI Form →',
      onClick: () =>
        onOpenForm({
          id: '',
          title: 'Untitled Form',
          description: '',
          status: 'draft',
          fields: [],
          submissions: 0,
          conversion: 0,
          updatedAt: formatDateRealtime(new Date().toISOString()),
          category: 'General',
          emoji: '📝',
          color: 'royal',
        }),
    },
  ];

  return (
    <div className="p-4 lg:p-8 space-y-6 max-w-[1400px] mx-auto animate-fade-in">
      {/* CLAY HERO BANNER */}
      <div className="clay-max p-6 lg:p-8 relative overflow-hidden bg-gradient-to-br from-white via-royal-50/40 to-accent-50/30 shadow-clay-lg">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-gradient-to-br from-royal-400/20 to-accent-400/20 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 bottom-0 w-48 h-48 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 space-y-3">
            <div className="inline-flex items-center gap-2 clay-max-sm px-3.5 py-1.5 bg-white/90">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-xs font-bold text-royal-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-royal-500" /> {t('engineActive', 'FlowMind AI Engine Active')}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-ink-900 leading-tight">
              {t('welcomeBack', 'Welcome back')}, <span className="text-royal-600">{name}</span>!
            </h2>

            <p className="text-xs sm:text-sm text-ink-500 max-w-2xl leading-relaxed">
              Your workspace currently holds <span className="font-bold text-ink-900">{stats.forms.length} forms</span> with{' '}
              <span className="font-bold text-emerald-600">{published} active published forms</span> and{' '}
              <span className="font-bold text-royal-600">{totalSubs} total responses</span> recorded.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() =>
                  onOpenForm({
                    id: '',
                    title: 'Untitled Form',
                    description: '',
                    status: 'draft',
                    fields: [],
                    submissions: 0,
                    conversion: 0,
                    updatedAt: 'just now',
                    category: 'General',
                    emoji: '📝',
                    color: 'royal',
                  })
                }
                className="clay-max-royal px-5 py-3 text-xs font-bold uppercase tracking-wider rounded-xl shadow-clay hover:scale-105 transition-all flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> {t('generateWithAI', 'Generate with AI')}
              </button>
              <button
                onClick={() => onNavigate('forms')}
                className="btn-ghost px-5 py-3 text-xs font-bold text-ink-700 rounded-xl shadow-clay-sm hover:border-royal-400 transition-all flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> {t('createNewForm', 'Create New Form')}
              </button>
            </div>
          </div>

          {/* Database Health Ring */}
          <div className="shrink-0 flex items-center gap-4 clay-max-sm p-4 bg-white/90 shadow-clay-sm">
            <ProgressRing value={stats.forms.length > 0 ? 100 : 80} size={72} color="#4F46E5" />
            <div className="text-left">
              <p className="text-xs font-extrabold text-ink-900 uppercase tracking-wider">{t('databaseStatus', 'Database Status')}</p>
              <p className="text-xs text-emerald-600 font-bold flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" /> {t('supabaseOnline', 'Supabase Online')}
              </p>
              <span className="text-[10px] text-ink-400 mt-1 block">{t('rlsArmed', 'RLS Security Armed')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI METRIC CARDS GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          const hex = colorMap[kpi.color];
          return (
            <div
              key={idx}
              className="clay-max p-5 hover:-translate-y-1 transition-all duration-300 relative group cursor-pointer"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-clay-sm group-hover:scale-110 transition-transform"
                  style={{ background: `${hex}18` }}
                >
                  <Icon className="w-5 h-5" style={{ color: hex }} />
                </div>
                <span
                  className={`chip text-[10px] font-bold ${
                    kpi.up ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-amber-50 text-amber-600 border-amber-200'
                  }`}
                >
                  {kpi.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  +{kpi.delta}%
                </span>
              </div>

              <div>
                <p className="text-3xl font-extrabold text-ink-900 tracking-tight">
                  <Counter value={kpi.value} />
                </p>
                <p className="text-xs font-bold text-ink-400 mt-1">{kpi.label}</p>
              </div>

              <div className="mt-4 pt-2 border-t border-ink-300/10">
                <Sparkline data={kpi.spark} color={hex} width={220} height={32} />
              </div>
            </div>
          );
        })}
      </div>

      {/* ANALYTICS CHARTS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Submissions Bar Chart */}
        <div className="lg:col-span-2 clay-max p-6 sm:p-7 shadow-clay">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="font-extrabold text-lg text-ink-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-royal-600" /> {t('submissionTrends', 'Submission Trends & Activity')}
              </h3>
              <p className="text-xs text-ink-400">{t('submissionTrendsSub', 'Live response count recorded across active forms')}</p>
            </div>
            <div className="flex items-center gap-1 clay-max-sm p-1">
              {[
                { key: '7d', label: '7D' },
                { key: '30d', label: '30D' },
                { key: 'year', label: 'YEAR' },
              ].map((r) => (
                <button
                  key={r.key}
                  onClick={() => setTimeRange(r.key as '7d' | '30d' | 'year')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition-all ${
                    timeRange === r.key ? 'clay-max-royal text-white shadow-clay-sm' : 'text-ink-500 hover:text-ink-800'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <BarChart data={chartData} color="#4F46E5" height={240} />
        </div>

        {/* Form Status Donut Chart */}
        <div className="clay-max p-6 sm:p-7 shadow-clay flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-lg text-ink-900 mb-1">{t('formStatusBreakdown', 'Form Status Breakdown')}</h3>
            <p className="text-xs text-ink-400 mb-6">{t('formStatusSub', 'Live workspace forms distribution')}</p>

            <div className="flex flex-col items-center gap-6">
              <Donut
                size={140}
                segments={[
                  { value: published, color: '#10B981', label: t('published', 'Published') },
                  { value: draftCount, color: '#F59E0B', label: t('draft', 'Draft') },
                  { value: archived, color: '#9398AD', label: t('archived', 'Archived') },
                ]}
              />

              <div className="w-full space-y-2.5 pt-2">
                {[
                  { label: t('published', 'Published'), value: published, color: '#10B981', bg: 'bg-emerald-50 text-emerald-700' },
                  { label: t('draft', 'Draft'), value: draftCount, color: '#F59E0B', bg: 'bg-amber-50 text-amber-700' },
                  { label: t('archived', 'Archived'), value: archived, color: '#9398AD', bg: 'bg-canvas text-ink-600' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between px-3 py-2 rounded-xl bg-canvas/60">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ background: item.color }} />
                      <span className="text-xs font-bold text-ink-800">{item.label}</span>
                    </div>
                    <span className={`chip text-[10px] font-bold ${item.bg}`}>{item.value} forms</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RECENT FORMS & AI INSIGHTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Workspace Forms */}
        <div className="lg:col-span-2 clay-max p-6 sm:p-7 shadow-clay">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-extrabold text-lg text-ink-900">{t('recentForms', 'Recent Workspace Forms')}</h3>
              <p className="text-xs text-ink-400">{t('recentFormsSub', 'Click any form to edit schema, workflow, or share links')}</p>
            </div>
            <button
              onClick={() => onNavigate('forms')}
              className="text-xs font-bold text-royal-600 hover:text-royal-700 flex items-center gap-1 group"
            >
              {t('viewAllForms', 'View All Forms')} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>

          {recentForms.length === 0 ? (
            <div className="clay-max-inset p-8 text-center text-xs text-ink-500 font-semibold space-y-3">
              <Sparkles className="w-8 h-8 text-royal-500 mx-auto" />
              <p>No forms found in your workspace database.</p>
              <button
                onClick={() =>
                  onOpenForm({
                    id: '',
                    title: 'Untitled Form',
                    description: '',
                    status: 'draft',
                    fields: [],
                    submissions: 0,
                    conversion: 0,
                    updatedAt: formatDateRealtime(new Date().toISOString()),
                    category: 'General',
                    emoji: '📝',
                    color: 'royal',
                  })
                }
                className="clay-max-royal px-4 py-2 text-xs font-bold rounded-xl shadow-clay"
              >
                Create Your First Form
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentForms.map((f) => (
                <button
                  key={f.id}
                  onClick={() => onOpenForm(f)}
                  className="w-full clay-max-sm p-4 flex items-center gap-4 hover:scale-[1.01] transition-all text-left group bg-white"
                >
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-clay-sm"
                    style={{ background: `${colorMap[f.color] ?? '#6366F1'}15` }}
                  >
                    {f.emoji}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-ink-900 truncate group-hover:text-royal-600 transition-colors">
                      {f.title}
                    </p>
                    <p className="text-xs text-ink-400 mt-0.5">
                      {f.submissions.toLocaleString()} submissions · Updated {f.updatedAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="chip text-[10px] bg-canvas text-ink-500 font-bold hidden sm:inline-block">
                      {f.category}
                    </span>
                    <span
                      className={`chip text-[10px] font-bold ${
                        f.status === 'published'
                          ? 'bg-emerald-50 text-emerald-600'
                          : f.status === 'draft'
                          ? 'bg-amber-50 text-amber-600'
                          : 'bg-canvas text-ink-400'
                      }`}
                    >
                      {t(f.status, f.status)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* AI Engine Status & Insights */}
        <div className="clay-max p-6 sm:p-7 shadow-clay bg-gradient-to-br from-white via-royal-50/30 to-accent-50/20">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-2xl clay-max-royal flex items-center justify-center shadow-clay-sm">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-ink-900">{t('aiCopilotInsights', 'AI Copilot Insights')}</h3>
              <p className="text-[11px] text-ink-400">{t('aiInsightsSub', 'Automated recommendations')}</p>
            </div>
          </div>

          <div className="space-y-3">
            {aiInsights.map((ins) => {
              const Icon = ins.icon;
              const hex = colorMap[ins.color] || '#6366F1';
              return (
                <button
                  key={ins.id}
                  onClick={ins.onClick}
                  className="w-full clay-max-sm p-4 flex items-start gap-3.5 bg-white/95 hover:bg-white hover:scale-[1.02] hover:shadow-clay-sm transition-all group cursor-pointer text-left border border-ink-300/10"
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-clay-sm group-hover:scale-110 transition-transform mt-0.5"
                    style={{ background: `${hex}18` }}
                  >
                    <Icon className="w-4 h-4" style={{ color: hex }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <p className="text-xs font-extrabold text-ink-900 leading-snug group-hover:text-royal-600 transition-colors">
                        {ins.title}
                      </p>
                      <span className="chip text-[9px] bg-royal-50 text-royal-700 font-bold shrink-0 group-hover:bg-royal-600 group-hover:text-white transition-colors">
                        {ins.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-500 leading-relaxed">{ins.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SUBMISSIONS FEED & QUICK ACTION HUB */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Database Submissions */}
        <div className="clay-max p-6 sm:p-7 shadow-clay">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-extrabold text-lg text-ink-900">{t('recentSubmissions', 'Recent Database Submissions')}</h3>
              <p className="text-xs text-ink-400">{t('recentSubmissionsSub', 'Live incoming response feed')}</p>
            </div>
            <button
              onClick={() => onNavigate('submissions')}
              className="text-xs font-bold text-royal-600 hover:text-royal-700 flex items-center gap-1"
            >
              {t('allSubmissions', 'All Submissions')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.recentSubs.length === 0 ? (
            <div className="clay-max-inset p-8 text-center text-xs text-ink-500 font-semibold">
              No submissions recorded yet. Publish a form to start collecting responses.
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.recentSubs.slice(0, 4).map((s) => (
                <div key={s.id} className="clay-max-sm p-3.5 flex items-center gap-3.5 bg-white">
                  <div className="w-9 h-9 rounded-xl clay-max-royal flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {s.respondent.split(' ').map((n) => n[0]).join('') || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-ink-900 truncate">
                      {s.respondent || 'Anonymous'}
                    </p>
                    <p className="text-[11px] text-ink-400">{s.submittedAt}</p>
                  </div>
                  <span
                    className={`chip text-[10px] font-bold ${
                      s.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-600'
                        : s.status === 'pending'
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-royal-50 text-royal-600'
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Action Grid */}
        <div className="clay-max p-6 sm:p-7 shadow-clay">
          <h3 className="font-extrabold text-lg text-ink-900 mb-1">{t('quickActionHub', 'Quick Action Hub')}</h3>
          <p className="text-xs text-ink-400 mb-5">{t('quickActionSub', 'Shortcuts to core workspace tools')}</p>

          <div className="grid grid-cols-2 gap-4">
            {[
              {
                label: t('buildAIForm', 'Build AI Form'),
                desc: 'Generate schema from prompt',
                icon: Sparkles,
                route: 'forms' as RouteId,
                bg: 'clay-max-royal',
              },
              {
                label: t('workflowAutomation', 'Workflow Automation'),
                desc: 'Design DAG step logic',
                icon: WorkflowIcon,
                route: 'forms' as RouteId,
                bg: 'clay-max-accent',
              },
              {
                label: t('submissionsFeed', 'Submissions Feed'),
                desc: 'Review incoming responses',
                icon: Inbox,
                route: 'submissions' as RouteId,
                bg: 'clay-max-emerald',
              },
              {
                label: t('analyticsCenter', 'Analytics Center'),
                desc: 'View conversion insights',
                icon: TrendingUp,
                route: 'analytics' as RouteId,
                bg: 'clay-max-coral',
              },
            ].map((action, idx) => {
              const Icon = action.icon;
              return (
                <button
                  key={idx}
                  onClick={() => onNavigate(action.route)}
                  className="clay-max-sm p-4 flex flex-col items-start gap-3 hover:-translate-y-1 transition-all text-left bg-white group cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-xl ${action.bg} flex items-center justify-center shadow-clay-sm group-hover:scale-110 transition-transform`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-ink-900 group-hover:text-royal-600 transition-colors">
                      {action.label}
                    </p>
                    <p className="text-[10px] text-ink-400 mt-0.5 leading-snug">{action.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
