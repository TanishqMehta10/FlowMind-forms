import { axiosInstance } from '../lib/axios';

export interface FieldData {
  id: number;
  form_version_id: number;
  label: string;
  field_key: string;
  field_type: string;
  placeholder: string | null;
  default_value: string | null;
  help_text: string | null;
  sort_order: number;
  is_required: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const fieldsService = {
  getFields: async (versionId: number): Promise<FieldData[]> => {
    const response = await axiosInstance.get(`/form-versions/${versionId}/fields`);
    return response.data;
  },
  getField: async (fieldId: number): Promise<FieldData> => {
    const response = await axiosInstance.get(`/fields/${fieldId}`);
    return response.data;
  },
  createField: async (versionId: number, data: any): Promise<FieldData> => {
    const response = await axiosInstance.post(`/form-versions/${versionId}/fields`, data);
    return response.data;
  },
  updateField: async (fieldId: number, data: any): Promise<FieldData> => {
    const response = await axiosInstance.put(`/fields/${fieldId}`, data);
    return response.data;
  },
  deleteField: async (fieldId: number): Promise<any> => {
    const response = await axiosInstance.delete(`/fields/${fieldId}`);
    return response.data;
  },
};
