import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fieldOptionsService } from '../../../services/field-options.service';
import type { FieldOptionData } from '../../../services/field-options.service';
import { OptionRow } from './OptionRow';
import { PlusCircle } from 'lucide-react';

interface OptionsEditorProps {
  fieldId: number;
}

export const OptionsEditor: React.FC<OptionsEditorProps> = ({ fieldId }) => {
  const queryClient = useQueryClient();
  const [editingOptionId, setEditingOptionId] = useState<number | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [editingValue, setEditingValue] = useState('');

  // Fetch choices
  const { data: options = [], isLoading } = useQuery({
    queryKey: ['field-options', fieldId],
    queryFn: () => fieldOptionsService.getOptions(fieldId),
    enabled: !!fieldId,
  });

  // Sort options by sort_order
  const sortedOptions = [...options].sort((a, b) => a.sort_order - b.sort_order);

  // Mutations
  const createOptionMutation = useMutation({
    mutationFn: (data: any) => fieldOptionsService.createOption(fieldId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-options', fieldId] });
    },
  });

  const updateOptionMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => fieldOptionsService.updateOption(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-options', fieldId] });
      setEditingOptionId(null);
    },
  });

  const deleteOptionMutation = useMutation({
    mutationFn: fieldOptionsService.deleteOption,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['field-options', fieldId] });
    },
  });

  const handleAddOption = () => {
    const nextOrder = sortedOptions.length + 1;
    const rand = Math.floor(Math.random() * 10000);
    createOptionMutation.mutate({
      label: `Option ${nextOrder}`,
      value: `option_${nextOrder}_${rand}`,
      sort_order: nextOrder,
    });
  };

  const handleStartEdit = (opt: FieldOptionData) => {
    setEditingOptionId(opt.id);
    setEditingLabel(opt.label);
    setEditingValue(opt.value);
  };

  const handleSaveEdit = (optId: number, currentOrder: number) => {
    updateOptionMutation.mutate({
      id: optId,
      data: {
        label: editingLabel,
        value: editingValue,
        sort_order: currentOrder,
      },
    });
  };

  const handleDeleteOption = (optId: number) => {
    deleteOptionMutation.mutate(optId);
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedOptions.length) return;

    const currentOpt = sortedOptions[index];
    const targetOpt = sortedOptions[targetIndex];

    // Swap sort orders
    await fieldOptionsService.updateOption(currentOpt.id, {
      label: currentOpt.label,
      value: currentOpt.value,
      sort_order: targetOpt.sort_order,
    });

    await fieldOptionsService.updateOption(targetOpt.id, {
      label: targetOpt.label,
      value: targetOpt.value,
      sort_order: currentOpt.sort_order,
    });

    queryClient.invalidateQueries({ queryKey: ['field-options', fieldId] });
  };

  if (isLoading) {
    return <p className="text-xs text-slate-400">Loading choices options...</p>;
  }

  return (
    <div className="space-y-3 mt-4 text-left border-t border-slate-100 pt-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
          Choices Options
        </h4>
        <button
          onClick={handleAddOption}
          className="text-xs font-semibold text-slate-900 hover:text-slate-700 flex items-center space-x-1"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Add Option</span>
        </button>
      </div>

      {sortedOptions.length === 0 ? (
        <p className="text-xs text-slate-400 italic">No option choices configured.</p>
      ) : (
        <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
          {sortedOptions.map((opt, index) => (
            <OptionRow
              key={opt.id}
              opt={opt}
              index={index}
              total={sortedOptions.length}
              isEditing={editingOptionId === opt.id}
              editingLabel={editingLabel}
              editingValue={editingValue}
              onLabelChange={setEditingLabel}
              onValueChange={setEditingValue}
              onStartEdit={() => handleStartEdit(opt)}
              onSaveEdit={() => handleSaveEdit(opt.id, opt.sort_order)}
              onDelete={() => handleDeleteOption(opt.id)}
              onMoveUp={() => handleMove(index, 'up')}
              onMoveDown={() => handleMove(index, 'down')}
            />
          ))}
        </div>
      )}
    </div>
  );
};
export default OptionsEditor;
