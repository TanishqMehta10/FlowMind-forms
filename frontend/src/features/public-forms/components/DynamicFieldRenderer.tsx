import React, { useState } from 'react';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { PublicFormField } from '../../../services/public-forms.service';
import { ValidationMessage } from './ValidationMessage';
import { uploadsService } from '../../../services/uploads.service';

interface DynamicFieldRendererProps {
  field: PublicFormField;
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  disabled: boolean;
  required: boolean;
  setValue: any;
}

export const DynamicFieldRenderer: React.FC<DynamicFieldRendererProps> = ({
  field,
  register,
  errors,
  disabled,
  required,
  setValue,
}) => {
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const { field_key, label, field_type, placeholder, default_value, options } = field;
  const error = errors[field_key];
  const errorMessage = error?.message as string | undefined;

  const validationRules = {
    required: required ? `${label} is required` : false,
    validate: (val: any) => {
      if (field_type === 'number' && val !== undefined && val !== '') {
        return !isNaN(Number(val)) || 'Must be a valid number';
      }
      return true;
    },
  };

  const renderInput = () => {
    switch (field_type?.toLowerCase()) {
      case 'paragraph':
        return (
          <p className="text-xs text-slate-500 leading-relaxed italic bg-slate-50 p-3 rounded-lg border border-slate-100/50">
            {label}
          </p>
        );

      case 'divider':
        return <hr className="border-slate-200 my-4" />;

      case 'textarea':
        return (
          <textarea
            {...register(field_key, validationRules)}
            defaultValue={default_value || ''}
            placeholder={placeholder || ''}
            disabled={disabled}
            rows={4}
            className={`block w-full px-3.5 py-2.5 bg-white border rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors disabled:bg-slate-100 disabled:text-slate-400 ${
              error ? 'border-rose-450 focus:ring-rose-500 focus:border-rose-500' : 'border-slate-300'
            }`}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            step="any"
            {...register(field_key, validationRules)}
            defaultValue={default_value || ''}
            placeholder={placeholder || ''}
            disabled={disabled}
            className={`block w-full px-3.5 py-2.5 bg-white border rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors disabled:bg-slate-100 disabled:text-slate-400 ${
              error ? 'border-rose-450 focus:ring-rose-500 focus:border-rose-500' : 'border-slate-300'
            }`}
          />
        );

      case 'dropdown':
      case 'select':
        return (
          <select
            {...register(field_key, validationRules)}
            defaultValue={default_value || ''}
            disabled={disabled}
            className={`block w-full px-3.5 py-2.5 bg-white border rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors disabled:bg-slate-100 disabled:text-slate-400 ${
              error ? 'border-rose-450 focus:ring-rose-500 focus:border-rose-500' : 'border-slate-300'
            }`}
          >
            <option value="">{placeholder || 'Select an option...'}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="space-y-2 mt-1">
            {options.map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center space-x-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors cursor-pointer ${
                  disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : ''
                }`}
              >
                <input
                  type="radio"
                  value={opt.value}
                  disabled={disabled}
                  {...register(field_key, validationRules)}
                  className="h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
                />
                <span className="text-xs font-semibold text-slate-700">{opt.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-2 mt-1">
            {options.map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center space-x-3 p-3 bg-white border border-slate-200 rounded-xl hover:border-slate-300 transition-colors cursor-pointer ${
                  disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : ''
                }`}
              >
                <input
                  type="checkbox"
                  value={opt.value}
                  disabled={disabled}
                  {...register(field_key, validationRules)}
                  className="h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900 rounded"
                />
                <span className="text-xs font-semibold text-slate-700">{opt.label}</span>
              </label>
            ))}
          </div>
        );

      case 'file':
        return (
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <input
                type="file"
                disabled={disabled || uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  try {
                    const upload = await uploadsService.uploadFile(file);
                    setFileName(upload.original_filename);
                    setValue(field_key, JSON.stringify({
                      upload_id: upload.id,
                      filename: upload.filename,
                      original_filename: upload.original_filename,
                      url: uploadsService.downloadFileUrl(upload.id)
                    }));
                  } catch (err: any) {
                    console.error(err);
                  } finally {
                    setUploading(false);
                  }
                }}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 cursor-pointer disabled:opacity-50"
              />
              {uploading && (
                <span className="text-xs text-slate-500 animate-pulse">Uploading...</span>
              )}
            </div>
            {fileName && (
              <p className="text-xs text-slate-600 font-semibold bg-emerald-50 text-emerald-800 p-2 rounded-lg border border-emerald-100 inline-block">
                Uploaded: {fileName}
              </p>
            )}
            <input
              type="hidden"
              {...register(field_key, validationRules)}
            />
          </div>
        );

      default: // default is text
        return (
          <input
            type="text"
            {...register(field_key, validationRules)}
            defaultValue={default_value || ''}
            placeholder={placeholder || ''}
            disabled={disabled}
            className={`block w-full px-3.5 py-2.5 bg-white border rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900 transition-colors disabled:bg-slate-100 disabled:text-slate-400 ${
              error ? 'border-rose-450 focus:ring-rose-500 focus:border-rose-500' : 'border-slate-300'
            }`}
          />
        );
    }
  };

  const isValuelessField = ['paragraph', 'divider'].includes(field_type);

  return (
    <div className="space-y-1.5 w-full text-left">
      {!isValuelessField && (
        <label className="block text-xs font-bold text-slate-950 uppercase tracking-wide">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}

      {renderInput()}
      {!isValuelessField && <ValidationMessage message={errorMessage} />}
    </div>
  );
};
export default DynamicFieldRenderer;
