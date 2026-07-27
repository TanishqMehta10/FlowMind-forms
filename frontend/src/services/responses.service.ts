import { axiosInstance } from '../lib/axios';

export interface ResponseAnswer {
  id: number;
  field_key: string;
  field_label: string | null;
  answer_value: string | null;
}

export interface ResponseData {
  id: number;
  form_id: number;
  submitted_at: string;
  ip_address: string | null;
  user_agent: string | null;
  status: string;
  answers: ResponseAnswer[];
}

export const responsesService = {
  getResponses: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sort?: string;
    from_date?: string;
    to_date?: string;
  }): Promise<{ items: ResponseData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get('/responses', { params });
    return response.data;
  },
  getResponse: async (id: number): Promise<ResponseData> => {
    const response = await axiosInstance.get(`/responses/${id}`);
    return response.data;
  },
  deleteResponse: async (id: number): Promise<any> => {
    const response = await axiosInstance.delete(`/responses/${id}`);
    return response.data;
  },
};
