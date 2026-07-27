import { axiosInstance } from '../lib/axios';

export interface DashboardSummaryData {
  total_active_workflows: number;
  total_completed_workflows: number;
  total_rejected_workflows: number;
  total_returned_workflows: number;
  total_pending_tasks: number;
  total_claimed_tasks: number;
  total_completed_tasks: number;
  my_assigned_tasks_count: number;
}

export interface RecentSubmissionData {
  id: number;
  form_title: string;
  submitted_at: string;
  status: string;
}

export interface RecentActivityData {
  id: number;
  workflow_instance_id: number;
  action: string;
  actor_name: string | null;
  new_status: string;
  created_at: string;
  comments: string | null;
}

export const dashboardService = {
  getSummary: async (): Promise<DashboardSummaryData> => {
    const response = await axiosInstance.get('/dashboard');
    return response.data;
  },
  getMyTasks: async (): Promise<any[]> => {
    const response = await axiosInstance.get('/dashboard/my-tasks');
    return response.data;
  },
  getWorkflowSummary: async (): Promise<Record<string, number>> => {
    const response = await axiosInstance.get('/dashboard/workflow-summary');
    return response.data;
  },
  getRecentSubmissions: async (): Promise<RecentSubmissionData[]> => {
    const response = await axiosInstance.get('/dashboard/recent-submissions');
    return response.data;
  },
  getRecentActivity: async (): Promise<RecentActivityData[]> => {
    const response = await axiosInstance.get('/dashboard/recent-activity');
    return response.data;
  },
};
