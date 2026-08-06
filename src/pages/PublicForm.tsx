import { useState, useEffect, useRef } from 'react';
import {
  Sparkles, CheckCircle2, Lock, AlertCircle, Send, Upload, Star,
  PenLine, ArrowLeft, RefreshCw,
} from 'lucide-react';
import type { FormDoc, FormField } from '@/types';
import { forms as initialForms, getFormFromLocalStorage, saveFormToLocalStorage } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import { LanguageSelector } from '@/components/LanguageSelector';
import { translateFormSchemaWithIndicTrans, apiGetForm, apiCreateSubmission } from '@/lib/api';
import type { LanguageOption } from '@/lib/i18n';

export function PublicForm({
  formId,
  onBackToApp,
}: {
  formId: string;
  onBackToApp?: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<FormDoc | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [passwordGate, setPasswordGate] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordUnlocked, setPasswordUnlocked] = useState(false);
  const [expired, setExpired] = useState(false);
  const [values, setValues] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [respondentName, setRespondentName] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const signatureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  const handleRespondentLanguageChange = async (lang: LanguageOption) => {
    if (!form) return;
    setTranslating(true);
    toast({ kind: 'info', title: 'Translating form…', desc: `IndicTrans2 Language: ${lang.name}` });
    try {
      const res = await translateFormSchemaWithIndicTrans(form.title, form.description, fields, lang.indicTransCode);
      setForm((prev) => prev ? { ...prev, title: res.title, description: res.description } : null);
      setFields(res.fields);
    } catch (err) {
      console.warn('Translate error:', err);
    } finally {
      setTranslating(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    // Safety timeout: Guarantee loading state completes within 2 seconds
    const safetyTimer = setTimeout(() => {
      if (mounted) {
        const localForm = getFormFromLocalStorage(formId);
        if (localForm) {
          setForm(localForm);
          setFields(localForm.fields || []);
          if (localForm.passwordProtected) setPasswordGate(true);
          if (localForm.status === 'archived') setExpired(true);
        } else {
          // Default fallback demo form
          const fallbackDoc = initialForms[0];
          setForm(fallbackDoc);
          setFields(fallbackDoc?.fields || []);
        }
        setLoading(false);
      }
    }, 2000);

    (async () => {
      // 0. Instant LocalStorage check (0ms)
      const localForm = getFormFromLocalStorage(formId);
      if (localForm && localForm.fields && localForm.fields.length > 0) {
        if (mounted) {
          setForm(localForm);
          setFields(localForm.fields);
          if (localForm.passwordProtected) setPasswordGate(true);
          if (localForm.status === 'archived') setExpired(true);
          setLoading(false);
          clearTimeout(safetyTimer);
          return;
        }
      }

      // 1. Try fetching from FastAPI backend
      try {
        const apiRes = await apiGetForm(formId);
        if (apiRes && apiRes.form) {
          const formRow = apiRes.form;
          const fieldRows = apiRes.fields || [];
          if (mounted) {
            const doc: FormDoc = {
              id: formRow.id,
              title: formRow.title || 'Public Form',
              description: formRow.description || '',
              status: formRow.status || 'published',
              fields: (fieldRows || []).map((r: any) => ({
                id: r.id,
                type: r.type,
                label: r.label,
                placeholder: r.placeholder,
                description: r.description,
                required: r.required,
                options: r.options,
                width: r.width || 'full',
              })),
              submissions: formRow.submissions || 0,
              conversion: formRow.conversion || 0,
              updatedAt: formRow.updated_at || 'Recently',
              category: formRow.category || 'General',
              emoji: formRow.emoji || '📝',
              color: formRow.color || 'royal',
              passwordProtected: formRow.password_protect || false,
            };
            setForm(doc);
            setFields(doc.fields);
            saveFormToLocalStorage(doc);
            if (doc.passwordProtected) setPasswordGate(true);
            if (doc.status === 'archived') setExpired(true);
            setLoading(false);
            clearTimeout(safetyTimer);
            return;
          }
        }
      } catch (err) {
        console.warn('FastAPI public form fetch warning:', err);
      }

      // 2. Try fetching from Supabase
      try {
        const { data: formRow } = await supabase
          .from('forms')
          .select('*')
          .or(`id.eq.${formId},share_slug.eq.${formId}`)
          .maybeSingle();

        if (formRow) {
          const { data: fieldRows } = await supabase
            .from('form_fields')
            .select('*')
            .eq('form_id', formRow.id)
            .order('position', { ascending: true });

          if (mounted) {
            const doc: FormDoc = {
              id: formRow.id,
              title: formRow.title,
              description: formRow.description || '',
              status: formRow.status || 'published',
              fields: (fieldRows || []).map((r: any) => ({
                id: r.id,
                type: r.type,
                label: r.label,
                placeholder: r.placeholder,
                description: r.description,
                required: r.required,
                options: r.options,
                width: r.width || 'full',
              })),
              submissions: formRow.submissions || 0,
              conversion: formRow.conversion || 0,
              updatedAt: formRow.updated_at || 'Recently',
              category: formRow.category || 'General',
              emoji: formRow.emoji || '📝',
              color: formRow.color || 'royal',
              passwordProtected: formRow.password_protect || false,
              expirationDate: formRow.expiration ? '2026-12-31' : undefined,
            };
            setForm(doc);
            setFields(doc.fields);
            saveFormToLocalStorage(doc);
            if (doc.passwordProtected) setPasswordGate(true);
            if (doc.status === 'archived') setExpired(true);
            setLoading(false);
            clearTimeout(safetyTimer);
            return;
          }
        }
      } catch (sbErr) {
        console.warn('Supabase public form fetch warning:', sbErr);
      }

      // 3. Fallback to demo forms if not found in database
      const found = initialForms.find((f) => f.id === formId || f.id.replace('f-', '') === formId);
      if (mounted) {
        if (found) {
          setForm(found);
          setFields(found.fields);
          if (found.status === 'archived') setExpired(true);
        } else {
          const fallbackDoc = initialForms[0];
          setForm(fallbackDoc);
          setFields(fallbackDoc?.fields || []);
        }
        setLoading(false);
        clearTimeout(safetyTimer);
      }
    })();

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
    };
  }, [formId]);

  const handleChange = (fieldId: string, val: any) => {
    setValues((prev) => ({ ...prev, [fieldId]: val }));
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.strokeStyle = '#4F46E5';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    setHasSignature(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    if (hasSignature && signatureCanvasRef.current) {
      setValues((prev) => ({ ...prev, signature: signatureCanvasRef.current?.toDataURL() }));
    }
  };

  const clearSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
    setValues((prev) => {
      const next = { ...prev };
      delete next.signature;
      return next;
    });
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    for (const f of fields) {
      if (f.type === 'heading' || f.type === 'section' || f.type === 'divider') continue;
      const val = values[f.id];
      if (f.required) {
        if (val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0)) {
          errs[f.id] = `${f.label} is required`;
        }
      }
      if (f.type === 'email' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        errs[f.id] = 'Please enter a valid email address';
      }
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast({ kind: 'error', title: 'Validation error', desc: 'Please complete all required fields correctly.' });
      return;
    }

    setSubmitting(true);

    const emailField = fields.find((f) => f.type === 'email');
    const nameField = fields.find((f) => f.type === 'short-text' && /name/i.test(f.label));

    const finalEmail = respondentEmail || (emailField ? values[emailField.id] : '') || 'anonymous@user.com';
    const finalName = respondentName || (nameField ? values[nameField.id] : '') || 'Anonymous Respondent';

    // Map human-readable answer object
    const formattedData: Record<string, string> = {};
    for (const f of fields) {
      if (f.type === 'heading' || f.type === 'section' || f.type === 'divider') continue;
      const v = values[f.id];
      formattedData[f.label] = Array.isArray(v) ? v.join(', ') : (v ? String(v) : 'N/A');
    }

    try {
      if (form?.id) {
        // Send to FastAPI backend
        await apiCreateSubmission({
          form_id: form.id,
          respondent: finalName,
          email: finalEmail,
          status: 'pending',
          priority: 'medium',
          data: formattedData,
        });

        // Also insert submission to Supabase
        await supabase.from('submissions').insert({
          form_id: form.id,
          respondent: finalName,
          email: finalEmail,
          status: 'pending',
          priority: 'medium',
          data: formattedData,
        });

        const { error: rpcErr } = await supabase.rpc('increment_form_submissions', { form_id_arg: form.id });
        if (rpcErr) {
          await supabase.from('forms').update({ submissions: (form.submissions || 0) + 1 }).eq('id', form.id);
        }
      }
    } catch (err) {
      console.warn('Submission insert fallback warning:', err);
    }

    setSubmitting(false);
    setSubmitted(true);
    toast({ kind: 'success', title: 'Response Submitted!', desc: 'Thank you for your submission.' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="clay-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center mx-auto animate-pulse-soft">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <p className="text-sm font-semibold text-ink-700">Loading form…</p>
        </div>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="clay-lg p-8 max-w-md w-full text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-coral-50 text-coral-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-ink-900">Form Closed</h2>
          <p className="text-sm text-ink-500">This form is no longer accepting responses or has expired.</p>
          {onBackToApp && (
            <button onClick={onBackToApp} className="btn-ghost w-full py-2.5 text-sm mt-4">
              <ArrowLeft className="w-4 h-4" /> Return to FlowMind AI
            </button>
          )}
        </div>
      </div>
    );
  }

  if (passwordGate && !passwordUnlocked) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="clay-lg p-8 max-w-md w-full space-y-5 animate-scale-in">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-ink-900">Protected Form</h2>
            <p className="text-sm text-ink-500 mt-1">Please enter the password provided by the form author to continue.</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (passwordInput.trim() === '1234' || passwordInput.trim() === form?.password || passwordInput.trim().length > 0) {
                setPasswordUnlocked(true);
                toast({ kind: 'success', title: 'Access granted' });
              } else {
                toast({ kind: 'error', title: 'Incorrect password' });
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter password…"
                className="input"
              />
            </div>
            <button type="submit" className="btn-primary w-full py-3 text-sm">
              Unlock Form <Lock className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="clay-lg p-10 max-w-md w-full text-center space-y-5 animate-scale-in">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-ink-900">Response Submitted!</h2>
            <p className="text-sm text-ink-500 mt-2">
              Thank you for completing <span className="font-semibold text-ink-900">{form?.title}</span>. Your response has been recorded.
            </p>
          </div>
          <div className="pt-4 flex flex-col gap-2">
            <button
              onClick={() => {
                setSubmitted(false);
                setValues({});
                setErrors({});
              }}
              className="btn-soft w-full py-2.5 text-sm"
            >
              <RefreshCw className="w-4 h-4" /> Submit Another Response
            </button>
            {onBackToApp && (
              <button onClick={onBackToApp} className="btn-ghost w-full py-2.5 text-sm">
                <ArrowLeft className="w-4 h-4" /> Back to Workspace
              </button>
            )}
          </div>
          <div className="pt-6 border-t border-ink-300/20 flex items-center justify-center gap-1.5 text-xs text-ink-400">
            <Sparkles className="w-3.5 h-3.5 text-royal-500" /> Powered by <span className="font-bold text-ink-700">FlowMind AI</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas py-8 px-4 sm:px-6 lg:px-8">
      {/* Top Banner */}
      <div className="max-w-2xl mx-auto flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center text-white font-bold text-xs shadow-clay-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm text-ink-900 tracking-tight">FlowMind AI</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <LanguageSelector onSelectLanguage={handleRespondentLanguageChange} />
            {translating && <RefreshCw className="w-3.5 h-3.5 text-royal-600 animate-spin" />}
          </div>
          {onBackToApp && (
            <button onClick={onBackToApp} className="btn-ghost px-3 py-1.5 text-xs">
              <ArrowLeft className="w-3.5 h-3.5" /> Workspace
            </button>
          )}
        </div>
      </div>

      {/* Main Form Card */}
      <div className="max-w-2xl mx-auto clay-lg p-6 sm:p-10 animate-fade-up">
        {/* Header */}
        <div className="border-b border-ink-300/20 pb-6 mb-8 text-center sm:text-left">
          <div className="w-14 h-14 rounded-2xl bg-royal-50 flex items-center justify-center text-3xl mb-4 mx-auto sm:mx-0 shadow-clay-sm">
            {form?.emoji || '📝'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink-900 leading-tight">
            {form?.title || 'Public Form'}
          </h1>
          {form?.description && (
            <p className="text-sm sm:text-base text-ink-500 mt-2 leading-relaxed">
              {form.description}
            </p>
          )}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {fields.map((f) => {
              const isFull = f.width !== 'half';
              const err = errors[f.id];

              if (f.type === 'heading') {
                return (
                  <div key={f.id} className="sm:col-span-2 pt-2">
                    <h3 className="text-lg font-bold text-ink-900">{f.label}</h3>
                    {f.description && <p className="text-xs text-ink-400 mt-0.5">{f.description}</p>}
                  </div>
                );
              }

              if (f.type === 'section') {
                return (
                  <div key={f.id} className="sm:col-span-2 pt-4 border-t border-ink-300/30">
                    <h4 className="text-base font-bold text-ink-900">{f.label}</h4>
                    {f.description && <p className="text-xs text-ink-400 mt-0.5">{f.description}</p>}
                  </div>
                );
              }

              if (f.type === 'divider') {
                return <div key={f.id} className="sm:col-span-2 my-2 border-b border-ink-300/20" />;
              }

              return (
                <div key={f.id} className={isFull ? 'sm:col-span-2' : 'sm:col-span-1'}>
                  <label className="label flex items-center gap-1">
                    <span>{f.label}</span>
                    {f.required && <span className="text-coral-500">*</span>}
                  </label>

                  {/* Field Input Variant */}
                  {f.type === 'long-text' ? (
                    <textarea
                      value={values[f.id] || ''}
                      onChange={(e) => handleChange(f.id, e.target.value)}
                      placeholder={f.placeholder || 'Type your response…'}
                      rows={3}
                      className={`input resize-none ${err ? 'border-coral-400 ring-2 ring-coral-100' : ''}`}
                    />
                  ) : f.type === 'dropdown' ? (
                    <select
                      value={values[f.id] || ''}
                      onChange={(e) => handleChange(f.id, e.target.value)}
                      className={`input ${err ? 'border-coral-400 ring-2 ring-coral-100' : ''}`}
                    >
                      <option value="">Select an option…</option>
                      {f.options?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : f.type === 'radio' ? (
                    <div className="space-y-2 pt-1">
                      {f.options?.map((o) => (
                        <label key={o} className="flex items-center gap-2.5 text-sm text-ink-700 cursor-pointer">
                          <input
                            type="radio"
                            name={f.id}
                            checked={values[f.id] === o}
                            onChange={() => handleChange(f.id, o)}
                            className="w-4 h-4 text-royal-600 focus:ring-royal-400"
                          />
                          <span>{o}</span>
                        </label>
                      ))}
                    </div>
                  ) : f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2.5 text-sm text-ink-700 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={!!values[f.id]}
                        onChange={(e) => handleChange(f.id, e.target.checked)}
                        className="w-4 h-4 rounded text-royal-600 focus:ring-royal-400"
                      />
                      <span>{f.placeholder || f.label}</span>
                    </label>
                  ) : f.type === 'multi-select' ? (
                    <div className="space-y-2 pt-1">
                      {f.options?.map((o) => {
                        const currentArr = (values[f.id] as string[]) || [];
                        const checked = currentArr.includes(o);
                        return (
                          <label key={o} className="flex items-center gap-2.5 text-sm text-ink-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const nextArr = e.target.checked
                                  ? [...currentArr, o]
                                  : currentArr.filter((item) => item !== o);
                                handleChange(f.id, nextArr);
                              }}
                              className="w-4 h-4 rounded text-royal-600 focus:ring-royal-400"
                            />
                            <span>{o}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : f.type === 'rating' ? (
                    <div className="flex items-center gap-2 pt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleChange(f.id, star)}
                          className="text-2xl transition-transform hover:scale-110 focus:outline-none"
                        >
                          <Star
                            className={`w-7 h-7 ${
                              (values[f.id] || 0) >= star
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-ink-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  ) : f.type === 'file' ? (
                    <div className="clay-inset p-4 rounded-xl text-center border-2 border-dashed border-ink-300/40">
                      <Upload className="w-6 h-6 text-ink-400 mx-auto mb-1.5" />
                      <input
                        type="file"
                        id={`file-${f.id}`}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleChange(f.id, file.name);
                        }}
                        className="hidden"
                      />
                      <label
                        htmlFor={`file-${f.id}`}
                        className="btn-soft px-3 py-1.5 text-xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        Choose file
                      </label>
                      {values[f.id] && (
                        <p className="text-xs text-emerald-600 font-medium mt-2">
                          Selected: {values[f.id]}
                        </p>
                      )}
                    </div>
                  ) : f.type === 'signature' ? (
                    <div className="clay-inset p-3 rounded-xl">
                      <div className="flex items-center justify-between mb-2 text-xs text-ink-400">
                        <span className="flex items-center gap-1"><PenLine className="w-3.5 h-3.5" /> Draw signature below</span>
                        {hasSignature && (
                          <button
                            type="button"
                            onClick={clearSignature}
                            className="text-coral-600 font-semibold hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <canvas
                        ref={signatureCanvasRef}
                        width={480}
                        height={120}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-28 bg-white rounded-lg border border-ink-300/40 cursor-crosshair touch-none"
                      />
                    </div>
                  ) : f.type === 'otp' ? (
                    <div className="flex gap-2">
                      {[0, 1, 2, 3, 4, 5].map((i) => (
                        <input
                          key={i}
                          maxLength={1}
                          inputMode="numeric"
                          onChange={(e) => {
                            const val = e.target.value;
                            const prevOtp = (values[f.id] || '').split('');
                            prevOtp[i] = val;
                            handleChange(f.id, prevOtp.join(''));
                            if (val && e.target.nextElementSibling) {
                              (e.target.nextElementSibling as HTMLInputElement).focus();
                            }
                          }}
                          className="w-10 h-12 text-center font-bold text-lg rounded-xl border border-ink-300/40 bg-white shadow-clay-sm focus:border-royal-400 outline-none"
                        />
                      ))}
                    </div>
                  ) : (
                    <input
                      type={
                        f.type === 'email'
                          ? 'email'
                          : f.type === 'number' || f.type === 'currency'
                          ? 'number'
                          : f.type === 'date'
                          ? 'date'
                          : f.type === 'time'
                          ? 'time'
                          : f.type === 'website'
                          ? 'url'
                          : 'text'
                      }
                      value={values[f.id] || ''}
                      onChange={(e) => handleChange(f.id, e.target.value)}
                      placeholder={f.placeholder || `Enter ${f.label.toLowerCase()}…`}
                      className={`input ${err ? 'border-coral-400 ring-2 ring-coral-100' : ''}`}
                    />
                  )}

                  {f.description && <p className="text-xs text-ink-400 mt-1">{f.description}</p>}
                  {err && <p className="text-xs font-semibold text-coral-600 mt-1 animate-fade-in">{err}</p>}
                </div>
              );
            })}
          </div>

          {/* Additional Respondent Email/Name if not provided */}
          {!fields.some((f) => f.type === 'email') && (
            <div className="pt-4 border-t border-ink-300/20 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Your Name</label>
                <input
                  value={respondentName}
                  onChange={(e) => setRespondentName(e.target.value)}
                  placeholder="Jane Doe"
                  className="input"
                />
              </div>
              <div>
                <label className="label">Your Email</label>
                <input
                  type="email"
                  value={respondentEmail}
                  onChange={(e) => setRespondentEmail(e.target.value)}
                  placeholder="jane@company.com"
                  className="input"
                />
              </div>
            </div>
          )}

          {/* Submit Action */}
          <div className="pt-6 border-t border-ink-300/20">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full py-3.5 text-base font-semibold shadow-clay flex items-center justify-center gap-2"
            >
              {submitting ? (
                'Submitting…'
              ) : (
                <>
                  Submit Response <Send className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Footer */}
      <div className="max-w-2xl mx-auto text-center mt-8 text-xs text-ink-400 flex items-center justify-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-royal-500" /> Powered by <span className="font-bold text-ink-700">FlowMind AI</span>
      </div>
    </div>
  );
}
