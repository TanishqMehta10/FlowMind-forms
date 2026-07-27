import React, { useState } from 'react';
import type { FieldData } from '../../../services/fields.service';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { FieldCard } from './FieldCard';
import { Clipboard } from 'lucide-react';

interface FieldCanvasProps {
  fields: FieldData[];
  selectedFieldId: number | null;
  onSelectField: (field: FieldData) => void;
  onDeleteField: (id: number) => void;
  onDuplicateField: (field: FieldData) => void;
  onReorderFields: (draggedId: number, targetId: number) => void;
}

export const FieldCanvas: React.FC<FieldCanvasProps> = ({
  fields,
  selectedFieldId,
  onSelectField,
  onDeleteField,
  onDuplicateField,
  onReorderFields,
}) => {
  const { draftField } = useBuilderStore();
  const [draggedId, setDraggedId] = useState<number | null>(null);

  // Sort fields based on sort_order
  const sortedFields = [...fields].sort((a, b) => a.sort_order - b.sort_order);

  // Map active editing element to display live draft updates
  const finalFields = sortedFields.map((f) =>
    draftField && f.id === draftField.id ? draftField : f
  );

  const handleDragStart = (e: React.DragEvent, id: number) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); // Required to allow drop
  };

  const handleDrop = (e: React.DragEvent, targetId: number) => {
    e.preventDefault();
    if (draggedId === null || draggedId === targetId) return;
    onReorderFields(draggedId, targetId);
    setDraggedId(null);
  };

  return (
    <div className="flex-1 bg-slate-50 p-6 overflow-y-auto h-full flex flex-col items-center">
      <div className="w-full max-w-2xl space-y-4 pb-20">
        {finalFields.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-xl p-12 text-center flex flex-col items-center justify-center min-h-[300px]">
            <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 mb-4">
              <Clipboard className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Your form is empty</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Click elements in the left toolbox panel to add fields to your form template.
            </p>
          </div>
        ) : (
          finalFields.map((field) => (
            <FieldCard
              key={field.id}
              field={field}
              isSelected={selectedFieldId === field.id}
              onSelect={() => onSelectField(field)}
              onDelete={(e) => {
                e.stopPropagation();
                onDeleteField(field.id);
              }}
              onDuplicate={(e) => {
                e.stopPropagation();
                onDuplicateField(field);
              }}
              onDragStart={(e) => handleDragStart(e, field.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, field.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};
export default FieldCanvas;
