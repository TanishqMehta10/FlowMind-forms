import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft, Eye, Save, Share2, Sparkles, CheckCircle2, X, GitBranch, FileText, Share2 as PublishIcon,
  Languages, RefreshCw, Trash2,
} from 'lucide-react';
import type { FormField, FormDoc } from '@/types';
import { useToast } from '@/components/Toast';
import { apiGetForm, apiCreateForm, apiUpdateForm, apiDeleteForm, apiSaveFormFields, translateFormSchemaWithIndicTrans } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import { SchemaTab } from '@/pages/Builder';
import { WorkflowTab } from '@/pages/Workflow';
import { PublishTab } from '@/pages/Publish';
import { LanguageSelector } from '@/components/LanguageSelector';
import type { LanguageOption } from '@/lib/i18n';

import { saveFormToLocalStorage, deleteFormFromLocalStorage, getCurrentUserIdentifier } from '@/lib/data';

type TabId = 'schema' | 'workflow' | 'publish';

export function FormWorkspace({
  formId,
  form,
  autoOpenAI,
  onBack,
}: {
  formId: string | null;
  form: FormDoc | null;
  autoOpenAI?: boolean;
  onBack: () => void;
}) {
  const { toast } = useToast();
  const [activeFormId, setActiveFormId] = useState<string | null>(formId);
  const [shareSlug, setShareSlug] = useState<string>(form?.share_slug ?? '');
  const [title, setTitle] = useState(form?.title ?? 'Untitled Form');
  const [description, setDescription] = useState(form?.description ?? '');
  const [fields, setFields] = useState<FormField[]>(form?.fields ?? []);
  const [status, setStatus] = useState(form?.status ?? 'draft');
  const [emoji, setEmoji] = useState(form?.emoji ?? '📝');
  const [color, setColor] = useState(form?.color ?? 'royal');
  const [loading, setLoading] = useState(!!formId && !form);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('schema');
  const [aiOpen, setAiOpen] = useState(autoOpenAI);
  const [previewOpen, setPreviewOpen] = useState(false);
  const workflowSaveRef = useRef<() => Promise<void>>(() => Promise.resolve());

  const colorMap: Record<string, string> = {
    royal: '#6366F1', accent: '#8B5CF6', emerald: '#10B981', amber: '#F59E0B', coral: '#EF4444',
  };

  const handleTranslateForm = async (lang: LanguageOption) => {
    setTranslating(true);
    toast({ kind: 'info', title: 'Translating form schema…', desc: `IndicTrans2 Target: ${lang.name} (${lang.indicTransCode})` });
    try {
      const res = await translateFormSchemaWithIndicTrans(title, description, fields, lang.indicTransCode);
      setTitle(res.title);
      setDescription(res.description);
      setFields(res.fields);
      setDirty(true);
      toast({ kind: 'success', title: `Form translated to ${lang.name}!`, desc: 'You can now save or publish your translated form.' });
    } catch (err: any) {
      toast({ kind: 'error', title: 'Translation failed', desc: err?.message });
    } finally {
      setTranslating(false);
    }
  };

  const fieldsRef = useRef(fields);
  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  const loadForm = useCallback(async () => {
    if (!activeFormId) { setLoading(false); return; }
    try {
      const res = await apiGetForm(activeFormId);
      const r = res.form;
      const fieldRows = res.fields;
      
      setTitle(r.title as string); setDescription(r.description as string); setStatus(r.status as 'draft' | 'published' | 'archived');
      setEmoji(r.emoji as string); setColor(r.color as string);
      if (r.share_slug) setShareSlug(r.share_slug as string);
      
      const loaded = (fieldRows as Record<string, unknown>[] | null)?.map((row) => ({
        id: row.id as string, type: row.type as FormField['type'], label: row.label as string,
        placeholder: (row.placeholder as string) || undefined,
        description: (row.description as string) || undefined, required: row.required as boolean,
        options: (row.options as string[] | null)?.length ? (row.options as string[]) : undefined, width: row.width as 'half' | 'full',
      })) ?? [];

      if (loaded.length > 0 || fieldsRef.current.length === 0) {
        setFields(loaded);
      }
    } catch (e) {
      console.warn('API load form fallback to Supabase:', e);
      try {
        const { data: formRow } = await supabase.from('forms').select('*').eq('id', activeFormId).maybeSingle();
        if (formRow) {
          setTitle(formRow.title);
          setDescription(formRow.description || '');
          setStatus(formRow.status || 'draft');
          setEmoji(formRow.emoji || '📝');
          setColor(formRow.color || 'royal');
          if (formRow.share_slug) setShareSlug(formRow.share_slug);
          const { data: fieldRows } = await supabase.from('form_fields').select('*').eq('form_id', activeFormId).order('position', { ascending: true });
          if (fieldRows && (fieldRows.length > 0 || fieldsRef.current.length === 0)) {
            setFields(fieldRows.map((row: any) => ({
              id: row.id, type: row.type, label: row.label, placeholder: row.placeholder || undefined,
              description: row.description || undefined, required: row.required,
              options: row.options?.length ? row.options : undefined, width: row.width || 'full',
            })));
          }
        }
      } catch (err) {
        console.error('Supabase load form error:', err);
      }
    }
    setLoading(false);
  }, [activeFormId]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  const markDirty = () => setDirty(true);

  const ensureFormId = async (): Promise<string | null> => {
    if (activeFormId) return activeFormId;

    const userId = getCurrentUserIdentifier();

    const generatedId = crypto.randomUUID();
    const slug = shareSlug || `form-${Math.random().toString(36).slice(2, 8)}`;
    setShareSlug(slug);

    const formRecord = {
      id: generatedId,
      user_id: userId,
      title: title || 'Untitled Form',
      description: description || '',
      status: status || 'draft',
      emoji: emoji || '📝',
      color: color || 'royal',
      category: 'General',
      share_slug: slug,
      updated_at: new Date().toISOString(),
    };

    saveFormToLocalStorage(formRecord);

    try {
      await supabase.from('forms').upsert(formRecord);
      setActiveFormId(generatedId);
      return generatedId;
    } catch (err: any) {
      console.warn('Supabase form create warning:', err);
    }

    try {
      const res = await apiCreateForm(formRecord);
      const finalId = res?.id || generatedId;
      setActiveFormId(finalId);
      return finalId;
    } catch {
      setActiveFormId(generatedId);
      return generatedId;
    }
  };

  const writeFields = async (fid: string, currentFields: FormField[], newStatus?: string) => {
    const userId = getCurrentUserIdentifier();

    const currentSlug = shareSlug || `form-${fid.slice(0, 8)}`;
    if (!shareSlug) setShareSlug(currentSlug);

    const formPatch = {
      id: fid,
      user_id: userId,
      title: title || 'Untitled Form',
      description: description || '',
      status: newStatus || status || 'draft',
      emoji: emoji || '📝',
      color: color || 'royal',
      category: 'General',
      share_slug: currentSlug,
      updated_at: new Date().toISOString(),
    };

    // 1. Direct Supabase Cloud DB Upsert
    try {
      await supabase.from('forms').upsert(formPatch);
    } catch (sbErr) {
      console.warn('Supabase form upsert warning:', sbErr);
    }

    // 2. Direct Supabase Cloud DB Fields Insert
    const mapped = currentFields.map((f, i) => ({
      id: f.id || crypto.randomUUID(),
      form_id: fid,
      type: f.type,
      label: f.label,
      placeholder: f.placeholder ?? '',
      description: f.description ?? '',
      required: !!f.required,
      options: f.options ?? [],
      width: f.width ?? 'full',
      position: i,
    }));

    try {
      await supabase.from('form_fields').delete().eq('form_id', fid);
      if (mapped.length > 0) {
        await supabase.from('form_fields').insert(mapped);
      }
    } catch (sbErr) {
      console.warn('Supabase form_fields insert warning:', sbErr);
    }

    saveFormToLocalStorage({
      id: fid,
      share_slug: currentSlug,
      title,
      description,
      fields: currentFields,
      status: newStatus || status,
      emoji,
      color,
    });

    try {
      await apiUpdateForm(fid, { title, description, status: newStatus || status, share_slug: currentSlug });
      await apiSaveFormFields(fid, mapped);
    } catch {}
  };

  const saveSchema = async () => {
    try {
      const fid = await ensureFormId();
      if (fid) {
        await writeFields(fid, fields);
        setDirty(false);
        window.dispatchEvent(new Event('authChange'));
        window.dispatchEvent(new Event('formChange'));
        toast({ kind: 'success', title: 'Form saved' });
      }
    } catch (err: any) {
      toast({ kind: 'error', title: 'Failed to save form', desc: err?.message });
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveSchema();
      if (activeTab === 'workflow') await workflowSaveRef.current();
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      const fid = await ensureFormId();
      if (fid) {
        await writeFields(fid, fields, 'published');
        setStatus('published');
        setDirty(false);
        window.dispatchEvent(new Event('authChange'));
        window.dispatchEvent(new Event('formChange'));
        toast({ kind: 'success', title: 'Form published!', desc: 'Your form is live and accessible via link or QR code.' });
      } else {
        toast({ kind: 'error', title: 'Publishing failed', desc: 'Could not create or locate form record.' });
      }
    } catch (err: any) {
      console.error('Publish error:', err);
        toast({ kind: 'error', title: 'Publishing error', desc: err?.message || 'Unexpected error while publishing form.' });
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteForm = async () => {
    if (!window.confirm('Are you sure you want to delete this form? This action cannot be undone.')) return;
    const fid = activeFormId || formId || form?.id;
    if (fid) {
      deleteFormFromLocalStorage(fid);
      try {
        await supabase.from('form_fields').delete().eq('form_id', fid);
        await supabase.from('forms').delete().eq('id', fid);
      } catch {}
      try {
        await apiDeleteForm(fid);
      } catch {}
      window.dispatchEvent(new Event('formChange'));
    }
    toast({ kind: 'info', title: 'Form deleted' });
    onBack();
  };

  const handleAIGenerated = async (t: string, d: string, f: FormField[]) => {
    setTitle(t);
    setDescription(d);
    setFields(f);
    fieldsRef.current = f;
    
    let fid = activeFormId;
    if (!fid) {
      fid = await ensureFormId();
    }
    
    if (fid && f.length) {
      const mapped = f.map((field, i) => ({
        id: field.id || crypto.randomUUID(),
        type: field.type,
        label: field.label,
        placeholder: field.placeholder ?? '',
        description: field.description ?? '',
        required: !!field.required,
        options: field.options ?? [],
        width: field.width ?? 'full',
        position: i,
      }));
      setFields(mapped as any);
      fieldsRef.current = mapped as any;
      try {
        await apiSaveFormFields(fid, mapped);
      } catch (err) {
        console.warn('Save AI fields warning:', err);
      }
    }
    setDirty(false);
    toast({ kind: 'success', title: 'Form created with AI', desc: t });
  };

  if (loading) {
    return (
      <div className="p-8 space-y-4">
        <div className="skeleton h-16 w-full rounded-2xl" />
        <div className="skeleton h-8 w-1/2 rounded-xl" />
        <div className="skeleton h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const tabs: { id: TabId; label: string; icon: typeof FileText }[] = [
    { id: 'schema', label: 'Form Schema', icon: FileText },
    { id: 'workflow', label: 'Workflow', icon: GitBranch },
    { id: 'publish', label: 'Publish', icon: PublishIcon },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">
      {/* Workspace Header */}
      <div className="shrink-0 flex items-center gap-3 px-4 lg:px-6 py-3 border-b border-ink-300/20 bg-white">
        <button onClick={onBack} className="btn-ghost p-2 shrink-0">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0" style={{ background: `${colorMap[color] ?? '#6366F1'}15` }}>
          {emoji}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink-900 truncate">{title || 'Untitled Form'}</h2>
          <div className="flex items-center gap-2 mt-0.5">
            <span className={`chip text-[10px] ${status === 'published' ? 'bg-emerald-50 text-emerald-600' : status === 'draft' ? 'bg-amber-50 text-amber-600' : 'bg-canvas text-ink-400'}`}>
              {status}
            </span>
            {dirty && (
              <span className="chip text-[10px] bg-coral-50 text-coral-600 animate-fade-in">
                <span className="w-1.5 h-1.5 rounded-full bg-coral-500" /> Unsaved changes
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <LanguageSelector onSelectLanguage={handleTranslateForm} />
            {translating && <RefreshCw className="w-4 h-4 text-royal-600 animate-spin" />}
          </div>
          <button onClick={() => setPreviewOpen(true)} className="btn-ghost px-3 py-2 text-sm">
            <Eye className="w-4 h-4" /> <span className="hidden sm:inline">Preview</span>
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-ghost px-3 py-2 text-sm">
            <Save className="w-4 h-4" /> {saving ? 'Saving…' : dirty ? 'Save *' : 'Saved'}
          </button>
          <button onClick={handlePublish} disabled={publishing} className="btn-primary px-3 py-2 text-sm">
            <Share2 className="w-4 h-4" /> <span className="hidden sm:inline">{publishing ? 'Publishing…' : 'Publish'}</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteForm}
            className="px-3 py-2 text-sm font-semibold text-coral-600 hover:text-coral-700 hover:bg-coral-50 rounded-xl transition-all flex items-center gap-1.5 border border-coral-200/50"
            title="Delete Form"
          >
            <Trash2 className="w-4 h-4" /> <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="shrink-0 flex items-center justify-center px-4 py-2.5 border-b border-ink-300/20 bg-canvas/30">
        <div className="flex items-center gap-1 clay-sm p-1 rounded-2xl">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${active ? 'bg-white shadow-clay-sm text-royal-700' : 'text-ink-500 hover:text-ink-700'}`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content — all mounted, toggled with hidden for state preservation */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className={activeTab === 'schema' ? 'h-full' : 'hidden'}>
          <SchemaTab
            title={title}
            description={description}
            fields={fields}
            onTitleChange={(v) => { setTitle(v); markDirty(); }}
            onDescriptionChange={(v) => { setDescription(v); markDirty(); }}
            onFieldsChange={setFields}
            onDirty={markDirty}
            onAIGenerated={handleAIGenerated}
            aiOpen={!!aiOpen}
            onAIClose={() => setAiOpen(false)}
            onAIOpen={() => setAiOpen(true)}
          />
        </div>
        <div className={activeTab === 'workflow' ? 'h-full' : 'hidden'}>
          <WorkflowTab
            formId={activeFormId}
            formTitle={title}
            formDescription={description}
            fields={fields}
            saveRef={workflowSaveRef}
            onDirty={markDirty}
          />
        </div>
        <div className={activeTab === 'publish' ? 'h-full overflow-y-auto' : 'hidden'}>
          <PublishTab formId={activeFormId} />
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setPreviewOpen(false)} />
          <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto clay-lg p-6 animate-scale-in bg-white">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2"><Eye className="w-5 h-5 text-royal-600" /><h3 className="font-bold text-ink-900">Preview</h3></div>
              <button onClick={() => setPreviewOpen(false)} className="p-2 rounded-lg text-ink-400 hover:bg-canvas"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-center mb-6">
              <div className="text-3xl mb-2">{emoji}</div>
              <h4 className="text-xl font-bold text-ink-900">{title || 'Untitled Form'}</h4>
              {description && <p className="text-sm text-ink-500 mt-1">{description}</p>}
            </div>
            {fields.length === 0 ? (
              <p className="text-sm text-ink-400 text-center py-8">No fields yet. Add fields to see them in the preview.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields.map((f) => (
                  <div key={f.id} className={f.width === 'half' ? 'sm:col-span-1' : 'sm:col-span-2'}>
                    <label className="label">{f.label}{f.required && <span className="text-coral-500"> *</span>}</label>
                    {f.type === 'long-text' ? (
                      <textarea disabled placeholder={f.placeholder} className="input resize-none" rows={3} />
                    ) : f.type === 'dropdown' ? (
                      <select disabled className="input"><option value="">Select…</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
                    ) : f.type === 'radio' ? (
                      <div className="space-y-1.5 pt-1">{f.options?.map((o) => <label key={o} className="flex items-center gap-2 text-sm text-ink-700"><input type="radio" disabled name={f.id} /> {o}</label>)}</div>
                    ) : f.type === 'checkbox' ? (
                      <label className="flex items-center gap-2 text-sm text-ink-700 pt-2"><input type="checkbox" disabled /> {f.placeholder || 'Check this box'}</label>
                    ) : f.type === 'multi-select' ? (
                      <div className="space-y-1.5 pt-1">{f.options?.map((o) => <label key={o} className="flex items-center gap-2 text-sm text-ink-700"><input type="checkbox" disabled /> {o}</label>)}</div>
                    ) : f.type === 'rating' ? (
                      <div className="flex gap-1 pt-2">{[1,2,3,4,5].map((s) => <span key={s} className="text-2xl text-ink-300">★</span>)}</div>
                    ) : f.type === 'section' || f.type === 'heading' ? (
                      <div className="clay-inset p-3 text-sm font-semibold text-ink-700">{f.label}</div>
                    ) : f.type === 'divider' ? (
                      <div className="h-px bg-ink-300/30 my-2" />
                    ) : (
                      <input disabled type={f.type === 'email' ? 'email' : f.type === 'number' || f.type === 'currency' ? 'number' : f.type === 'date' ? 'date' : f.type === 'time' ? 'time' : f.type === 'website' ? 'url' : 'text'} placeholder={f.placeholder} className="input" />
                    )}
                    {f.description && <p className="text-xs text-ink-400 mt-1">{f.description}</p>}
                  </div>
                ))}
              </div>
            )}
            {fields.length > 0 && <button disabled className="btn-primary w-full py-3 text-sm mt-6 opacity-70 cursor-not-allowed">Submit</button>}
            <p className="text-xs text-ink-400 text-center mt-3">This is a preview. Submissions are disabled here.</p>
          </div>
        </div>
      )}
    </div>
  );
}
