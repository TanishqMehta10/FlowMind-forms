import React from 'react';
import { Handle, Position } from '@xyflow/react';
import {
  Play,
  Square,
  Mail,
  Webhook,
  ShieldCheck,
  CheckSquare,
  Clock,
} from 'lucide-react';

interface WorkflowNodeProps {
  data: {
    label: string;
    step_type: string;
    step_order: number;
    assignee_type?: string;
    assigned_to_role?: string | null;
    assigned_to_user?: string | null;
    is_active?: boolean;
    onDelete?: () => void;
  };
  selected?: boolean;
}

export const WorkflowNode: React.FC<WorkflowNodeProps> = ({ data, selected }) => {
  const {
    label,
    step_type,
    step_order,
    assignee_type,
    assigned_to_role,
    assigned_to_user,
    is_active = true,
  } = data;

  const getStepConfig = () => {
    switch (step_type?.toLowerCase()) {
      case 'start':
        return {
          icon: Play,
          themeClass: 'border-emerald-250 bg-emerald-50/20 text-emerald-700',
          badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        };
      case 'end':
        return {
          icon: Square,
          themeClass: 'border-rose-250 bg-rose-50/20 text-rose-700',
          badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
        };
      case 'email':
        return {
          icon: Mail,
          themeClass: 'border-amber-250 bg-amber-50/20 text-amber-700',
          badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
        };
      case 'webhook':
        return {
          icon: Webhook,
          themeClass: 'border-purple-250 bg-purple-50/20 text-purple-700',
          badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
        };
      case 'approval':
        return {
          icon: ShieldCheck,
          themeClass: 'border-blue-250 bg-blue-50/20 text-blue-700',
          badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
        };
      default:
        return {
          icon: CheckSquare,
          themeClass: 'border-indigo-250 bg-indigo-50/20 text-indigo-700',
          badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        };
    }
  };

  const config = getStepConfig();
  const Icon = config.icon;

  const assigneeDetail =
    assignee_type === 'role'
      ? `Role: ${assigned_to_role || 'Unspecified'}`
      : assigned_to_user
      ? `User: ${assigned_to_user}`
      : null;

  return (
    <div className="relative text-left">
      {/* Input connector */}
      <Handle type="target" position={Position.Top} className="!bg-slate-400 !w-2 !h-2" />

      {/* Node Container Card */}
      <div
        className={`w-60 bg-white border rounded-xl shadow-sm overflow-hidden transition-all ${
          selected
            ? 'border-slate-900 ring-1 ring-slate-900 scale-102'
            : 'border-slate-200 hover:border-slate-350'
        } ${!is_active ? 'opacity-60' : ''}`}
      >
        <div className="p-3.5 space-y-2">
          {/* Header Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className={`h-7 w-7 rounded-lg border ${config.themeClass} flex items-center justify-center`}>
                <Icon className="h-4 w-4" />
              </div>
              <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold border ${config.badgeColor} uppercase tracking-wider`}>
                {step_type}
              </span>
            </div>
            <span className="text-[10px] font-bold text-slate-400 font-mono">
              Step #{step_order}
            </span>
          </div>

          {/* Title */}
          <div>
            <h4 className="text-xs font-bold text-slate-900 truncate">
              {label}
            </h4>
            {assigneeDetail && (
              <p className="text-[10px] text-slate-500 mt-1 flex items-center">
                <Clock className="h-3 w-3 mr-1 shrink-0" />
                {assigneeDetail}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Output connector */}
      <Handle type="source" position={Position.Bottom} className="!bg-slate-400 !w-2 !h-2" />
    </div>
  );
};
export default WorkflowNode;
