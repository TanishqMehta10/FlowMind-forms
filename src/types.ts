export type FieldType =
  | 'short-text'
  | 'long-text'
  | 'email'
  | 'phone'
  | 'number'
  | 'date'
  | 'time'
  | 'file'
  | 'checkbox'
  | 'radio'
  | 'dropdown'
  | 'multi-select'
  | 'signature'
  | 'rating'
  | 'address'
  | 'website'
  | 'currency'
  | 'otp'
  | 'section'
  | 'divider'
  | 'heading';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  description?: string;
  required: boolean;
  options?: string[];
  width: 'full' | 'half';
}

export interface FormDoc {
  id: string;
  share_slug?: string;
  title: string;
  description: string;
  status: 'draft' | 'published' | 'archived';
  fields: FormField[];
  submissions: number;
  conversion: number;
  updatedAt: string;
  created_at?: string;
  category: string;
  emoji: string;
  color: string;
  passwordProtected?: boolean;
  password?: string;
  expirationDate?: string;
  maxSubmissions?: number;
}

export interface Submission {
  id: string;
  formId: string;
  formTitle: string;
  respondent: string;
  email: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected' | 'review';
  priority: 'low' | 'medium' | 'high';
  data: Record<string, string>;
}

export interface Task {
  id: string;
  title: string;
  type: 'approval' | 'review' | 'action';
  form: string;
  form_id?: string;
  submission_id?: string;
  assignee: string;
  due: string;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'in-progress' | 'done';
  description?: string;
  created_at?: string;
}

export interface CopilotSuggestion {
  id: string;
  category: 'validation' | 'ux' | 'accessibility' | 'security' | 'workflow' | 'best-practice';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  fix: string;
  fieldId?: string;
}

export interface WorkflowNode {
  id: string;
  type: 'trigger' | 'approval' | 'email' | 'condition' | 'delay' | 'webhook' | 'notification' | 'decision' | 'parallel' | 'end';
  label: string;
  x: number;
  y: number;
  status: 'idle' | 'running' | 'done' | 'error';
}

export interface WorkflowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
}
