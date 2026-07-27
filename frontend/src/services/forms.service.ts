import { axiosInstance } from '../lib/axios';

export interface FormData {
  id: number;
  title: string;
  description: string | null;
  slug: string | null;
  is_published: boolean;
  published_version_id: number | null;
  is_archived: boolean;
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface FormVersionData {
  id: number;
  form_id: number;
  version_number: number;
  is_published: boolean;
  created_at: string;
}

export const formsService = {
  getForms: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sort?: string;
    from_date?: string;
    to_date?: string;
  }): Promise<{ items: FormData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get('/forms/', { params });
    return response.data;
  },
  getForm: async (id: number): Promise<FormData> => {
    const response = await axiosInstance.get(`/forms/${id}`);
    return response.data;
  },
  createForm: async (data: { title: string; description?: string }): Promise<FormData> => {
    const response = await axiosInstance.post('/forms/', data);
    return response.data;
  },
  updateForm: async (id: number, data: { title: string; description?: string }): Promise<FormData> => {
    const response = await axiosInstance.put(`/forms/${id}`, data);
    return response.data;
  },
  deleteForm: async (id: number): Promise<any> => {
    const response = await axiosInstance.delete(`/forms/${id}`);
    return response.data;
  },
  archiveForm: async (id: number): Promise<FormData> => {
    const response = await axiosInstance.post(`/forms/${id}/archive`);
    return response.data;
  },
  restoreForm: async (id: number): Promise<FormData> => {
    const response = await axiosInstance.post(`/forms/${id}/restore`);
    return response.data;
  },
  getFormVersions: async (formId: number): Promise<FormVersionData[]> => {
    const response = await axiosInstance.get(`/form-versions/${formId}`);
    return response.data;
  },
  createFormVersion: async (formId: number, data: { version_number: number }): Promise<FormVersionData> => {
    const response = await axiosInstance.post(`/form-versions/${formId}`, data);
    return response.data;
  },
  publishForm: async (formId: number, versionId: number): Promise<any> => {
    const response = await axiosInstance.post(`/forms/${formId}/publish`, { version_id: versionId });
    return response.data;
  },
  unpublishForm: async (formId: number): Promise<any> => {
    const response = await axiosInstance.post(`/forms/${formId}/unpublish`);
    return response.data;
  },
};
