import { axiosInstance } from '../lib/axios';

export const exportService = {
  exportForms: async (format: 'csv' | 'excel' | 'pdf'): Promise<Blob> => {
    const response = await axiosInstance.get('/export/forms', {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },
  exportSubmissions: async (format: 'csv' | 'excel' | 'pdf', formId?: number): Promise<Blob> => {
    const response = await axiosInstance.get('/export/submissions', {
      params: { format, form_id: formId },
      responseType: 'blob',
    });
    return response.data;
  },
  exportWorkflows: async (format: 'csv' | 'excel' | 'pdf'): Promise<Blob> => {
    const response = await axiosInstance.get('/export/workflows', {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },
  triggerDownload: (blob: Blob, defaultFilename: string) => {
    const url = window.URL.createObjectURL(new Blob([blob]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', defaultFilename);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
  },
};
