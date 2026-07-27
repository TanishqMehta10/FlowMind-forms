import React from 'react';
import type { FieldData } from '../../../services/fields.service';
import { FieldPreview } from './FieldPreview';
import { DragHandle } from './DragHandle';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { Card, CardContent } from '../../../components/ui/card';
import { Trash2, Copy, AlertCircle } from 'lucide-react';

interface FieldCardProps {
  field: FieldData;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  // Drag and Drop handles
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

export const FieldCard: React.FC<FieldCardProps> = ({
  field,
  isSelected,
  onSelect,
  onDelete,
  onDuplicate,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  const { activeRuleReferences } = useBuilderStore();
  const isReferenced = activeRuleReferences.includes(field.id);

  return (
    <div
      id={`field-card-${field.id}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className="relative group w-full"
    >
      <Card
        onClick={onSelect}
        className={`transition-all relative text-left ${
          isSelected
            ? 'border-slate-900 ring-1 ring-slate-900 bg-slate-50/25'
            : isReferenced
            ? 'border-amber-500 ring-1 ring-amber-500 bg-amber-50/15 shadow-sm scale-[1.01]'
            : 'border-slate-200 hover:border-slate-350'
        }`}
      >
        <CardContent className="p-4 pl-10 pr-12 relative">
          {/* Left panel: Drag Handle */}
          <div className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <DragHandle />
          </div>

          {/* Validation Badges Preview */}
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {field.is_required && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-50 text-rose-600 border border-rose-100">
                <AlertCircle className="h-3 w-3 mr-0.5" />
                Required
              </span>
            )}
            {field.placeholder && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-500">
                Placeholder: "{field.placeholder}"
              </span>
            )}
            {field.default_value && (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-500">
                Default: "{field.default_value}"
              </span>
            )}
          </div>

          {/* Core field Preview rendering */}
          <FieldPreview field={field} />

          {/* Right Action floating card buttons */}
          <div className="absolute top-2.5 right-2.5 flex items-center space-x-1">
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-100 text-slate-500 uppercase tracking-wide">
              {field.field_type}
            </span>

            {isSelected && (
              <div className="flex items-center space-x-0.5 bg-white border border-slate-200 shadow-sm rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={onDuplicate}
                  className="p-1 rounded-md text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition-colors"
                  title="Duplicate Field"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="p-1 rounded-md text-slate-400 hover:bg-slate-50 hover:text-rose-600 transition-colors"
                  title="Delete Field"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
export default FieldCard;
