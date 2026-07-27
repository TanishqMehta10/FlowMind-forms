import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { conditionalRulesService } from '../../../services/conditional-rules.service';
import type { ConditionalRuleData } from '../../../services/conditional-rules.service';
import type { FieldData } from '../../../services/fields.service';
import { RuleCard } from './RuleCard';
import { RuleEditorDialog } from './RuleEditorDialog';
import { Clipboard, Plus, ShieldCheck } from 'lucide-react';

interface RulesPanelProps {
  fields: FieldData[];
}

export const RulesPanel: React.FC<RulesPanelProps> = ({ fields }) => {
  const queryClient = useQueryClient();
  const { activeVersion, setEditingRule } = useBuilderStore();
  const [editorOpen, setEditorOpen] = useState(false);

  // Fetch rules list
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['conditional-rules', activeVersion?.id],
    queryFn: () => conditionalRulesService.getRules(activeVersion!.id),
    enabled: !!activeVersion,
  });

  const sortedRules = [...rules].sort((a, b) => a.execution_order - b.execution_order);

  // Mutations
  const toggleActiveMutation = useMutation({
    mutationFn: (rule: ConditionalRuleData) =>
      conditionalRulesService.updateRule(rule.id, {
        source_field_id: rule.source_field_id,
        operator: rule.operator,
        comparison_value: rule.comparison_value,
        target_field_id: rule.target_field_id,
        action_type: rule.action_type,
        execution_order: rule.execution_order,
        is_active: !rule.is_active,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersion?.id] });
    },
  });

  const deleteRuleMutation = useMutation({
    mutationFn: conditionalRulesService.deleteRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersion?.id] });
    },
  });

  const handleAddRule = () => {
    // Initialize blank rule skeleton
    setEditingRule({
      id: 0,
      form_version_id: activeVersion!.id,
      source_field_id: 0,
      operator: 'equals',
      comparison_value: '',
      target_field_id: 0,
      action_type: 'show',
      execution_order: rules.length + 1,
      is_active: true,
      created_at: '',
      updated_at: '',
    });
    setEditorOpen(true);
  };

  const handleEditRule = (rule: ConditionalRuleData) => {
    setEditingRule(rule);
    setEditorOpen(true);
  };

  const handleDeleteRule = (rule: ConditionalRuleData) => {
    if (confirm(`Are you sure you want to delete this conditional rule?`)) {
      deleteRuleMutation.mutate(rule.id);
    }
  };

  const handleToggleActive = (rule: ConditionalRuleData) => {
    toggleActiveMutation.mutate(rule);
  };

  if (isLoading) {
    return (
      <div className="w-80 bg-white border-l border-slate-200 h-full p-4 flex flex-col items-center justify-center text-slate-400">
        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-slate-900 mb-2" />
        <span className="text-xs">Loading rules...</span>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-l border-slate-200 h-full p-4 overflow-y-auto flex flex-col justify-between text-left">
      <div className="space-y-4">
        {/* Header */}
        <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center">
              <ShieldCheck className="h-4 w-4 mr-1 text-slate-500" />
              Conditional Rules
            </h3>
            <p className="text-[10px] text-slate-500">Add dynamic show/hide behaviors.</p>
          </div>
          <button
            onClick={handleAddRule}
            className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            title="Add Rule"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Rules listing cards */}
        {sortedRules.length === 0 ? (
          <div className="py-10 text-center flex flex-col items-center justify-center">
            <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
              <Clipboard className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-semibold text-slate-900">No rules configured</h4>
            <p className="text-[10px] text-slate-500 mt-1 max-w-[200px]">
              Rules enable forms to hide, show, require, or disable fields dynamically based on answers.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sortedRules.map((rule) => (
              <RuleCard
                key={rule.id}
                rule={rule}
                fields={fields}
                onEdit={handleEditRule}
                onDelete={handleDeleteRule}
                onToggleActive={handleToggleActive}
              />
            ))}
          </div>
        )}
      </div>

      {/* Editor Modal */}
      <RuleEditorDialog
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        fields={fields}
      />
    </div>
  );
};
export default RulesPanel;
