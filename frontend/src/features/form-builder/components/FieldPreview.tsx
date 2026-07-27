import React from 'react';
import type { FieldData } from '../../../services/fields.service';

interface FieldPreviewProps {
  field: FieldData;
}

export const FieldPreview: React.FC<FieldPreviewProps> = ({ field }) => {
  const { label, field_type, placeholder, help_text, is_required } = field;

  const renderInput = () => {
    switch (field_type) {
      case 'textarea':
        return (
          <textarea
            readOnly
            placeholder={placeholder || 'Long answer text...'}
            rows={2}
            className="block w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-400 cursor-not-allowed focus:outline-none"
          />
        );
      case 'select':
        return (
          <select
            disabled
            className="block w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-400 cursor-not-allowed focus:outline-none"
          >
            <option>{placeholder || 'Select an option...'}</option>
          </select>
        );
      case 'radio':
        return (
          <div className="space-y-2">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center space-x-2">
                <input type="radio" disabled className="h-4 w-4 border-slate-300 text-slate-400 cursor-not-allowed" />
                <span className="text-xs text-slate-400">Choice Option {n}</span>
              </div>
            ))}
          </div>
        );
      case 'checkbox':
        return (
          <div className="space-y-2">
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center space-x-2">
                <input type="checkbox" disabled className="h-4 w-4 border-slate-300 rounded text-slate-400 cursor-not-allowed" />
                <span className="text-xs text-slate-400">Checkbox Choice {n}</span>
              </div>
            ))}
          </div>
        );
      case 'file':
        return (
          <div className="border border-dashed border-slate-200 rounded-lg p-4 bg-slate-50 text-center text-xs text-slate-400 cursor-not-allowed">
            Upload file (Limit 10MB)
          </div>
        );
      case 'paragraph':
        return (
          <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-100 italic">
            {help_text || 'Informative paragraph block text.'}
          </p>
        );
      case 'divider':
        return <hr className="border-slate-200 my-2" />;
      default:
        return (
          <input
            type={field_type === 'date' ? 'date' : field_type === 'number' ? 'number' : 'text'}
            readOnly
            placeholder={placeholder || `Enter ${label.toLowerCase()}...`}
            className="block w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-400 cursor-not-allowed focus:outline-none"
          />
        );
    }
  };

  if (field_type === 'divider') {
    return <div className="py-2">{renderInput()}</div>;
  }

  return (
    <div className="space-y-1.5 text-left w-full">
      {field_type !== 'paragraph' && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            {label}
            {is_required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
          {help_text && <span className="text-[10px] text-slate-400 italic">{help_text}</span>}
        </div>
      )}
      {renderInput()}
    </div>
  );
};
export default FieldPreview;
