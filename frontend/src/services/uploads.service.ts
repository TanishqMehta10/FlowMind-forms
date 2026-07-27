import { axiosInstance } from '../lib/axios';

export interface UploadResponse {
  id: number;
  filename: string;
  original_filename: string;
  mime_type: string;
  size: number;
  uploaded_by: number | null;
  created_at: string;
}

export const uploadsService = {
  uploadFile: async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post('/uploads', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
  downloadFileUrl: (id: number): string => {
    const baseURL = axiosInstance.defaults.baseURL || '';
    return `${baseURL}/uploads/${id}`;
  },
  deleteUpload: async (id: number): Promise<any> => {
    const response = await axiosInstance.delete(`/uploads/${id}`);
    return response.data;
  },
};
