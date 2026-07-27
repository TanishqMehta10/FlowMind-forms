import { axiosInstance } from '../lib/axios';

export interface AIFieldOption {
  label: string;
  value: string;
}

export interface AIField {
  label: string;
  field_key: string;
  field_type: string;
  is_required: boolean;
  placeholder?: string;
  default_value?: string;
  options?: AIFieldOption[];
  explanation?: string;
}

export interface AIConditionalRule {
  source_field_key: string;
  operator: string;
  comparison_value?: string;
  action_type: string;
  target_field_key: string;
}

export interface AIWorkflowStep {
  name: string;
  description?: string;
  step_type: string;
  assigned_to_role: string;
  sort_order: number;
  explanation?: string;
}

export interface AIWorkflow {
  name: string;
  description?: string;
  steps: AIWorkflowStep[];
}

export interface AIBlueprint {
  form_title: string;
  form_description?: string;
  fields: AIField[];
  rules: AIConditionalRule[];
  workflow?: AIWorkflow;
  ai_confidence: number;
}

export interface AIRecommendation {
  problem: string;
  reason: string;
  suggested_fix: string;
  expected_improvement: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  category?: string;
  industry_best_practice?: string;
  estimated_score_improvement?: number;
  field_to_add?: AIField;
  action_data?: any;
  field_label?: string;
  field_key?: string;
}

export interface AIScorecard {
  overall: number;
  validation: number;
  security: number;
  accessibility: number;
  ux: number;
  performance: number;
  compliance: number;
  business_completeness: number;
  workflow_quality: number;
  ux_quality: number;
}

export interface AIFormAnalysisResponse {
  id: number;
  form_id: number;
  scores: AIScorecard;
  recommendations: AIRecommendation[];
  created_at: string;
}

export interface AIDashboardData {
  ai_generations: number;
  analyzer_runs: number;
  average_form_quality: number;
  average_ai_confidence: number;
  voice_usage: number;
  text_usage: number;
  success_rate: number;
  most_common_recommendation: string;
  most_used_prompt_category: string;
}

export const flowmindService = {
  generateBlueprint: async (
    prompt: string,
    inputType: 'text' | 'voice' = 'text',
    transcript?: string
  ): Promise<{
    blueprint_id: number;
    provider: string;
    ai_confidence: number;
    generation_time_ms: number;
    blueprint: AIBlueprint;
  }> => {
    const response = await axiosInstance.post('/ai/copilot/generate-blueprint', {
      prompt,
      input_type: inputType,
      transcript,
    });
    return response.data;
  },

  commitBlueprint: async (
    blueprint: AIBlueprint,
    blueprintId?: number
  ): Promise<{
    success: boolean;
    form_id: number;
    workflow_id?: number;
    message: string;
  }> => {
    const response = await axiosInstance.post('/ai/copilot/commit-blueprint', {
      blueprint_id: blueprintId,
      blueprint,
    });
    return response.data;
  },

  analyzeForm: async (formId: number): Promise<AIFormAnalysisResponse> => {
    const response = await axiosInstance.post(`/ai/copilot/analyze-form/${formId}`);
    return response.data;
  },

  improveForm: async (
    formId: number,
    action: string
  ): Promise<AIBlueprint> => {
    const response = await axiosInstance.post(`/ai/copilot/improve-form/${formId}`, {
      action,
    });
    return response.data;
  },

  applyRecommendation: async (formId: number, fieldData: AIField): Promise<any> => {
    const response = await axiosInstance.post(`/ai/copilot/apply-recommendation/${formId}`, fieldData);
    return response.data;
  },

  getFormSnapshot: async (formId: number): Promise<any> => {
    const response = await axiosInstance.get(`/ai/copilot/form-snapshot/${formId}`);
    return response.data;
  },

  restoreFormSnapshot: async (formId: number, snapshot: any): Promise<any> => {
    const response = await axiosInstance.post(`/ai/copilot/restore-snapshot/${formId}`, snapshot);
    return response.data;
  },

  applyFix: async (formId: number, fixType: string, actionData: any): Promise<any> => {
    const response = await axiosInstance.post(`/ai/copilot/apply-fix/${formId}?fix_type=${fixType}`, actionData);
    return response.data;
  },

  getAIDashboard: async (): Promise<AIDashboardData> => {
    const response = await axiosInstance.get('/ai/copilot/dashboard');
    return response.data;
  },

  getPublishValidation: async (formId: number): Promise<{
    is_ready: boolean;
    readiness_score: number;
    critical_issues: AIRecommendation[];
    warnings: AIRecommendation[];
    recommendations: AIRecommendation[];
  }> => {
    const response = await axiosInstance.get(`/ai/copilot/publish-validate/${formId}`);
    return response.data;
  },
};
