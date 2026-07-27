import { create } from 'zustand';
import type { FieldData } from '../services/fields.service';
import type { FormVersionData } from '../services/forms.service';
import type { ConditionalRuleData } from '../services/conditional-rules.service';

interface BuilderState {
  selectedField: FieldData | null;
  draftField: FieldData | null;
  activeVersion: FormVersionData | null;
  isPropertiesExpanded: boolean;
  editingRule: ConditionalRuleData | null;
  activeRuleReferences: number[]; // Field IDs referenced by the hovered/selected rule
  setSelectedField: (field: FieldData | null) => void;
  setDraftField: (field: FieldData | null) => void;
  setActiveVersion: (version: FormVersionData | null) => void;
  updateDraftField: (properties: Partial<FieldData>) => void;
  togglePropertiesExpanded: () => void;
  setPropertiesExpanded: (expanded: boolean) => void;
  setEditingRule: (rule: ConditionalRuleData | null) => void;
  updateEditingRule: (properties: Partial<ConditionalRuleData>) => void;
  setActiveRuleReferences: (references: number[]) => void;
}

export const useBuilderStore = create<BuilderState>((set) => ({
  selectedField: null,
  draftField: null,
  activeVersion: null,
  isPropertiesExpanded: true,
  editingRule: null,
  activeRuleReferences: [],
  setSelectedField: (field) => set({ selectedField: field, draftField: field ? { ...field } : null }),
  setDraftField: (field) => set({ draftField: field }),
  setActiveVersion: (version) => set({ activeVersion: version }),
  updateDraftField: (properties) =>
    set((state) => ({
      draftField: state.draftField ? { ...state.draftField, ...properties } : null,
    })),
  togglePropertiesExpanded: () => set((state) => ({ isPropertiesExpanded: !state.isPropertiesExpanded })),
  setPropertiesExpanded: (expanded) => set({ isPropertiesExpanded: expanded }),
  setEditingRule: (rule) => set({ editingRule: rule }),
  updateEditingRule: (properties) =>
    set((state) => ({
      editingRule: state.editingRule ? { ...state.editingRule, ...properties } : null,
    })),
  setActiveRuleReferences: (references) => set({ activeRuleReferences: references }),
}));
