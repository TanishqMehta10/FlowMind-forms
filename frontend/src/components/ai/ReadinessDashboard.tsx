import React from 'react';
import type { AIScorecard } from '../../services/flowmind.service';
import { ShieldCheck, Sparkles, AlertTriangle, Accessibility, MessageSquareText, Landmark } from 'lucide-react';

interface ReadinessDashboardProps {
  scores: AIScorecard;
}

export const ReadinessDashboard: React.FC<ReadinessDashboardProps> = ({ scores }) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (scores.overall / 100) * circumference;

  const categories = [
    { label: 'Security & Integrity', val: scores.security, icon: ShieldCheck, color: 'text-rose-500', bar: 'bg-rose-500' },
    { label: 'Business Process', val: scores.business_completeness, icon: Landmark, color: 'text-emerald-500', bar: 'bg-emerald-500' },
    { label: 'Workflow Approvals', val: scores.workflow_quality, icon: Sparkles, color: 'text-indigo-500', bar: 'bg-indigo-500' },
    { label: 'Compliance Policies', val: scores.compliance, icon: AlertTriangle, color: 'text-amber-500', bar: 'bg-amber-500' },
    { label: 'UX Quality', val: scores.ux_quality || scores.ux, icon: MessageSquareText, color: 'text-sky-500', bar: 'bg-sky-500' },
    { label: 'Accessibility Seq', val: scores.accessibility, icon: Accessibility, color: 'text-purple-500', bar: 'bg-purple-500' }
  ];

  return (
    <div className="space-y-4">
      {/* Circle Gauge Header */}
      <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-lg flex items-center justify-between">
        <div className="text-left space-y-1">
          <h3 className="text-xs font-black tracking-wider uppercase text-indigo-400">
            Form Readiness Score
          </h3>
          <p className="text-[10px] text-slate-300 leading-relaxed font-medium">
            AI compliance audit: checks for accessibility routing paths, GDPR requirements, and data validations.
          </p>
        </div>
        <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
          <svg className="absolute transform -rotate-90 h-20 w-20">
            <circle cx="40" cy="40" r={radius} stroke="#1e293b" strokeWidth="6" fill="transparent" />
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke="#818cf8"
              strokeWidth="6"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <span className="text-base font-extrabold tracking-tight">{scores.overall}%</span>
        </div>
      </div>

      {/* Progress metrics list */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3 text-left">
          Readiness Metrics
        </h4>
        <div className="grid grid-cols-2 gap-4">
          {categories.map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.label} className="space-y-1.5 text-left">
                <div className="flex justify-between items-center text-[9px] font-black text-slate-600">
                  <span className="flex items-center space-x-1">
                    <Icon className={`h-3 w-3 ${c.color}`} />
                    <span>{c.label}</span>
                  </span>
                  <span>{c.val}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${c.bar}`}
                    style={{ width: `${c.val}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default ReadinessDashboard;
