import { axiosInstance } from '../lib/axios';

export interface WorkflowDefinitionData {
  id: number;
  form_id: number;
  version: number;
  name: string;
  description: string | null;
  is_active: boolean;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkflowStepData {
  id: number;
  workflow_definition_id: number;
  step_name: string;
  step_type: string;
  step_order: number;
  assignee_type: string;
  assigned_to_user: string | null;
  assigned_to_role: string | null;
  escalation_timeout: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const workflowsService = {
  getDefinitions: async (formId: number): Promise<WorkflowDefinitionData[]> => {
    const response = await axiosInstance.get(`/forms/${formId}/workflows`);
    return response.data.map((resWf: any) => ({
      ...resWf,
      version: resWf.version_number,
    }));
  },
  createDefinition: async (formId: number, data: { name: string; description?: string }): Promise<WorkflowDefinitionData> => {
    const response = await axiosInstance.post(`/forms/${formId}/workflows`, data);
    const resWf = response.data;
    return {
      ...resWf,
      version: resWf.version_number,
    };
  },
  getDefinition: async (workflowId: number): Promise<WorkflowDefinitionData> => {
    const response = await axiosInstance.get(`/workflows/${workflowId}`);
    const resWf = response.data;
    return {
      ...resWf,
      version: resWf.version_number,
    };
  },
  updateDefinition: async (workflowId: number, data: any): Promise<WorkflowDefinitionData> => {
    const response = await axiosInstance.put(`/workflows/${workflowId}`, data);
    const resWf = response.data;
    return {
      ...resWf,
      version: resWf.version_number,
    };
  },
  deleteDefinition: async (workflowId: number): Promise<any> => {
    const response = await axiosInstance.delete(`/workflows/${workflowId}`);
    return response.data;
  },
  setDefault: async (workflowId: number): Promise<WorkflowDefinitionData> => {
    const response = await axiosInstance.post(`/workflows/${workflowId}/set-default`);
    const resWf = response.data;
    return {
      ...resWf,
      version: resWf.version_number,
    };
  },
  // Workflow Steps
  getSteps: async (workflowId: number): Promise<WorkflowStepData[]> => {
    const response = await axiosInstance.get(`/workflows/${workflowId}/steps`);
    return response.data.map((resStep: any) => ({
      id: resStep.id,
      workflow_definition_id: resStep.workflow_definition_id,
      step_name: resStep.name,
      step_type: resStep.step_type,
      step_order: resStep.step_order,
      assignee_type: resStep.assignee_type,
      assigned_to_user: resStep.assigned_user_id ? String(resStep.assigned_user_id) : null,
      assigned_to_role: resStep.assigned_role,
      escalation_timeout: resStep.escalation_timeout_mins,
      is_active: resStep.is_active,
      created_at: resStep.created_at,
      updated_at: resStep.updated_at,
    }));
  },
  getStep: async (stepId: number): Promise<WorkflowStepData> => {
    const response = await axiosInstance.get(`/workflow-steps/${stepId}`);
    const resStep = response.data;
    return {
      id: resStep.id,
      workflow_definition_id: resStep.workflow_definition_id,
      step_name: resStep.name,
      step_type: resStep.step_type,
      step_order: resStep.step_order,
      assignee_type: resStep.assignee_type,
      assigned_to_user: resStep.assigned_user_id ? String(resStep.assigned_user_id) : null,
      assigned_to_role: resStep.assigned_role,
      escalation_timeout: resStep.escalation_timeout_mins,
      is_active: resStep.is_active,
      created_at: resStep.created_at,
      updated_at: resStep.updated_at,
    };
  },
  createStep: async (workflowId: number, data: any): Promise<WorkflowStepData> => {
    const backendPayload = {
      name: data.step_name,
      step_order: data.step_order,
      step_type: data.step_type,
      assignee_type: data.assignee_type,
      assigned_user_id: data.assigned_to_user ? Number(data.assigned_to_user) : null,
      assigned_role: data.assigned_to_role || null,
      escalation_timeout_mins: data.escalation_timeout || null,
    };
    const response = await axiosInstance.post(`/workflows/${workflowId}/steps`, backendPayload);
    const resStep = response.data;
    return {
      id: resStep.id,
      workflow_definition_id: resStep.workflow_definition_id,
      step_name: resStep.name,
      step_type: resStep.step_type,
      step_order: resStep.step_order,
      assignee_type: resStep.assignee_type,
      assigned_to_user: resStep.assigned_user_id ? String(resStep.assigned_user_id) : null,
      assigned_to_role: resStep.assigned_role,
      escalation_timeout: resStep.escalation_timeout_mins,
      is_active: resStep.is_active,
      created_at: resStep.created_at,
      updated_at: resStep.updated_at,
    };
  },
  updateStep: async (stepId: number, data: any): Promise<WorkflowStepData> => {
    const backendPayload = {
      name: data.step_name,
      step_order: data.step_order,
      step_type: data.step_type,
      assignee_type: data.assignee_type,
      assigned_user_id: data.assigned_to_user ? Number(data.assigned_to_user) : null,
      assigned_role: data.assigned_to_role || null,
      escalation_timeout_mins: data.escalation_timeout || null,
      is_active: data.is_active,
    };
    const response = await axiosInstance.put(`/workflow-steps/${stepId}`, backendPayload);
    const resStep = response.data;
    return {
      id: resStep.id,
      workflow_definition_id: resStep.workflow_definition_id,
      step_name: resStep.name,
      step_type: resStep.step_type,
      step_order: resStep.step_order,
      assignee_type: resStep.assignee_type,
      assigned_to_user: resStep.assigned_user_id ? String(resStep.assigned_user_id) : null,
      assigned_to_role: resStep.assigned_role,
      escalation_timeout: resStep.escalation_timeout_mins,
      is_active: resStep.is_active,
      created_at: resStep.created_at,
      updated_at: resStep.updated_at,
    };
  },
  deleteStep: async (stepId: number): Promise<any> => {
    const response = await axiosInstance.delete(`/workflow-steps/${stepId}`);
    return response.data;
  },
  getWorkflowInstance: async (instanceId: number): Promise<any> => {
    const response = await axiosInstance.get(`/workflow-instances/${instanceId}`);
    return response.data;
  },
};
