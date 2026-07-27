import React from 'react';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';
import type { PublicFormField } from '../../../services/public-forms.service';
import { DynamicFieldRenderer } from './DynamicFieldRenderer';

interface SectionRendererProps {
  fields: PublicFormField[];
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  disabledFields: Set<string>;
  requiredFields: Set<string>;
  setValue: any;
}

export const SectionRenderer: React.FC<SectionRendererProps> = ({
  fields,
  register,
  errors,
  disabledFields,
  requiredFields,
  setValue,
}) => {
  return (
    <div className="space-y-5">
      {fields.map((field) => (
        <DynamicFieldRenderer
          key={field.field_key}
          field={field}
          register={register}
          errors={errors}
          disabled={disabledFields.has(field.field_key)}
          required={requiredFields.has(field.field_key) || field.is_required}
          setValue={setValue}
        />
      ))}
    </div>
  );
};
export default SectionRenderer;
