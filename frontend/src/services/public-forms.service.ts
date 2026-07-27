import { axiosInstance } from '../lib/axios';

export interface PublicFormOption {
  label: string;
  value: string;
  sort_order: number;
}

export interface PublicFormField {
  label: string;
  field_key: string;
  field_type: string;
  placeholder: string | null;
  default_value: string | null;
  is_required: boolean;
  sort_order: number;
  options: PublicFormOption[];
}

export interface PublicFormRule {
  source_field_key: string;
  target_field_key: string;
  operator: string;
  comparison_value: string | null;
  action_type: string;
  execution_order: number;
  is_active: boolean;
}

export interface PublicFormVersion {
  version_number: number;
  fields: PublicFormField[];
  rules: PublicFormRule[];
}

export interface PublicForm {
  title: string;
  description: string | null;
  slug: string;
  published_version: PublicFormVersion;
}

export const publicFormsService = {
  getPublicForm: async (slug: string): Promise<PublicForm> => {
    const response = await axiosInstance.get(`/public/forms/${slug}`);
    return response.data;
  },
  submitPublicForm: async (slug: string, answers: Record<string, any>): Promise<any> => {
    const response = await axiosInstance.post(`/public/forms/${slug}/submit`, { answers });
    return response.data;
  },
};
export default publicFormsService;
