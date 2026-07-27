import React, { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { conditionalRulesService } from '../../../services/conditional-rules.service';
import type { FieldData } from '../../../services/fields.service';
import { Modal } from '../../../components/ui/modal';
import { Button } from '../../../components/ui/button';

interface RuleEditorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  fields: FieldData[];
}

export const RuleEditorDialog: React.FC<RuleEditorDialogProps> = ({ isOpen, onClose, fields }) => {
  const queryClient = useQueryClient();
  const { activeVersion, editingRule, updateEditingRule } = useBuilderStore();
  const [apiError, setApiError] = useState<string | null>(null);

  const operators = [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Not Equals' },
    { value: 'greater_than', label: 'Greater Than' },
    { value: 'less_than', label: 'Less Than' },
    { value: 'contains', label: 'Contains' },
    { value: 'starts_with', label: 'Starts With' },
    { value: 'ends_with', label: 'Ends With' },
    { value: 'is_empty', label: 'Is Empty' },
    { value: 'is_not_empty', label: 'Is Not Empty' },
  ];

  const actions = [
    { value: 'show', label: 'Show' },
    { value: 'hide', label: 'Hide' },
    { value: 'enable', label: 'Enable' },
    { value: 'disable', label: 'Disable' },
    { value: 'require', label: 'Require' },
    { value: 'optional', label: 'Make Optional' },
  ];

  // Auto-fill defaults on open if creating a new rule
  useEffect(() => {
    if (isOpen && editingRule && fields.length > 0) {
      const srcId = editingRule.source_field_id || fields[0].id;
      // Target field should be different than source field if possible
      const tgtId = editingRule.target_field_id || (fields.length > 1 ? fields[1].id : fields[0].id);

      updateEditingRule({
        source_field_id: srcId,
        target_field_id: tgtId,
        operator: editingRule.operator || 'equals',
        action_type: editingRule.action_type || 'show',
        comparison_value: editingRule.comparison_value || '',
        execution_order: editingRule.execution_order || 1,
        is_active: editingRule.is_active !== undefined ? editingRule.is_active : true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const mutation = useMutation({
    mutationFn: (data: any) => {
      if (editingRule?.id) {
        return conditionalRulesService.updateRule(editingRule.id, data);
      }
      return conditionalRulesService.createRule(activeVersion!.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conditional-rules', activeVersion?.id] });
      onClose();
    },
    onError: (err: any) => {
      const msg = err.response?.data?.message || err.response?.data?.detail || 'Failed to save rule.';
      setApiError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    },
  });

  if (!editingRule) return null;

  const handleSave = () => {
    if (editingRule.source_field_id === editingRule.target_field_id) {
      setApiError('Source field and target field must not be identical.');
      return;
    }

    setApiError(null);

    const isValuelessOp = ['is_empty', 'is_not_empty'].includes(editingRule.operator);

    mutation.mutate({
      source_field_id: editingRule.source_field_id,
      operator: editingRule.operator,
      comparison_value: isValuelessOp ? null : editingRule.comparison_value || '',
      target_field_id: editingRule.target_field_id,
      action_type: editingRule.action_type,
      execution_order: editingRule.execution_order,
      is_active: editingRule.is_active,
    });
  };

  const isValuelessOperator = ['is_empty', 'is_not_empty'].includes(editingRule.operator);

  // Filter fields (remove dividers and paragraphs to keep selector meaningful)
  const logicalFields = fields.filter((f) => !['divider', 'paragraph'].includes(f.field_type));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={editingRule.id ? 'Edit Conditional Rule' : 'Create Conditional Rule'}>
      {apiError && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-600 font-medium text-left">
          {apiError}
        </div>
      )}

      <div className="space-y-4 text-left">
        {/* Source Field */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">If Field</label>
          <select
            value={editingRule.source_field_id || ''}
            onChange={(e) => updateEditingRule({ source_field_id: Number(e.target.value) })}
            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
          >
            {logicalFields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} ({f.field_type})
              </option>
            ))}
          </select>
        </div>

        {/* Operator & Comparison Value */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Condition Operator</label>
            <select
              value={editingRule.operator || 'equals'}
              onChange={(e) => updateEditingRule({ operator: e.target.value })}
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
            >
              {operators.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Comparison Value</label>
            <input
              type="text"
              disabled={isValuelessOperator}
              value={isValuelessOperator ? '' : editingRule.comparison_value || ''}
              onChange={(e) => updateEditingRule({ comparison_value: e.target.value })}
              placeholder={isValuelessOperator ? 'No value required' : 'e.g. Yes'}
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 disabled:bg-slate-100 disabled:text-slate-400 transition-colors"
            />
          </div>
        </div>

        {/* Action & Target Field */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Then Action</label>
            <select
              value={editingRule.action_type || 'show'}
              onChange={(e) => updateEditingRule({ action_type: e.target.value })}
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
            >
              {actions.map((act) => (
                <option key={act.value} value={act.value}>
                  {act.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Target Field</label>
            <select
              value={editingRule.target_field_id || ''}
              onChange={(e) => updateEditingRule({ target_field_id: Number(e.target.value) })}
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
            >
              {logicalFields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.field_type})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sort Execution Order & Active Toggle */}
        <div className="grid grid-cols-2 gap-3 items-center pt-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Execution Order</label>
            <input
              type="number"
              value={editingRule.execution_order || 1}
              onChange={(e) => updateEditingRule({ execution_order: Number(e.target.value) })}
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
            />
          </div>

          <div className="flex items-center space-x-2 pt-5">
            <input
              type="checkbox"
              id="is_active_rule"
              checked={editingRule.is_active}
              onChange={(e) => updateEditingRule({ is_active: e.target.checked })}
              className="h-4 w-4 border-slate-300 rounded text-slate-900 focus:ring-slate-900"
            />
            <label htmlFor="is_active_rule" className="text-sm font-medium text-slate-700 cursor-pointer">
              Rule is Active
            </label>
          </div>
        </div>

        {/* Dialog footer buttons */}
        <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button onClick={handleSave} isLoading={mutation.isPending}>
            {editingRule.id ? 'Save Rule' : 'Create Rule'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
export default RuleEditorDialog;
