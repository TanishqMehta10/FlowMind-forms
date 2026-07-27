import React from 'react';
import type { FieldOptionData } from '../../../services/field-options.service';
import { ArrowUp, ArrowDown, Trash2, Save } from 'lucide-react';

interface OptionRowProps {
  opt: FieldOptionData;
  index: number;
  total: number;
  isEditing: boolean;
  editingLabel: string;
  editingValue: string;
  onLabelChange: (val: string) => void;
  onValueChange: (val: string) => void;
  onStartEdit: () => void;
  onSaveEdit: () => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export const OptionRow: React.FC<OptionRowProps> = React.memo(({
  opt,
  index,
  total,
  isEditing,
  editingLabel,
  editingValue,
  onLabelChange,
  onValueChange,
  onStartEdit,
  onSaveEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}) => {
  return (
    <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-150 rounded-lg space-x-2">
      {isEditing ? (
        <div className="flex-1 space-y-1.5">
          <input
            type="text"
            value={editingLabel}
            placeholder="Label text"
            onChange={(e) => onLabelChange(e.target.value)}
            className="block w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs text-slate-900 focus:outline-none"
          />
          <input
            type="text"
            value={editingValue}
            placeholder="Value key"
            onChange={(e) => onValueChange(e.target.value)}
            className="block w-full px-2 py-1 bg-white border border-slate-300 rounded text-[10px] font-mono text-slate-750 focus:outline-none"
          />
        </div>
      ) : (
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-slate-950 truncate">{opt.label}</p>
          <p className="text-[9px] font-mono text-slate-500 truncate">{opt.value}</p>
        </div>
      )}

      <div className="flex items-center space-x-1 shrink-0">
        {isEditing ? (
          <button
            onClick={onSaveEdit}
            className="p-1 rounded text-emerald-600 hover:bg-emerald-50"
            title="Save changes"
          >
            <Save className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            onClick={onStartEdit}
            className="text-[10px] font-semibold text-slate-500 hover:text-slate-900 px-1"
          >
            Edit
          </button>
        )}

        <button
          disabled={index === 0}
          onClick={onMoveUp}
          className="p-0.5 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
          title="Move choice up"
        >
          <ArrowUp className="h-3 w-3" />
        </button>
        <button
          disabled={index === total - 1}
          onClick={onMoveDown}
          className="p-0.5 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30"
          title="Move choice down"
        >
          <ArrowDown className="h-3 w-3" />
        </button>
        <button
          onClick={onDelete}
          className="p-1 rounded hover:bg-rose-50 text-rose-600"
          title="Delete choice option"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
});
export default OptionRow;
