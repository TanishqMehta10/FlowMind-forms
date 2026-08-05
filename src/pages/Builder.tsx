import { useState, useMemo } from 'react';
import {
  Sparkles, Plus, Trash2, ChevronDown, Settings2, Copy, LayoutPanelLeft, Wand2, X,
} from 'lucide-react';
import { fieldCatalog, fieldGroups, fieldMetaMap } from '@/lib/fields';
import type { FormField, FieldType, CopilotSuggestion } from '@/types';
import { uid } from '@/lib/data';
import { computeCopilotSuggestions, CopilotPanel, FieldPreview } from '@/components/BuilderParts';
import { AIGeneratorModal } from '@/components/AIGeneratorModal';
import { useToast } from '@/components/Toast';

export function SchemaTab({
  title,
  description,
  fields,
  onTitleChange,
  onDescriptionChange,
  onFieldsChange,
  onDirty,
  onAIGenerated,
  aiOpen,
  onAIClose,
  onAIOpen,
}: {
  title: string;
  description: string;
  fields: FormField[];
  onTitleChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onFieldsChange: (f: FormField[]) => void;
  onDirty: () => void;
  onAIGenerated: (t: string, d: string, f: FormField[]) => void;
  aiOpen: boolean;
  onAIClose: () => void;
  onAIOpen: () => void;
}) {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(fields[0]?.id ?? null);
  const [showCopilot, setShowCopilot] = useState(true);
  const [showToolbox, setShowToolbox] = useState(true);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  // Dynamically compute suggestions strictly for the active form's fields
  const suggestions = useMemo(() => computeCopilotSuggestions(title, fields), [title, fields]);

  const selected = fields.find((f) => f.id === selectedId) ?? null;

  const addField = (type: FieldType) => {
    const meta = fieldMetaMap[type];
    const newField: FormField = {
      id: uid(), type, label: meta?.label || type, required: false, width: 'full',
      ...(type === 'dropdown' || type === 'radio' || type === 'multi-select' ? { options: ['Option 1', 'Option 2'] } : {}),
    };
    onFieldsChange([...fields, newField]);
    setSelectedId(newField.id);
    onDirty();
    toast({ kind: 'success', title: `${meta?.label || type} added` });
  };

  const updateField = (id: string, patch: Partial<FormField>) => {
    onFieldsChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
    onDirty();
  };

  const deleteField = (id: string) => {
    onFieldsChange(fields.filter((f) => f.id !== id));
    if (selectedId === id) setSelectedId(null);
    onDirty();
  };

  const duplicateField = (id: string) => {
    const f = fields.find((x) => x.id === id);
    if (!f) return;
    const copy = { ...f, id: uid(), label: `${f.label} (Copy)` };
    const idx = fields.findIndex((x) => x.id === id);
    const next = [...fields];
    next.splice(idx + 1, 0, copy);
    onFieldsChange(next);
    setSelectedId(copy.id);
    onDirty();
  };

  const moveField = (id: string, dir: -1 | 1) => {
    const idx = fields.findIndex((x) => x.id === id);
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[idx], next[target]] = [next[target], next[idx]];
    onFieldsChange(next);
    onDirty();
  };

  const applySuggestion = (s: CopilotSuggestion) => {
    setAppliedIds((prev) => new Set(prev).add(s.id));

    if (s.id === 'cp_add_email') {
      const newEmailField: FormField = {
        id: uid(),
        type: 'email',
        label: 'Email Address',
        placeholder: 'you@example.com',
        required: true,
        width: 'half',
      };
      onFieldsChange([...fields, newEmailField]);
      onDirty();
    } else if (s.fieldId) {
      if (s.id.startsWith('cp_req_')) {
        updateField(s.fieldId, { required: true });
      } else if (s.id.startsWith('cp_file_')) {
        updateField(s.fieldId, { description: 'Accepted formats: .pdf, .docx (Max 10MB)' });
      } else if (s.id.startsWith('cp_ph_')) {
        updateField(s.fieldId, { placeholder: 'Enter response details here…' });
      } else if (s.id.startsWith('cp_opt_')) {
        updateField(s.fieldId, { options: ['Option 1', 'Option 2', 'Option 3'] });
      } else if (s.id.startsWith('cp_sec_')) {
        updateField(s.fieldId, { placeholder: 'https://' });
      }
    }
    toast({ kind: 'success', title: 'Fix applied to form', desc: s.title });
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Sidebar Field Toolbox */}
      {showToolbox && (
        <div className="w-[240px] shrink-0 border-r border-ink-300/20 overflow-y-auto bg-canvas/30 hidden md:block">
          <div className="p-3">
            <p className="label px-1">Field Toolbox</p>
            {fieldGroups.map((group) => (
              <div key={group.key} className="mb-3">
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">{group.label}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {fieldCatalog.filter((f) => f.group === group.key).map((f) => {
                    const Icon = f.icon;
                    return (
                      <button key={f.type} onClick={() => addField(f.type)} className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl bg-white border border-ink-300/30 hover:border-royal-300 hover:shadow-clay-sm transition-all duration-200 hover:-translate-y-0.5 group">
                        <Icon className="w-5 h-5 text-ink-500 group-hover:text-royal-600 transition-colors" />
                        <span className="text-[10px] font-semibold text-ink-600 group-hover:text-ink-900 text-center leading-tight">{f.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Center Live Form Canvas */}
      <div className="flex-1 overflow-y-auto bg-canvas/50 p-4 lg:p-8">
        <div className="max-w-2xl mx-auto">
          <div className="clay-lg p-6 mb-4">
            <input value={title} onChange={(e) => onTitleChange(e.target.value)} className="w-full text-2xl font-bold text-ink-900 bg-transparent outline-none placeholder:text-ink-300 mb-2" placeholder="Untitled Form" />
            <input value={description} onChange={(e) => onDescriptionChange(e.target.value)} className="w-full text-sm text-ink-500 bg-transparent outline-none placeholder:text-ink-300" placeholder="Add a description…" />
          </div>
          <div className="clay-lg p-6 min-h-[300px]">
            {fields.length === 0 ? (
              <button onClick={onAIOpen} className="w-full p-10 border-2 border-dashed border-ink-300/40 rounded-xl flex flex-col items-center gap-3 hover:border-royal-400 hover:bg-royal-50/30 transition-all">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center"><Sparkles className="w-6 h-6 text-white" /></div>
                <div className="text-center"><p className="font-semibold text-ink-900">Generate fields with AI</p><p className="text-xs text-ink-400 mt-0.5">Or add a field type from the left toolbox</p></div>
              </button>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields.map((f) => (
                  <div key={f.id} onClick={() => setSelectedId(f.id)} className={`group relative rounded-xl p-3 transition-all cursor-pointer ${selectedId === f.id ? 'bg-royal-50/50 ring-2 ring-royal-400/40' : 'hover:bg-canvas/50'}`}>
                    <div className="absolute -left-1 top-3 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-0.5 z-10">
                      <button onClick={(e) => { e.stopPropagation(); moveField(f.id, -1); }} className="text-ink-300 hover:text-ink-700"><ChevronDown className="w-3.5 h-3.5 rotate-180" /></button>
                      <button onClick={(e) => { e.stopPropagation(); moveField(f.id, 1); }} className="text-ink-300 hover:text-ink-700"><ChevronDown className="w-3.5 h-3.5" /></button>
                    </div>
                    <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 z-10">
                      <button onClick={(e) => { e.stopPropagation(); duplicateField(f.id); }} className="p-1 rounded text-ink-400 hover:text-ink-700 hover:bg-white"><Copy className="w-3.5 h-3.5" /></button>
                      <button onClick={(e) => { e.stopPropagation(); deleteField(f.id); }} className="p-1 rounded text-ink-400 hover:text-coral-600 hover:bg-white"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                    <FieldPreview field={f} />
                  </div>
                ))}
              </div>
            )}
            {fields.length > 0 && (
              <button onClick={onAIOpen} className="w-full mt-4 p-3 border-2 border-dashed border-ink-300/40 rounded-xl flex items-center justify-center gap-2 text-sm text-ink-400 hover:border-royal-400 hover:text-royal-600 transition-all"><Plus className="w-4 h-4" /> Add field or generate with AI</button>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar Properties & AI Copilot */}
      <div className="w-[320px] shrink-0 border-l border-ink-300/20 flex flex-col bg-white hidden lg:flex">
        <div className="border-b border-ink-300/20 max-h-[45%] overflow-y-auto">
          <div className="flex items-center gap-2 px-4 py-3.5 border-b border-ink-300/20 sticky top-0 bg-white">
            <Settings2 className="w-4 h-4 text-ink-500" />
            <p className="text-sm font-bold text-ink-900">Properties</p>
          </div>
          {selected ? (
            <div className="p-4 space-y-4 animate-fade-in">
              <div><label className="label">Label</label><input value={selected.label} onChange={(e) => updateField(selected.id, { label: e.target.value })} className="input" /></div>
              <div><label className="label">Placeholder</label><input value={selected.placeholder ?? ''} onChange={(e) => updateField(selected.id, { placeholder: e.target.value })} className="input" placeholder="Add placeholder…" /></div>
              <div><label className="label">Description</label><textarea value={selected.description ?? ''} onChange={(e) => updateField(selected.id, { description: e.target.value })} className="input resize-none" rows={2} placeholder="Help text…" /></div>
              {(selected.type === 'dropdown' || selected.type === 'radio' || selected.type === 'multi-select') && (
                <div>
                  <label className="label">Options</label>
                  <div className="space-y-1.5">
                    {selected.options?.map((opt, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <input value={opt} onChange={(e) => updateField(selected.id, { options: selected.options?.map((o, j) => j === i ? e.target.value : o) })} className="input py-1.5 text-xs" />
                        <button onClick={() => updateField(selected.id, { options: selected.options?.filter((_, j) => j !== i) })} className="p-1.5 text-ink-400 hover:text-coral-600"><X className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                    <button onClick={() => updateField(selected.id, { options: [...(selected.options ?? []), `Option ${(selected.options?.length ?? 0) + 1}`] })} className="btn-soft w-full py-1.5 text-xs"><Plus className="w-3 h-3" /> Add option</button>
                  </div>
                </div>
              )}
              <div>
                <label className="label">Width</label>
                <div className="flex gap-1.5">
                  {(['full', 'half'] as const).map((w) => (
                    <button key={w} onClick={() => updateField(selected.id, { width: w })} className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${selected.width === w ? 'bg-royal-600 text-white' : 'bg-canvas text-ink-500 hover:bg-ink-300/30'}`}>{w}</button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-sm font-medium text-ink-700">Required field</span>
                <button onClick={() => updateField(selected.id, { required: !selected.required })} className={`relative w-10 h-6 rounded-full transition-colors ${selected.required ? 'bg-royal-600' : 'bg-ink-300/50'}`}>
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${selected.required ? 'translate-x-4' : ''}`} />
                </button>
              </label>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-ink-400"><Settings2 className="w-8 h-8 mx-auto mb-2 text-ink-300" />Select a field to edit its properties</div>
          )}
        </div>
        {showCopilot && <div className="flex-1 min-h-0"><CopilotPanel suggestions={suggestions} onApply={applySuggestion} appliedIds={appliedIds} /></div>}
      </div>

      <div className="absolute bottom-4 right-4 flex items-center gap-1 clay-sm p-1 z-10">
        <button onClick={() => setShowToolbox(!showToolbox)} className={`p-2 rounded-lg ${showToolbox ? 'text-royal-600' : 'text-ink-400'}`}><LayoutPanelLeft className="w-4 h-4" /></button>
        <button onClick={() => setShowCopilot(!showCopilot)} className={`p-2 rounded-lg ${showCopilot ? 'text-royal-600' : 'text-ink-400'}`}><Wand2 className="w-4 h-4" /></button>
      </div>

      <AIGeneratorModal open={aiOpen} onClose={onAIClose} onGenerated={onAIGenerated} />
    </div>
  );
}
