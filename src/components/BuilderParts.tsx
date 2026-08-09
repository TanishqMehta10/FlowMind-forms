import { useState } from 'react';
import type { FormField } from '@/types';
import { fieldMetaMap } from '@/lib/fields';
import { CheckCircle2, Info, Shield, Sparkles, Wand2, Zap, Eye } from 'lucide-react';
import type { CopilotSuggestion } from '@/types';

const catMeta: Record<string, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  validation: { icon: Shield, color: 'text-coral-600', bg: 'bg-coral-50' },
  ux: { icon: Eye, color: 'text-royal-600', bg: 'bg-royal-50' },
  accessibility: { icon: Info, color: 'text-accent-600', bg: 'bg-accent-50' },
  security: { icon: Shield, color: 'text-coral-600', bg: 'bg-coral-50' },
  workflow: { icon: Zap, color: 'text-amber-600', bg: 'bg-amber-50' },
  'best-practice': { icon: Sparkles, color: 'text-emerald-600', bg: 'bg-emerald-50' },
};

const sevMeta: Record<string, string> = {
  high: 'bg-coral-100 text-coral-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-royal-100 text-royal-700',
};

export function computeCopilotSuggestions(title: string, fields: FormField[]): CopilotSuggestion[] {
  if (!fields || fields.length === 0) {
    return []; // Empty form -> 0 false warnings!
  }

  const suggestions: CopilotSuggestion[] = [];

  const hasEmail = fields.some((f) => f.type === 'email');

  // 1. Missing Email check
  if (!hasEmail) {
    suggestions.push({
      id: 'cp_add_email',
      category: 'validation',
      severity: 'high',
      title: 'Missing Email Contact Field',
      description: 'Form currently collects no respondent email address. Adding an email field ensures you can contact respondents.',
      fix: 'Add a required Email field.',
    });
  }

  // 2. Inspect active fields in current form
  fields.forEach((f) => {
    // Unrequired contact fields
    if ((f.type === 'email' || f.type === 'phone') && !f.required) {
      suggestions.push({
        id: `cp_req_${f.id}`,
        category: 'validation',
        severity: 'high',
        title: `Make '${f.label}' required`,
        description: `Marking ${f.label.toLowerCase()} as required prevents incomplete or anonymous submissions.`,
        fix: `Set ${f.label} required = true`,
        fieldId: f.id,
      });
    }

    // Missing file guidance
    if (f.type === 'file' && !f.description) {
      suggestions.push({
        id: `cp_file_${f.id}`,
        category: 'accessibility',
        severity: 'medium',
        title: `Add file format guidance to '${f.label}'`,
        description: 'Providing accepted file formats subtext prevents invalid file uploads.',
        fix: 'Add help text: Accepted formats .pdf, .docx (Max 10MB)',
        fieldId: f.id,
      });
    }

    // Missing placeholder for long text
    if (f.type === 'long-text' && !f.placeholder) {
      suggestions.push({
        id: `cp_ph_${f.id}`,
        category: 'ux',
        severity: 'medium',
        title: `Add placeholder to '${f.label}'`,
        description: 'Placeholders provide helpful guidance on expected answer depth.',
        fix: 'Add sample placeholder text.',
        fieldId: f.id,
      });
    }

    // Dropdown / Radio / Multi-select with fewer than 2 options
    if ((f.type === 'dropdown' || f.type === 'radio' || f.type === 'multi-select') && (!f.options || f.options.length < 2)) {
      suggestions.push({
        id: `cp_opt_${f.id}`,
        category: 'ux',
        severity: 'high',
        title: `Add options to '${f.label}'`,
        description: 'Choice fields require at least 2 selectable options.',
        fix: 'Add default options list.',
        fieldId: f.id,
      });
    }

    // HTTPS subtext for website fields
    if (f.type === 'website' && !f.placeholder) {
      suggestions.push({
        id: `cp_sec_${f.id}`,
        category: 'security',
        severity: 'low',
        title: `Require HTTPS for '${f.label}'`,
        description: 'Set placeholder to https:// to encourage secure link submission.',
        fix: 'Set placeholder to https://',
        fieldId: f.id,
      });
    }
  });

  return suggestions;
}

export function CopilotPanel({
  suggestions,
  onApply,
  appliedIds,
}: {
  suggestions: CopilotSuggestion[];
  onApply: (s: CopilotSuggestion) => void;
  appliedIds: Set<string>;
}) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-ink-300/20">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center shrink-0">
          <Wand2 className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-ink-900">AI Copilot</p>
          <p className="text-[11px] text-ink-400">{suggestions.length} recommendations</p>
        </div>
        <span className="chip bg-emerald-50 text-emerald-600 text-[10px]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-soft" /> Live
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {suggestions.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-400 my-auto py-12">
            <div className="w-12 h-12 rounded-2xl bg-royal-50 flex items-center justify-center mx-auto mb-3 shadow-clay-sm">
              <Wand2 className="w-6 h-6 text-royal-500" />
            </div>
            <p className="font-semibold text-ink-700">Form is clean</p>
            <p className="text-xs text-ink-400 mt-1">No AI recommendations needed for the current form schema.</p>
          </div>
        ) : (
          suggestions.map((s, i) => {
            const meta = catMeta[s.category] || catMeta['validation'];
            const Icon = meta.icon;
            const applied = appliedIds.has(s.id);
            return (
              <div
                key={s.id}
                className={`clay-sm p-3.5 animate-slide-in-right transition-all ${applied ? 'opacity-60' : ''}`}
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <div className="flex items-start gap-2.5 mb-2">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.bg}`}>
                    <Icon className={`w-4 h-4 ${meta.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`chip text-[9px] uppercase tracking-wide ${sevMeta[s.severity] || sevMeta['low']}`}>
                        {s.severity}
                      </span>
                      <span className="text-[10px] text-ink-400 capitalize">{s.category.replace('-', ' ')}</span>
                    </div>
                    <p className="text-sm font-semibold text-ink-900 leading-snug">{s.title}</p>
                  </div>
                </div>
                <p className="text-xs text-ink-500 leading-relaxed mb-2">{s.description}</p>
                <div className="clay-inset p-2.5 mb-2.5 text-xs text-ink-700 leading-relaxed">
                  <span className="font-semibold text-ink-900">Fix: </span>{s.fix}
                </div>
                {applied ? (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" /> Applied
                  </div>
                ) : (
                  <button
                    onClick={() => onApply(s)}
                    className="btn-primary w-full py-2 text-xs"
                  >
                    <Zap className="w-3.5 h-3.5" /> Apply Fix
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function FieldPreview({ field }: { field: FormField }) {
  const meta = fieldMetaMap[field.type];
  const Icon = meta?.icon || Wand2;
  const baseInput = "w-full bg-white rounded-lg border border-ink-300/40 px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400";

  return (
    <div className={field.width === 'half' ? 'sm:col-span-1' : 'sm:col-span-2'}>
      <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-700 mb-1.5">
        {field.label}
        {field.required && <span className="text-coral-500">*</span>}
      </label>
      {field.type === 'long-text' ? (
        <textarea placeholder={field.placeholder} rows={3} className={`${baseInput} resize-none`} />
      ) : field.type === 'dropdown' ? (
        <select className={baseInput}>
          <option>Select…</option>
          {field.options?.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : field.type === 'radio' ? (
        <div className="flex flex-wrap gap-3">
          {field.options?.map((o) => (
            <label key={o} className="flex items-center gap-1.5 text-sm text-ink-700">
              <span className="w-4 h-4 rounded-full border-2 border-ink-300/50" /> {o}
            </label>
          ))}
        </div>
      ) : field.type === 'checkbox' ? (
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <span className="w-4 h-4 rounded border-2 border-ink-300/50" /> {field.label}
        </label>
      ) : field.type === 'rating' ? (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className="text-amber-400 text-lg">★</span>
          ))}
        </div>
      ) : field.type === 'file' ? (
        <div className="border-2 border-dashed border-ink-300/40 rounded-lg p-4 text-center text-xs text-ink-400">
          Click to upload or drag a file
        </div>
      ) : field.type === 'signature' ? (
        <div className="border-2 border-dashed border-ink-300/40 rounded-lg h-16 flex items-center justify-center text-xs text-ink-400">
          Sign here
        </div>
      ) : field.type === 'section' ? (
        <div className="text-sm font-bold text-ink-900 border-b border-ink-300/30 pb-1">{field.label}</div>
      ) : field.type === 'divider' ? (
        <hr className="border-ink-300/30" />
      ) : field.type === 'heading' ? (
        <h3 className="text-lg font-bold text-ink-900">{field.label}</h3>
      ) : (
        <div className="relative">
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input placeholder={field.placeholder} className={`${baseInput} pl-9`} />
        </div>
      )}
      {field.description && <p className="text-[11px] text-ink-400 mt-1">{field.description}</p>}
    </div>
  );
}
