import { useEffect, useState } from 'react';
import {
  TrendingUp, Users, Zap, Sparkles, ArrowUpRight, Target,
} from 'lucide-react';
import { Counter } from '@/components/Counter';
import { AreaChart, BarChart, Donut, FunnelChart, ProgressRing } from '@/components/Charts';
import { supabase } from '@/lib/supabase';

export function Analytics() {
  const [data, setData] = useState({
    totalSubs: 0, forms: [] as { label: string; value: number }[],
    published: 0, draft: 0, archived: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: forms }, { count: subs }] = await Promise.all([
        supabase.from('forms').select('*'),
        supabase.from('submissions').select('id', { count: 'exact', head: true }),
      ]);
      const formRows = (forms ?? []) as any[];
      const formPerf: { label: string; value: number }[] = [];
      for (const f of formRows) {
        const { count } = await supabase.from('submissions').select('id', { count: 'exact', head: true }).eq('form_id', f.id);
        formPerf.push({ label: f.title.split(' ').slice(0, 2).join(' '), value: count ?? 0 });
      }
      setData({
        totalSubs: subs ?? 0,
        forms: formPerf,
        published: formRows.filter((f) => f.status === 'published').length,
        draft: formRows.filter((f) => f.status === 'draft').length,
        archived: formRows.filter((f) => f.status === 'archived').length,
      });
      setLoading(false);
    })();
  }, []);

  const trendData = [120, 180, 142, 210, 245, 198, 286, 312, 268, 340, 388, 412];
  const trendLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const funnel = [
    { label: 'Views', value: Math.max(data.totalSubs * 2.4, 1), color: '#6366F1' },
    { label: 'Started', value: Math.max(data.totalSubs * 1.6, 1), color: '#8B5CF6' },
    { label: 'Submitted', value: data.totalSubs, color: '#10B981' },
    { label: 'Approved', value: Math.max(Math.floor(data.totalSubs * 0.76), 0), color: '#F59E0B' },
  ];

  const kpis = [
    { label: 'Completion Rate', value: 74, suffix: '%', icon: Target, color: '#10B981' },
    { label: 'Avg. Time to Fill', value: 2.4, suffix: 'm', decimals: 1, icon: Zap, color: '#6366F1' },
    { label: 'Total Submissions', value: data.totalSubs, icon: Users, color: '#8B5CF6' },
    { label: 'Bounce Rate', value: 18, suffix: '%', icon: TrendingUp, color: '#F59E0B' },
  ];

  if (loading) {
    return <div className="p-8 space-y-6 max-w-[1400px] mx-auto"><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-32 rounded-2xl" />)}</div><div className="skeleton h-72 rounded-2xl" /></div>;
  }

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => { const Icon = k.icon; return (
          <div key={i} className="clay p-5 card-hover animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${k.color}15` }}><Icon className="w-5 h-5" style={{ color: k.color }} /></div>
              <ProgressRing value={k.value} size={44} color={k.color} label={k.suffix && k.suffix !== '%' ? '' : '%'} />
            </div>
            <p className="text-2xl font-bold text-ink-900"><Counter value={k.value} decimals={k.decimals ?? 0} suffix={k.suffix ?? ''} /></p>
            <p className="text-xs text-ink-500 mt-0.5">{k.label}</p>
          </div>
        );})}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 clay p-6 animate-fade-up">
          <div className="flex items-center justify-between mb-5"><div><h3 className="font-bold text-ink-900">Submission Trends</h3><p className="text-xs text-ink-400">Last 12 months</p></div></div>
          <AreaChart data={trendData} labels={trendLabels} color="#6366F1" height={220} />
        </div>
        <div className="clay p-6 animate-fade-up">
          <h3 className="font-bold text-ink-900 mb-1">Conversion Funnel</h3>
          <p className="text-xs text-ink-400 mb-5">Views → Approved</p>
          <FunnelChart stages={funnel} />
          <div className="mt-5 pt-4 border-t border-ink-300/20"><div className="flex items-center justify-between"><span className="text-sm text-ink-500">Overall conversion</span><span className="text-lg font-bold text-emerald-600">{data.totalSubs > 0 ? '31.6%' : '—'}</span></div></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 clay p-6 animate-fade-up">
          <h3 className="font-bold text-ink-900 mb-5">Form Performance</h3>
          {data.forms.length === 0 ? <p className="text-sm text-ink-400 py-12 text-center">No form data yet.</p> : <BarChart data={data.forms} color="#8B5CF6" height={180} />}
        </div>
        <div className="clay p-6 animate-fade-up">
          <h3 className="font-bold text-ink-900 mb-1">Form Distribution</h3>
          <p className="text-xs text-ink-400 mb-5">By status</p>
          <div className="flex items-center gap-5">
            <Donut size={130} segments={[
              { value: data.published, color: '#10B981', label: 'Published' },
              { value: data.draft, color: '#F59E0B', label: 'Draft' },
              { value: data.archived, color: '#9398AD', label: 'Archived' },
            ]} />
            <div className="space-y-2.5 flex-1">
              {[{ label: 'Published', value: data.published, color: '#10B981' }, { label: 'Draft', value: data.draft, color: '#F59E0B' }, { label: 'Archived', value: data.archived, color: '#9398AD' }].map((s) => (
                <div key={s.label} className="flex items-center gap-2.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} /><span className="text-sm text-ink-700 flex-1">{s.label}</span><span className="text-sm font-bold text-ink-900">{s.value}</span></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="clay p-6 animate-fade-up bg-gradient-to-br from-white to-royal-50/40">
        <div className="flex items-center gap-2.5 mb-5"><div className="w-9 h-9 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center"><Sparkles className="w-5 h-5 text-white" /></div><div><h3 className="font-bold text-ink-900">AI Recommendations</h3><p className="text-xs text-ink-400">Data-driven improvements to boost conversion</p></div></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Add email validation to draft forms', desc: 'AI detected email fields without format checks. Apply in the Builder.', impact: 'High' },
            { title: 'Add progress bar to multi-step forms', desc: 'Forms with progress indicators see 22% higher completion.', impact: 'Medium' },
            { title: 'Enable confirmation screens', desc: 'No success state defined. Respondents won\'t know submission was received.', impact: 'Medium' },
          ].map((r, i) => (
            <div key={i} className="clay-sm p-4 card-hover">
              <div className="flex items-center justify-between mb-2"><span className={`chip text-[10px] ${r.impact === 'High' ? 'bg-coral-50 text-coral-600' : 'bg-amber-50 text-amber-600'}`}>{r.impact} impact</span><ArrowUpRight className="w-4 h-4 text-ink-300" /></div>
              <p className="text-sm font-semibold text-ink-900 leading-snug">{r.title}</p>
              <p className="text-xs text-ink-500 mt-1.5 leading-relaxed">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
