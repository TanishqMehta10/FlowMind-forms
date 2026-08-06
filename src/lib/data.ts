import type { FormDoc, Submission, Task, FormField, CopilotSuggestion, WorkflowNode, WorkflowEdge } from '@/types';

export const uid = () => Math.random().toString(36).slice(2, 10);

/* Real workspace empty arrays — data is populated exclusively from Supabase Database */
export const forms: FormDoc[] = [];

export const submissions: Submission[] = [];

export const tasks: Task[] = [];

export const copilotSuggestions: CopilotSuggestion[] = [];

export const workflowNodes: WorkflowNode[] = [
  { id: 'n1', type: 'trigger', label: 'Form Submission Trigger', x: 250, y: 100, status: 'idle' },
  { id: 'n2', type: 'end', label: 'Workflow End', x: 250, y: 240, status: 'idle' },
];

export const workflowEdges: WorkflowEdge[] = [
  { id: 'e1', from: 'n1', to: 'n2', label: 'On Submit' },
];

export const promptTemplates = [
  { icon: '🎓', label: 'Student Project Submission', prompt: 'Create a Student Project Submission Form for a university capstone fair.' },
  { icon: '🏖️', label: 'Employee Leave Request', prompt: 'Generate an Employee Leave Request Form with manager approval routing.' },
  { icon: '💬', label: 'Customer Feedback Survey', prompt: 'Build a Customer Feedback Survey with NPS rating and sentiment capture.' },
  { icon: '🏢', label: 'Vendor Onboarding', prompt: 'Create a Vendor Onboarding Form collecting company details and tax documents.' },
  { icon: '🎉', label: 'Event Registration', prompt: 'Generate an Event Registration RSVP with session selection and dietary prefs.' },
  { icon: '🐞', label: 'Bug Report', prompt: 'Create an internal Bug Report Form with severity levels and repro steps.' },
];

const aiSteps = [
  'Understanding requirements…',
  'Analyzing business rules…',
  'Designing form structure…',
  'Optimizing validation…',
  'Generating final schema…',
];

export const aiGenerateSteps = aiSteps;

export function saveFormToLocalStorage(form: {
  id: string;
  title: string;
  description?: string;
  fields?: FormField[];
  share_slug?: string;
  emoji?: string;
  color?: string;
  status?: string;
  passwordProtected?: boolean;
}) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('flowmind_forms_store');
    const store = raw ? JSON.parse(raw) : {};
    const existing = store[form.id] || {};
    const updated = { ...existing, ...form };
    store[form.id] = updated;
    if (form.share_slug) {
      store[form.share_slug] = updated;
    }
    localStorage.setItem('flowmind_forms_store', JSON.stringify(store));
  } catch (err) {
    console.warn('LocalStorage form save error:', err);
  }
}

export function getFormFromLocalStorage(formIdOrSlug: string): FormDoc | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('flowmind_forms_store');
    if (!raw) return null;
    const store = JSON.parse(raw);
    const item = store[formIdOrSlug] || store[formIdOrSlug.replace('form-', '')];
    if (item) {
      return {
        id: item.id || formIdOrSlug,
        title: item.title || 'Public Form',
        description: item.description || '',
        status: item.status || 'published',
        fields: item.fields || [],
        submissions: item.submissions || 0,
        conversion: item.conversion || 0,
        updatedAt: item.updatedAt || 'Recently',
        category: item.category || 'General',
        emoji: item.emoji || '📝',
        color: item.color || 'royal',
        passwordProtected: !!item.passwordProtected,
      };
    }
  } catch (err) {
    console.warn('LocalStorage form get error:', err);
  }
  return null;
}
