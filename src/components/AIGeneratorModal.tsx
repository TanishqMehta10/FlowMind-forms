import { useEffect, useState } from 'react';
import { Sparkles, X, Send, Wand2, CheckCircle2 } from 'lucide-react';
import { promptTemplates, aiGenerateSteps } from '@/lib/data';
import { generateFormWithAI } from '@/lib/api';
import type { FormField } from '@/types';
import { useToast } from '@/components/Toast';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';

export function AIGeneratorModal({
  open,
  onClose,
  onGenerated,
}: {
  open: boolean;
  onClose: () => void;
  onGenerated: (title: string, description: string, fields: FormField[]) => void;
}) {
  const { i18n } = useTranslation();
  const { toast } = useToast();
  const [prompt, setPrompt] = useState('');
  const [phase, setPhase] = useState<'input' | 'generating' | 'done'>('input');
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) { setPhase('input'); setPrompt(''); setStep(0); }
  }, [open]);

  const run = async () => {
    if (!prompt.trim()) return;
    setPhase('generating');
    setStep(0);
    let i = 0;
    const interval = setInterval(() => {
      i++;
      if (i < aiGenerateSteps.length) setStep(i);
    }, 650);

    const activeLangObj = SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language);
    const targetLanguageCode = activeLangObj?.indicTransCode;

    const result = await generateFormWithAI(prompt, targetLanguageCode);

    clearInterval(interval);
    setStep(aiGenerateSteps.length - 1);
    setTimeout(() => {
      onGenerated(result.title, result.description, result.fields);
      setPhase('done');
      setTimeout(() => {
        onClose();
        toast({ kind: 'success', title: 'Form generated', desc: result.title });
      }, 700);
    }, 400);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink-900/30 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-2xl clay-lg overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="relative p-6 bg-gradient-to-br from-royal-50 via-white to-accent-50 border-b border-ink-300/20 overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-royal-200/30 blur-2xl" />
          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center shadow-clay">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-ink-900">AI Form Generator</h2>
                <p className="text-xs text-ink-500">Describe a form and AI will build it instantly</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg text-ink-400 hover:bg-white hover:text-ink-700 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {phase === 'input' && (
          <div className="p-6 animate-fade-in">
            <div className="relative">
              <textarea
                autoFocus
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Create a Student Project Submission Form for a university capstone fair…"
                rows={4}
                className="input resize-none text-base pr-12"
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run(); }}
              />
              <button
                onClick={run}
                disabled={!prompt.trim()}
                className="absolute bottom-3 right-3 btn-primary p-2.5"
                aria-label="Generate"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-ink-400 mt-2">Press ⌘+Enter to generate</p>

            <p className="label mt-5">Prompt Templates</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {promptTemplates.map((t) => (
                <button
                  key={t.label}
                  onClick={() => setPrompt(t.prompt)}
                  className="clay-sm p-3 text-left hover:border-royal-300 hover:bg-royal-50/30 transition-all group"
                >
                  <span className="text-lg block mb-1">{t.icon}</span>
                  <span className="text-xs font-semibold text-ink-700 leading-tight block">{t.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'generating' && (
          <div className="p-8 animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center">
                  <Wand2 className="w-6 h-6 text-white animate-pulse-soft" />
                </div>
                <div className="absolute inset-0 rounded-2xl border-2 border-royal-400 animate-ping opacity-40" />
              </div>
              <div>
                <p className="font-bold text-ink-900">Generating your form…</p>
                <p className="text-xs text-ink-400">AI is analyzing your request</p>
              </div>
            </div>
            <div className="space-y-3">
              {aiGenerateSteps.map((s, i) => (
                <div
                  key={s}
                  className={`flex items-center gap-3 transition-all duration-300 ${i <= step ? 'opacity-100' : 'opacity-30'}`}
                >
                  {i < step ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  ) : i === step ? (
                    <div className="w-5 h-5 rounded-full border-2 border-royal-400 border-t-transparent animate-spin shrink-0" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-ink-300/40 shrink-0" />
                  )}
                  <span className={`text-sm ${i <= step ? 'text-ink-900 font-medium' : 'text-ink-400'}`}>{s}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 h-1.5 bg-canvas rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-royal-500 to-accent-500 rounded-full transition-all duration-500 ease-spring"
                style={{ width: `${((step + 1) / aiGenerateSteps.length) * 100}%` }}
              />
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="p-10 text-center animate-scale-in">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>
            <p className="text-lg font-bold text-ink-900">Form ready!</p>
            <p className="text-sm text-ink-500 mt-1">Populating the builder now…</p>
          </div>
        )}
      </div>
    </div>
  );
}
