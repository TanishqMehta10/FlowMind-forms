import { axiosInstance } from '../lib/axios';

export interface FieldOptionData {
  id: number;
  field_id: number;
  value: string;
  label: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const fieldOptionsService = {
  getOptions: async (fieldId: number): Promise<FieldOptionData[]> => {
    const response = await axiosInstance.get(`/fields/${fieldId}/options`);
    return response.data;
  },
  getOption: async (optionId: number): Promise<FieldOptionData> => {
    const response = await axiosInstance.get(`/field-options/${optionId}`);
    return response.data;
  },
  createOption: async (fieldId: number, data: { value: string; label: string; sort_order: number }): Promise<FieldOptionData> => {
    const response = await axiosInstance.post(`/fields/${fieldId}/options`, data);
    return response.data;
  },
  updateOption: async (optionId: number, data: { value: string; label: string; sort_order: number }): Promise<FieldOptionData> => {
    const response = await axiosInstance.put(`/field-options/${optionId}`, data);
    return response.data;
  },
  deleteOption: async (optionId: number): Promise<any> => {
    const response = await axiosInstance.delete(`/field-options/${optionId}`);
    return response.data;
  },
};
