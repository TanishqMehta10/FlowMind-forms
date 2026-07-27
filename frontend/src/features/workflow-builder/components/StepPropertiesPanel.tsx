import React, { useEffect, useState } from 'react';
import type { WorkflowStepData } from '../../../services/workflows.service';
import { useWorkflowStore } from '../../../store/useWorkflowStore';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Settings, Trash2 } from 'lucide-react';

interface StepPropertiesPanelProps {
  onDeleteStep: (stepId: number) => void;
  isDeleting: boolean;
}

export const StepPropertiesPanel: React.FC<StepPropertiesPanelProps> = ({
  onDeleteStep,
  isDeleting,
}) => {
  const { editingNode, updateEditingNode } = useWorkflowStore();
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setLocalError(null);
  }, [editingNode]);

  if (!editingNode) {
    return (
      <div className="w-80 bg-white border-l border-slate-200 h-full p-4 overflow-y-auto flex flex-col items-center justify-center text-center">
        <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
          <Settings className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-semibold text-slate-900">No step selected</h4>
        <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
          Select a step node card on the canvas area to configure its options.
        </p>
      </div>
    );
  }

  const handleTextChange = (key: keyof WorkflowStepData, val: any) => {
    updateEditingNode({ [key]: val });
  };

  const showAssignee = ['approval', 'task'].includes(editingNode.step_type?.toLowerCase());

  return (
    <div className="w-80 bg-white border-l border-slate-200 h-full p-4 overflow-y-auto flex flex-col justify-between text-left">
      <div className="space-y-4">
        {/* Header */}
        <div className="pb-2 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center">
            <Settings className="h-4 w-4 mr-1 text-slate-500" />
            Step Settings
          </h3>
          <p className="text-[10px] text-slate-500">Configure parameters for the selected step.</p>
        </div>

        {localError && (
          <div className="p-2 bg-rose-50 border border-rose-100 rounded text-xs text-rose-600 font-semibold">
            {localError}
          </div>
        )}

        {/* Step Name */}
        <Input
          label="Step Name"
          value={editingNode.step_name}
          onChange={(e) => handleTextChange('step_name', e.target.value)}
          error={!editingNode.step_name ? 'Step name cannot be empty' : undefined}
        />

        {/* Step Type */}
        <div className="w-full text-left">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Step Type
          </label>
          <select
            value={editingNode.step_type || 'task'}
            onChange={(e) => handleTextChange('step_type', e.target.value)}
            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
          >
            <option value="start">Start Node</option>
            <option value="approval">Approval Step</option>
            <option value="task">Task Step</option>
            <option value="email">Email Step</option>
            <option value="webhook">Webhook Step</option>
            <option value="end">End Node</option>
          </select>
        </div>

        {/* Step Order */}
        <div className="w-full text-left">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Step Order (Execution Sequence)
          </label>
          <input
            type="number"
            value={editingNode.step_order}
            onChange={(e) => handleTextChange('step_order', Number(e.target.value))}
            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
          />
        </div>

        {/* Assignee Config (if approval/task) */}
        {showAssignee && (
          <div className="space-y-4 border-t border-slate-100 pt-3">
            <div className="w-full text-left">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Assignee Type
              </label>
              <select
                value={editingNode.assignee_type || 'none'}
                onChange={(e) => handleTextChange('assignee_type', e.target.value)}
                className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
              >
                <option value="none">Unassigned</option>
                <option value="user">Specific User</option>
                <option value="role">Target Role</option>
              </select>
            </div>

            {editingNode.assignee_type === 'user' && (
              <Input
                label="Assigned User Email / ID"
                value={editingNode.assigned_to_user || ''}
                onChange={(e) => handleTextChange('assigned_to_user', e.target.value)}
                placeholder="e.g. manager@corp.com"
              />
            )}

            {editingNode.assignee_type === 'role' && (
              <Input
                label="Assigned Role Name"
                value={editingNode.assigned_to_role || ''}
                onChange={(e) => handleTextChange('assigned_to_role', e.target.value)}
                placeholder="e.g. Finance Approver"
              />
            )}

            <div className="w-full text-left">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Escalation Timeout (minutes)
              </label>
              <input
                type="number"
                value={editingNode.escalation_timeout || ''}
                onChange={(e) => handleTextChange('escalation_timeout', e.target.value ? Number(e.target.value) : null)}
                placeholder="No timeout"
                className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
              />
            </div>
          </div>
        )}

        {/* Active Toggle */}
        <div className="flex items-center space-x-2 py-1 border-t border-slate-100 pt-3">
          <input
            type="checkbox"
            id="step_active_chk"
            checked={editingNode.is_active}
            onChange={(e) => handleTextChange('is_active', e.target.checked)}
            className="h-4 w-4 border-slate-300 rounded text-slate-900 focus:ring-slate-900"
          />
          <label htmlFor="step_active_chk" className="text-sm font-medium text-slate-700 cursor-pointer">
            Step is Active
          </label>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center space-x-2 mt-4">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 justify-center"
          onClick={() => onDeleteStep(editingNode.id)}
          disabled={isDeleting}
        >
          <Trash2 className="h-4 w-4 mr-1.5" />
          Delete Step
        </Button>
      </div>
    </div>
  );
};
export default StepPropertiesPanel;
