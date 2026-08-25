import type { FormDoc, Submission, Task, FormField, CopilotSuggestion, WorkflowNode, WorkflowEdge } from '@/types';

export const uid = () => Math.random().toString(36).slice(2, 10);

/* Real workspace empty arrays — data is populated from Supabase Database & LocalStorage */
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

export function getCurrentUserIdentifier(): string {
  if (typeof window === 'undefined') return 'user_default';
  try {
    const rawSession = localStorage.getItem('supabase.auth.token');
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      if (parsed?.user?.email) return parsed.user.email.toLowerCase().trim();
      if (parsed?.user?.id) return parsed.user.id.toLowerCase().trim();
    }
  } catch {}
  return 'user_default';
}

export function formatDateRealtime(isoOrDate?: string): string {
  if (!isoOrDate) {
    const now = new Date();
    return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  if (
    typeof isoOrDate === 'string' &&
    (isoOrDate.includes('Jan') ||
      isoOrDate.includes('Feb') ||
      isoOrDate.includes('Mar') ||
      isoOrDate.includes('Apr') ||
      isoOrDate.includes('May') ||
      isoOrDate.includes('Jun') ||
      isoOrDate.includes('Jul') ||
      isoOrDate.includes('Aug') ||
      isoOrDate.includes('Sep') ||
      isoOrDate.includes('Oct') ||
      isoOrDate.includes('Nov') ||
      isoOrDate.includes('Dec'))
  ) {
    return isoOrDate;
  }
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) {
    const now = new Date();
    return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function saveFormToLocalStorage(form: {
  id: string;
  title: string;
  description?: string;
  fields?: FormField[];
  share_slug?: string;
  emoji?: string;
  color?: string;
  status?: string;
  category?: string;
  passwordProtected?: boolean;
  created_at?: string;
  createdAt?: string;
  updatedAt?: string;
}) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('flowmind_forms_store');
    const store = raw ? JSON.parse(raw) : {};
    const existing = store[form.id] || {};
    const createdTimestamp = existing.created_at || existing.createdAt || form.created_at || form.createdAt || new Date().toISOString();
    const updated = {
      ...existing,
      ...form,
      created_at: createdTimestamp,
      createdAt: createdTimestamp,
      updatedAt: formatDateRealtime(createdTimestamp),
      fields: form.fields ?? existing.fields ?? [],
    };
    
    store[form.id] = updated;
    if (form.share_slug) {
      store[form.share_slug] = updated;
    }
    if (!form.id.startsWith('form-')) {
      store[`form-${form.id}`] = updated;
    }

    localStorage.setItem('flowmind_forms_store', JSON.stringify(store));

    // Update master list of user forms
    const rawList = localStorage.getItem('flowmind_user_forms_list');
    const list: any[] = rawList ? JSON.parse(rawList) : [];
    const idx = list.findIndex((f: any) => f.id === form.id || f.share_slug === form.id || (form.share_slug && f.share_slug === form.share_slug));
    if (idx >= 0) {
      const existingInList = list[idx];
      const listCreated = existingInList.created_at || existingInList.createdAt || createdTimestamp;
      list[idx] = { ...existingInList, ...updated, created_at: listCreated, createdAt: listCreated, updatedAt: formatDateRealtime(listCreated) };
    } else {
      list.unshift(updated);
    }
    localStorage.setItem('flowmind_user_forms_list', JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage form save error:', err);
  }
}

export function getAllUserFormsFromLocalStorage(): FormDoc[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawList = localStorage.getItem('flowmind_user_forms_list');
    if (rawList) {
      const list = JSON.parse(rawList);
      if (Array.isArray(list)) {
        return list.map((item: any) => {
          const creationDate = item.created_at || item.createdAt || item.updated_at || item.updatedAt;
          return {
            id: item.id,
            title: item.title || 'Untitled Form',
            description: item.description || '',
            status: item.status || 'draft',
            fields: item.fields || [],
            submissions: item.submissions || 0,
            conversion: item.conversion || 0,
            created_at: creationDate,
            updatedAt: formatDateRealtime(creationDate),
            category: item.category || 'General',
            emoji: item.emoji || '📝',
            color: item.color || 'royal',
            passwordProtected: !!item.passwordProtected,
          };
        });
      }
    }
  } catch (err) {
    console.warn('LocalStorage form list read error:', err);
  }
  return [];
}

export function deleteFormFromLocalStorage(formIdOrSlug: string) {
  if (typeof window === 'undefined') return;
  try {
    const rawList = localStorage.getItem('flowmind_user_forms_list');
    if (rawList) {
      const list: any[] = JSON.parse(rawList);
      const filtered = list.filter((f) => f.id !== formIdOrSlug && f.share_slug !== formIdOrSlug && f.id !== `form-${formIdOrSlug}`);
      localStorage.setItem('flowmind_user_forms_list', JSON.stringify(filtered));
    }

    const rawStore = localStorage.getItem('flowmind_forms_store');
    if (rawStore) {
      const store = JSON.parse(rawStore);
      delete store[formIdOrSlug];
      delete store[`form-${formIdOrSlug}`];
      Object.keys(store).forEach((key) => {
        if (store[key]?.id === formIdOrSlug || store[key]?.share_slug === formIdOrSlug) {
          delete store[key];
        }
      });
      localStorage.setItem('flowmind_forms_store', JSON.stringify(store));
    }
  } catch (err) {
    console.warn('LocalStorage form delete error:', err);
  }
}

export function getFormFromLocalStorage(formIdOrSlug: string): FormDoc | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('flowmind_forms_store');
    if (raw) {
      const store = JSON.parse(raw);
      const targetKey = Object.keys(store).find(
        (key) => key === formIdOrSlug || key === `form-${formIdOrSlug}` || store[key]?.id === formIdOrSlug || store[key]?.share_slug === formIdOrSlug
      );
      const item = targetKey ? store[targetKey] : null;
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
    }

    const list = getAllUserFormsFromLocalStorage();
    const found = list.find((f) => f.id === formIdOrSlug || f.id.replace('form-', '') === formIdOrSlug || (f as any).share_slug === formIdOrSlug);
    if (found) return found;
  } catch (err) {
    console.warn('LocalStorage form get error:', err);
  }
  return null;
}

export function saveSubmissionToLocalStorage(sub: {
  id?: string;
  form_id: string;
  respondent: string;
  email: string;
  status?: string;
  priority?: string;
  data: Record<string, string>;
}) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('flowmind_submissions_list');
    const list: any[] = raw ? JSON.parse(raw) : [];
    const newSub = {
      id: sub.id || `sub_${Math.random().toString(36).slice(2, 10)}`,
      form_id: sub.form_id,
      respondent: sub.respondent,
      email: sub.email,
      status: sub.status || 'pending',
      priority: sub.priority || 'medium',
      data: sub.data,
      created_at: new Date().toISOString(),
    };
    list.unshift(newSub);
    localStorage.setItem('flowmind_submissions_list', JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage submission save error:', err);
  }
}

export function getSubmissionsFromLocalStorage(): any[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('flowmind_submissions_list');
    if (raw) return JSON.parse(raw);
  } catch (err) {
    console.warn('LocalStorage submission read error:', err);
  }
  return [];
}

export function updateSubmissionInLocalStorage(id: string, status: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('flowmind_submissions_list');
    if (!raw) return;
    const list: any[] = JSON.parse(raw);
    const idx = list.findIndex((s) => s.id === id);
    if (idx >= 0) {
      list[idx].status = status;
      localStorage.setItem('flowmind_submissions_list', JSON.stringify(list));
    }
  } catch (err) {
    console.warn('LocalStorage submission update error:', err);
  }
}

export function getTasksFromLocalStorage(): any[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('flowmind_tasks_list');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('LocalStorage tasks read error:', err);
  }

  const initialTasks = [
    {
      id: 'task-101',
      title: 'Review Student Submissions',
      type: 'review',
      form: 'Student Registration Form',
      assignee: 'Tanishq Mehta',
      due: 'Today',
      priority: 'high',
      status: 'todo',
      description: 'Review incoming student registration entries and verify division choices and course options.',
      created_at: new Date().toISOString(),
    },
    {
      id: 'task-102',
      title: 'Approve Payment Receipts',
      type: 'approval',
      form: 'Course Fee Payment Form',
      assignee: 'FlowMind Team',
      due: 'Tomorrow',
      priority: 'medium',
      status: 'todo',
      description: 'Check transaction details and issue confirmation receipts for approved payments.',
      created_at: new Date().toISOString(),
    },
  ];

  try {
    localStorage.setItem('flowmind_tasks_list', JSON.stringify(initialTasks));
  } catch {}

  return initialTasks;
}

export function saveTaskToLocalStorage(task: any) {
  if (typeof window === 'undefined') return;
  try {
    const list = getTasksFromLocalStorage();
    const newTask = {
      id: task.id || `task-${Math.random().toString(36).slice(2, 8)}`,
      title: task.title || 'Untitled Task',
      type: task.type || 'action',
      form: task.form || 'General Form',
      form_id: task.form_id || '',
      submission_id: task.submission_id || '',
      assignee: task.assignee || 'You',
      due: task.due || 'Today',
      priority: task.priority || 'medium',
      status: task.status || 'todo',
      description: task.description || '',
      created_at: new Date().toISOString(),
    };
    list.unshift(newTask);
    localStorage.setItem('flowmind_tasks_list', JSON.stringify(list));
    return newTask;
  } catch (err) {
    console.warn('LocalStorage task save error:', err);
  }
}

export function updateTaskInLocalStorage(id: string, patch: Record<string, any>) {
  if (typeof window === 'undefined') return;
  try {
    const list = getTasksFromLocalStorage();
    const idx = list.findIndex((t: any) => t.id === id);
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...patch };
      localStorage.setItem('flowmind_tasks_list', JSON.stringify(list));
    }
  } catch (err) {
    console.warn('LocalStorage task update error:', err);
  }
}

export function deleteTaskFromLocalStorage(id: string) {
  if (typeof window === 'undefined') return;
  try {
    const list = getTasksFromLocalStorage();
    const filtered = list.filter((t: any) => t.id !== id);
    localStorage.setItem('flowmind_tasks_list', JSON.stringify(filtered));
  } catch (err) {
    console.warn('LocalStorage task delete error:', err);
  }
}
