import { axiosInstance } from '../lib/axios';

export interface ConditionalRuleData {
  id: number;
  form_version_id: number;
  source_field_id: number;
  operator: string;
  comparison_value: string | null;
  target_field_id: number;
  action_type: string;
  execution_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const conditionalRulesService = {
  getRules: async (versionId: number): Promise<ConditionalRuleData[]> => {
    const response = await axiosInstance.get(`/form-versions/${versionId}/conditional-rules`);
    return response.data;
  },
  getRule: async (ruleId: number): Promise<ConditionalRuleData> => {
    const response = await axiosInstance.get(`/conditional-rules/${ruleId}`);
    return response.data;
  },
  createRule: async (versionId: number, data: any): Promise<ConditionalRuleData> => {
    const response = await axiosInstance.post(`/form-versions/${versionId}/conditional-rules`, data);
    return response.data;
  },
  updateRule: async (ruleId: number, data: any): Promise<ConditionalRuleData> => {
    const response = await axiosInstance.put(`/conditional-rules/${ruleId}`, data);
    return response.data;
  },
  deleteRule: async (ruleId: number): Promise<any> => {
    const response = await axiosInstance.delete(`/conditional-rules/${ruleId}`);
    return response.data;
  },
};
