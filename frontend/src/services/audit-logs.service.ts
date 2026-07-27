import { axiosInstance } from '../lib/axios';

export interface AuditLogData {
  id: number;
  workflow_instance_id: number;
  workflow_step_id: number | null;
  task_id: number | null;
  actor_id: number | null;
  action: string;
  previous_status: string | null;
  new_status: string;
  log_metadata: Record<string, any> | null;
  created_at: string;
}

export const auditLogsService = {
  getAuditLogs: async (params?: {
    page?: number;
    limit?: number;
    actor_id?: number;
    action?: string;
    from_date?: string;
    to_date?: string;
    search?: string;
  }): Promise<{ items: AuditLogData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get('/audit-logs', { params });
    return response.data;
  },
  getAuditLogsByWorkflow: async (
    workflowId: number,
    params?: { page?: number; limit?: number }
  ): Promise<{ items: AuditLogData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get(`/audit-logs/${workflowId}`, { params });
    return response.data;
  },
  getAuditLogsBySubmission: async (
    submissionId: number,
    params?: { page?: number; limit?: number }
  ): Promise<{ items: AuditLogData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get(`/audit-logs/submission/${submissionId}`, { params });
    return response.data;
  },
};
