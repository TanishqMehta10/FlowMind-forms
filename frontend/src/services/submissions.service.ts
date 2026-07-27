import { axiosInstance } from '../lib/axios';

export interface SubmissionAnswer {
  field_key: string;
  field_label: string;
  field_type: string;
  answer_value: string | null;
  answer_json: any | null;
}

export interface SubmissionData {
  id: number;
  form_id: number;
  form_version_id: number;
  status: string;
  submitted_by: number | null;
  ip_address: string | null;
  user_agent: string | null;
  submitted_at: string;
  answers: SubmissionAnswer[];
}

export interface WorkflowInstanceData {
  id: number;
  workflow_definition_id: number;
  workflow_definition_version: number;
  submission_id: number;
  current_step_id: number | null;
  status: string;
  started_by: number | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export const submissionsService = {
  getSubmissions: async (
    formId: number,
    params?: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      sort?: string;
      from_date?: string;
      to_date?: string;
    }
  ): Promise<{ items: SubmissionData[]; total: number; page: number; limit: number }> => {
    const response = await axiosInstance.get(`/forms/${formId}/submissions`, { params });
    return response.data;
  },
  getSubmission: async (submissionId: number): Promise<SubmissionData> => {
    const response = await axiosInstance.get(`/submissions/${submissionId}`);
    return response.data;
  },
  getSubmissionWorkflow: async (submissionId: number): Promise<WorkflowInstanceData> => {
    const response = await axiosInstance.get(`/submissions/${submissionId}/workflow`);
    return response.data;
  },
  startWorkflow: async (submissionId: number, definitionId?: number | null): Promise<WorkflowInstanceData> => {
    const response = await axiosInstance.post(`/submissions/${submissionId}/start-workflow`, {
      workflow_definition_id: definitionId || null,
    });
    return response.data;
  },
};
export default submissionsService;
