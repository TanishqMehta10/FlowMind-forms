import { axiosInstance } from '../lib/axios';

export interface WorkflowTaskData {
  id: number;
  workflow_instance_id: number;
  workflow_step_id: number;
  assigned_to_user_id: number | null;
  assigned_to_role: string | null;
  assigned_by: number | null;
  claimed_by: number | null;
  status: string;
  due_at: string | null;
  completed_at: string | null;
  comments: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const tasksService = {
  getMyTasks: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sort?: string;
    from_date?: string;
    to_date?: string;
  }): Promise<{ items: WorkflowTaskData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get('/tasks/my', { params });
    return response.data;
  },
  getTask: async (taskId: number): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.get(`/workflow-tasks/${taskId}`);
    return response.data;
  },
  claimTask: async (taskId: number): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.post(`/workflow-tasks/${taskId}/claim`);
    return response.data;
  },
  approveTask: async (taskId: number, comments?: string | null): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.post(`/workflow-tasks/${taskId}/approve`, { comments });
    return response.data;
  },
  rejectTask: async (taskId: number, comments?: string | null): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.post(`/workflow-tasks/${taskId}/reject`, { comments });
    return response.data;
  },
  returnTask: async (taskId: number, comments?: string | null): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.post(`/workflow-tasks/${taskId}/return`, { comments });
    return response.data;
  },
  addComment: async (taskId: number, comment: string): Promise<WorkflowTaskData> => {
    const response = await axiosInstance.post(`/workflow-tasks/${taskId}/comment`, { comment });
    return response.data;
  },
};
export default tasksService;
