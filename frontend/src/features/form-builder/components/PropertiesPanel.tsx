import React, { useEffect, useState } from 'react';
import type { FieldData } from '../../../services/fields.service';
import { useBuilderStore } from '../../../store/useBuilderStore';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { OptionsEditor } from './OptionsEditor';
import { Settings } from 'lucide-react';

interface PropertiesPanelProps {
  onSaveField: (field: FieldData) => void;
  isSaving: boolean;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({ onSaveField, isSaving }) => {
  const { selectedField, draftField, updateDraftField } = useBuilderStore();
  const [localError, setLocalError] = useState<string | null>(null);

  // Synchronize error reset
  useEffect(() => {
    setLocalError(null);
  }, [selectedField]);

  if (!selectedField || !draftField) {
    return (
      <div className="w-80 bg-white border-l border-slate-200 h-full p-4 overflow-y-auto flex flex-col items-center justify-center text-center">
        <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 mb-3">
          <Settings className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-semibold text-slate-900">No field selected</h4>
        <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
          Select an element card on the canvas area to edit its attributes.
        </p>
      </div>
    );
  }

  const handleTextChange = (key: keyof FieldData, val: string) => {
    updateDraftField({ [key]: val });
  };

  const handleCheckboxChange = (key: keyof FieldData, val: boolean) => {
    updateDraftField({ [key]: val });
  };

  const handleSave = () => {
    if (!draftField.label.trim()) {
      setLocalError('Label is required');
      return;
    }
    setLocalError(null);
    onSaveField(draftField);
  };

  const showPlaceholder = !['divider', 'paragraph'].includes(draftField.field_type);
  const showDefaultValue = !['divider', 'paragraph', 'file'].includes(draftField.field_type);
  const showRequired = !['divider', 'paragraph'].includes(draftField.field_type);
  const isSelectionField = ['select', 'radio', 'checkbox'].includes(draftField.field_type);

  return (
    <div className="w-80 bg-white border-l border-slate-200 h-full p-4 overflow-y-auto flex flex-col justify-between text-left">
      <div className="space-y-4">
        {/* Header */}
        <div className="pb-2 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center">
            <Settings className="h-4 w-4 mr-1 text-slate-500" />
            Field Properties
          </h3>
          <p className="text-[10px] text-slate-500">Configure parameters for the selected element.</p>
        </div>

        {localError && (
          <div className="p-2 bg-rose-50 border border-rose-100 rounded text-xs text-rose-600 font-semibold">
            {localError}
          </div>
        )}

        {/* Label */}
        <Input
          label="Field Label"
          value={draftField.label}
          onChange={(e) => handleTextChange('label', e.target.value)}
          error={!draftField.label ? 'Label cannot be empty' : undefined}
        />

        {/* Field Key */}
        <Input
          label="API Field Key"
          value={draftField.field_key}
          onChange={(e) => handleTextChange('field_key', e.target.value)}
          title="Matches the backend field mapping key"
        />

        {/* Placeholder */}
        {showPlaceholder && (
          <Input
            label="Placeholder Text"
            value={draftField.placeholder || ''}
            onChange={(e) => handleTextChange('placeholder', e.target.value)}
          />
        )}

        {/* Default Value */}
        {showDefaultValue && (
          <Input
            label="Default Value"
            value={draftField.default_value || ''}
            onChange={(e) => handleTextChange('default_value', e.target.value)}
          />
        )}

        {/* Help Text */}
        <Input
          label="Help Text (Tooltip)"
          value={draftField.help_text || ''}
          onChange={(e) => handleTextChange('help_text', e.target.value)}
        />

        {/* Sort Order */}
        <div className="w-full text-left">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Sort Order Number
          </label>
          <input
            type="number"
            value={draftField.sort_order}
            onChange={(e) => updateDraftField({ sort_order: Number(e.target.value) })}
            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors"
          />
        </div>

        {/* Required Checkbox */}
        {showRequired && (
          <div className="flex items-center space-x-2 py-1">
            <input
              type="checkbox"
              id="is_required_chk"
              checked={draftField.is_required}
              onChange={(e) => handleCheckboxChange('is_required', e.target.checked)}
              className="h-4 w-4 border-slate-300 rounded text-slate-900 focus:ring-slate-900"
            />
            <label htmlFor="is_required_chk" className="text-sm font-medium text-slate-700 cursor-pointer">
              Mark as Required
            </label>
          </div>
        )}

        {/* Field Options Configuration Choices */}
        {isSelectionField && <OptionsEditor fieldId={draftField.id} />}
      </div>

      {/* Save Button */}
      <div className="pt-4 border-t border-slate-100 flex flex-col space-y-1">
        <Button className="w-full" onClick={handleSave} isLoading={isSaving}>
          Save Field Properties
        </Button>
      </div>
    </div>
  );
};
export default PropertiesPanel;
