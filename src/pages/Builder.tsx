import { useState, useMemo } from 'react';
import {
  Sparkles, Plus, Trash2, ChevronDown, Settings2, Copy, LayoutPanelLeft, Wand2, X, Edit2, MoveUp, MoveDown,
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
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [addFieldModalOpen, setAddFieldModalOpen] = useState(false);
  const [showCopilot, setShowCopilot] = useState(true);
  const [showToolbox, setShowToolbox] = useState(true);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  const suggestions = useMemo(() => computeCopilotSuggestions(title, fields), [title, fields]);

  const selected = fields.find((f) => f.id === selectedId) ?? null;
  const editingField = fields.find((f) => f.id === editingFieldId) ?? null;

  const addField = (type: FieldType) => {
    const meta = fieldMetaMap[type];
    const newField: FormField = {
      id: uid(), type, label: meta?.label || type, required: false, width: 'full',
      ...(type === 'dropdown' || type === 'radio' || type === 'multi-select' ? { options: ['Option 1', 'Option 2'] } : {}),
    };
    onFieldsChange([...fields, newField]);
    setSelectedId(newField.id);
    setEditingFieldId(newField.id);
    setAddFieldModalOpen(false);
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
    if (editingFieldId === id) setEditingFieldId(null);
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
    toast({ kind: 'success', title: 'Field duplicated' });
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
    <div className="flex h-full overflow-hidden relative">
      {/* Left Sidebar Field Toolbox */}
      {showToolbox && (
        <div className="w-[240px] shrink-0 border-r border-ink-300/20 overflow-y-auto bg-canvas/30 hidden md:block">
          <div className="p-3">
            <p className="label px-1 mb-2">Field Toolbox</p>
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
          {/* Header Controls */}
          <div className="clay-lg p-6 mb-4">
            <input value={title} onChange={(e) => onTitleChange(e.target.value)} className="w-full text-2xl font-bold text-ink-900 bg-transparent outline-none placeholder:text-ink-300 mb-2" placeholder="Untitled Form" />
            <input value={description} onChange={(e) => onDescriptionChange(e.target.value)} className="w-full text-sm text-ink-500 bg-transparent outline-none placeholder:text-ink-300" placeholder="Add a description…" />
          </div>

          <div className="clay-lg p-6 min-h-[300px]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-ink-900 flex items-center gap-2">
                <span>Form Fields ({fields.length})</span>
              </h3>
              <div className="flex items-center gap-2">
                <button onClick={() => setAddFieldModalOpen(true)} className="btn-soft py-1.5 px-3 text-xs">
                  <Plus className="w-3.5 h-3.5" /> Add Field
                </button>
                <button onClick={onAIOpen} className="btn-primary py-1.5 px-3 text-xs">
                  <Sparkles className="w-3.5 h-3.5" /> AI Generator
                </button>
              </div>
            </div>

            {fields.length === 0 ? (
              <div className="p-10 border-2 border-dashed border-ink-300/40 rounded-xl flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-royal-500 to-accent-500 flex items-center justify-center"><Sparkles className="w-6 h-6 text-white" /></div>
                <div>
                  <p className="font-semibold text-ink-900">No fields added yet</p>
                  <p className="text-xs text-ink-400 mt-0.5">Use AI to generate fields or select from the options below</p>
                </div>
                <div className="flex gap-2 mt-2">
                  <button onClick={onAIOpen} className="btn-primary py-2 px-4 text-xs"><Sparkles className="w-3.5 h-3.5" /> Generate with AI</button>
                  <button onClick={() => setAddFieldModalOpen(true)} className="btn-secondary py-2 px-4 text-xs"><Plus className="w-3.5 h-3.5" /> Add Field Manually</button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {fields.map((f, idx) => (
                  <div
                    key={f.id}
                    onClick={() => { setSelectedId(f.id); setEditingFieldId(f.id); }}
                    className={`group relative rounded-xl p-4 transition-all cursor-pointer border ${selectedId === f.id ? 'bg-royal-50/50 border-royal-400 ring-2 ring-royal-400/30' : 'bg-white border-ink-300/30 hover:border-royal-300 hover:shadow-clay-sm'}`}
                  >
                    {/* Action Bar */}
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-ink-300/10">
                      <div className="flex items-center gap-1">
                        <button onClick={(e) => { e.stopPropagation(); moveField(f.id, -1); }} disabled={idx === 0} className="p-1 rounded text-ink-400 hover:text-ink-900 disabled:opacity-30" title="Move Up"><MoveUp className="w-3.5 h-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); moveField(f.id, 1); }} disabled={idx === fields.length - 1} className="p-1 rounded text-ink-400 hover:text-ink-900 disabled:opacity-30" title="Move Down"><MoveDown className="w-3.5 h-3.5" /></button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={(e) => { e.stopPropagation(); setEditingFieldId(f.id); setSelectedId(f.id); }} className="px-2 py-1 rounded bg-royal-50 text-royal-600 font-semibold text-[11px] hover:bg-royal-100 flex items-center gap-1">
                          <Edit2 className="w-3 h-3" /> Edit
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); duplicateField(f.id); }} className="p-1 rounded text-ink-400 hover:text-ink-700 hover:bg-canvas" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                        <button onClick={(e) => { e.stopPropagation(); deleteField(f.id); }} className="p-1 rounded text-ink-400 hover:text-coral-600 hover:bg-coral-50" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <FieldPreview field={f} />
                  </div>
                ))}
              </div>
            )}

            {fields.length > 0 && (
              <div className="flex gap-2 mt-6">
                <button onClick={() => setAddFieldModalOpen(true)} className="flex-1 p-3 border-2 border-dashed border-ink-300/40 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold text-ink-600 hover:border-royal-400 hover:text-royal-600 transition-all">
                  <Plus className="w-4 h-4" /> Add Custom Field
                </button>
                <button onClick={onAIOpen} className="flex-1 p-3 border-2 border-dashed border-royal-300/60 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold text-royal-600 hover:bg-royal-50/40 transition-all">
                  <Sparkles className="w-4 h-4 text-royal-500" /> AI Prompter
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Sidebar Properties & AI Copilot (Desktop) */}
      <div className="w-[320px] shrink-0 border-l border-ink-300/20 flex flex-col bg-white hidden lg:flex">
        <div className="border-b border-ink-300/20 max-h-[50%] overflow-y-auto">
          <div className="flex items-center gap-2 px-4 py-3.5 border-b border-ink-300/20 sticky top-0 bg-white">
            <Settings2 className="w-4 h-4 text-ink-500" />
            <p className="text-sm font-bold text-ink-900">Field Properties</p>
          </div>
          {selected ? (
            <div className="p-4 space-y-4 animate-fade-in">
              <div><label className="label">Field Label</label><input value={selected.label} onChange={(e) => updateField(selected.id, { label: e.target.value })} className="input" /></div>
              <div><label className="label">Placeholder Text</label><input value={selected.placeholder ?? ''} onChange={(e) => updateField(selected.id, { placeholder: e.target.value })} className="input" placeholder="Add placeholder…" /></div>
              <div><label className="label">Description / Subtext</label><textarea value={selected.description ?? ''} onChange={(e) => updateField(selected.id, { description: e.target.value })} className="input resize-none" rows={2} placeholder="Help text…" /></div>
              {(selected.type === 'dropdown' || selected.type === 'radio' || selected.type === 'multi-select') && (
                <div>
                  <label className="label">Options List</label>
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
                <label className="label">Field Layout Width</label>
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

      {/* Field Property Editor Modal (For Mobile & Quick Edit) */}
      {editingField && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setEditingFieldId(null)} />
          <div className="relative w-full max-w-lg clay-lg overflow-hidden animate-scale-in bg-white p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-ink-300/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-royal-100 flex items-center justify-center text-royal-600"><Edit2 className="w-4 h-4" /></div>
                <div>
                  <h3 className="text-base font-bold text-ink-900">Edit Field Properties</h3>
                  <p className="text-xs text-ink-400">Type: {editingField.type}</p>
                </div>
              </div>
              <button onClick={() => setEditingFieldId(null)} className="p-2 rounded-lg text-ink-400 hover:bg-canvas"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <label className="label">Field Label</label>
                <input value={editingField.label} onChange={(e) => updateField(editingField.id, { label: e.target.value })} className="input" />
              </div>
              <div>
                <label className="label">Placeholder Text</label>
                <input value={editingField.placeholder ?? ''} onChange={(e) => updateField(editingField.id, { placeholder: e.target.value })} className="input" placeholder="Add placeholder text…" />
              </div>
              <div>
                <label className="label">Description / Subtext</label>
                <textarea value={editingField.description ?? ''} onChange={(e) => updateField(editingField.id, { description: e.target.value })} className="input resize-none" rows={2} placeholder="Help guidance for respondents…" />
              </div>

              {(editingField.type === 'dropdown' || editingField.type === 'radio' || editingField.type === 'multi-select') && (
                <div>
                  <label className="label">Selectable Options</label>
                  <div className="space-y-2">
                    {editingField.options?.map((opt, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input value={opt} onChange={(e) => updateField(editingField.id, { options: editingField.options?.map((o, j) => j === i ? e.target.value : o) })} className="input py-2 text-sm" />
                        <button onClick={() => updateField(editingField.id, { options: editingField.options?.filter((_, j) => j !== i) })} className="p-2 text-coral-500 hover:bg-coral-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                    <button onClick={() => updateField(editingField.id, { options: [...(editingField.options ?? []), `Option ${(editingField.options?.length ?? 0) + 1}`] })} className="btn-soft w-full py-2 text-xs font-semibold"><Plus className="w-4 h-4" /> Add Option Choice</button>
                  </div>
                </div>
              )}

              <div>
                <label className="label">Field Width</label>
                <div className="flex gap-2">
                  {(['full', 'half'] as const).map((w) => (
                    <button key={w} onClick={() => updateField(editingField.id, { width: w })} className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${editingField.width === w ? 'bg-royal-600 text-white' : 'bg-canvas text-ink-600 hover:bg-ink-300/30'}`}>{w} width</button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between cursor-pointer p-3 clay-sm">
                <span className="text-sm font-semibold text-ink-900">Required Field</span>
                <button onClick={() => updateField(editingField.id, { required: !editingField.required })} className={`relative w-10 h-6 rounded-full transition-colors ${editingField.required ? 'bg-royal-600' : 'bg-ink-300/50'}`}>
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${editingField.required ? 'translate-x-4' : ''}`} />
                </button>
              </label>
            </div>

            <div className="mt-6 pt-4 border-t border-ink-300/20 flex justify-end">
              <button onClick={() => setEditingFieldId(null)} className="btn-primary px-5 py-2 text-xs">Done Editing</button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Field Picker Modal */}
      {addFieldModalOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setAddFieldModalOpen(false)} />
          <div className="relative w-full max-w-xl clay-lg overflow-hidden animate-scale-in bg-white p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-ink-300/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-royal-100 flex items-center justify-center text-royal-600"><Plus className="w-4 h-4" /></div>
                <div>
                  <h3 className="text-base font-bold text-ink-900">Add Field to Form</h3>
                  <p className="text-xs text-ink-400">Select any input field type</p>
                </div>
              </div>
              <button onClick={() => setAddFieldModalOpen(false)} className="p-2 rounded-lg text-ink-400 hover:bg-canvas"><X className="w-5 h-5" /></button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
              {fieldGroups.map((group) => (
                <div key={group.key}>
                  <p className="text-xs font-bold uppercase tracking-wider text-ink-400 mb-2">{group.label}</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {fieldCatalog.filter((f) => f.group === group.key).map((f) => {
                      const Icon = f.icon;
                      return (
                        <button key={f.type} onClick={() => addField(f.type)} className="clay-sm p-3 flex flex-col items-center gap-2 hover:border-royal-400 hover:bg-royal-50/40 transition-all text-center group">
                          <Icon className="w-5 h-5 text-ink-600 group-hover:text-royal-600" />
                          <span className="text-xs font-semibold text-ink-800">{f.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floating Bottom Toolbar for Controls */}
      <div className="absolute bottom-4 right-4 flex items-center gap-1 clay-sm p-1 z-10 bg-white">
        <button onClick={() => setShowToolbox(!showToolbox)} className={`p-2 rounded-lg ${showToolbox ? 'text-royal-600' : 'text-ink-400'}`} title="Toggle Field Toolbox"><LayoutPanelLeft className="w-4 h-4" /></button>
        <button onClick={() => setShowCopilot(!showCopilot)} className={`p-2 rounded-lg ${showCopilot ? 'text-royal-600' : 'text-ink-400'}`} title="Toggle Copilot"><Wand2 className="w-4 h-4" /></button>
      </div>

      <AIGeneratorModal open={aiOpen} onClose={onAIClose} onGenerated={onAIGenerated} />
    </div>
  );
}
