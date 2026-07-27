import React from 'react';
import {
  CheckSquare,
  Mail,
  Webhook,
  ShieldCheck,
} from 'lucide-react';

interface ToolboxItem {
  type: string;
  label: string;
  description: string;
  icon: any;
}

interface WorkflowToolboxProps {
  onAddStep: (type: string, label: string) => void;
  disabled: boolean;
}

export const WorkflowToolbox: React.FC<WorkflowToolboxProps> = ({ onAddStep, disabled }) => {
  const steps: ToolboxItem[] = [
    {
      type: 'approval',
      label: 'Approval Step',
      description: 'Approve, reject, or return decisions track',
      icon: ShieldCheck,
    },
    {
      type: 'task',
      label: 'Task Step',
      description: 'Actionable item assigned to user or role',
      icon: CheckSquare,
    },
    {
      type: 'email',
      label: 'Email Step',
      description: 'Send automated email notification',
      icon: Mail,
    },
    {
      type: 'webhook',
      label: 'Webhook Step',
      description: 'Send HTTP post payload payload trigger',
      icon: Webhook,
    },
  ];

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-64 bg-white border-r border-slate-200 h-full p-4 overflow-y-auto space-y-6 flex flex-col">
      <div className="text-left pb-2 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900">Step Toolbox</h3>
        <p className="text-xs text-slate-500">Add operational nodes to the canvas.</p>
      </div>

      <div className="space-y-3">
        {steps.map((step) => (
          <button
            key={step.type}
            disabled={disabled}
            draggable={!disabled}
            onDragStart={(event) => onDragStart(event, step.type)}
            onClick={() => onAddStep(step.type, step.label)}
            className="w-full flex items-start space-x-3 p-3 bg-slate-50 hover:bg-slate-100/70 border border-slate-200 rounded-xl hover:border-slate-350 disabled:opacity-50 disabled:pointer-events-none cursor-grab transition-all text-left"
          >
            <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-600 shrink-0">
              <step.icon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900">{step.label}</h4>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{step.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
export default WorkflowToolbox;
