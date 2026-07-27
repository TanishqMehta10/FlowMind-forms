import { axiosInstance } from '../lib/axios';

export interface DashboardAnalyticsData {
  total_forms: number;
  published_forms: number;
  archived_forms: number;
  total_submissions: number;
  pending_tasks: number;
  completed_tasks: number;
  rejected_tasks: number;
  returned_tasks: number;
  completion_rate: number;
  approval_rate: number;
  avg_completion_time_seconds: number;
  avg_approval_time_seconds: number;
  top_forms: Array<{ id: number; title: string; submission_count: number }>;
  daily_trends: Array<{ date: string; count: number }>;
  weekly_trends: Array<{ date: string; count: number }>;
  monthly_trends: Array<{ date: string; count: number }>;
}

export interface FormAnalyticsData {
  form_id: number;
  title: string;
  published_status: string;
  total_submissions: number;
  completion_rate: number;
  average_completion_time_seconds: number;
  pending_workflows: number;
  completed_workflows: number;
  workflow_statistics: {
    completed: number;
    rejected: number;
    total: number;
  };
}

export const analyticsService = {
  getDashboardAnalytics: async (): Promise<DashboardAnalyticsData> => {
    const response = await axiosInstance.get('/analytics/dashboard');
    return response.data;
  },
  getFormAnalytics: async (formId: number): Promise<FormAnalyticsData> => {
    const response = await axiosInstance.get(`/analytics/forms/${formId}`);
    return response.data;
  },
  getTrends: async (): Promise<any> => {
    const response = await axiosInstance.get('/analytics/trend');
    return response.data;
  },
};
