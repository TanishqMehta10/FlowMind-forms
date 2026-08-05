import type { FormField, WorkflowNode, WorkflowEdge } from '@/types';

const BACKEND_URL = typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '' : 'http://localhost:8000';

export async function generateFormWithAI(
  prompt: string,
  targetLanguage?: string
): Promise<{
  title: string;
  description: string;
  fields: FormField[];
  category?: string;
  emoji?: string;
  color?: string;
}> {
  const res = await fetch(`${BACKEND_URL}/api/generate-form`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, target_language: targetLanguage }),
  });
  if (!res.ok) {
    throw new Error('Failed to generate form with AI');
  }
  const data = await res.json();
  return {
    title: data.title || 'Generated Form',
    description: data.description || '',
    fields: data.fields || [],
    category: data.category || 'General',
    emoji: data.emoji || '📝',
    color: data.color || 'royal',
  };
}

export async function translateTextWithIndicTrans(
  text: string,
  targetLanguage: string,
  sourceLanguage: string = 'eng_Latn'
): Promise<string> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, target_language: targetLanguage, source_language: sourceLanguage }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.translated_text || text;
    }
  } catch (err) {
    console.warn('Translate API warning:', err);
  }
  return text;
}

export async function translateFormSchemaWithIndicTrans(
  title: string,
  description: string,
  fields: FormField[],
  targetLanguage: string,
  sourceLanguage: string = 'eng_Latn'
): Promise<{ title: string; description: string; fields: FormField[] }> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/forms/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        description,
        fields,
        target_language: targetLanguage,
        source_language: sourceLanguage,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        title: data.title || title,
        description: data.description || description,
        fields: data.fields || fields,
      };
    }
  } catch (err) {
    console.warn('Translate form API warning:', err);
  }
  return { title, description, fields };
}

export async function fetchQRCodeFromBackend(url: string): Promise<{
  pngDataUrl: string;
  svg: string;
} | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/qr-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        pngDataUrl: data.png_data_url,
        svg: data.svg,
      };
    }
  } catch (err) {
    console.warn('FastAPI QR service fallback:', err);
  }
  return null;
}

// Workflow Backend Integrations
export async function executeWorkflowOnBackend(
  formId: string,
  formTitle: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
  submissionData: Record<string, unknown>
): Promise<{
  executedNodes: string[];
  logs: Array<{ node_id: string; node_label: string; status: string; timestamp: string; details: string }>;
  status: string;
  completedAt: string;
}> {
  const mappedEdges = edges.map((e) => ({
    id: e.id,
    source: e.from,
    target: e.to,
    label: e.label,
  }));

  const res = await fetch(`${BACKEND_URL}/api/workflow/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      form_id: formId,
      form_title: formTitle,
      nodes,
      edges: mappedEdges,
      submission_data: submissionData,
    }),
  });
  if (!res.ok) {
    throw new Error('Failed to execute workflow');
  }
  const data = await res.json();
  return {
    executedNodes: data.executed_nodes || [],
    logs: data.logs || [],
    status: data.status || 'completed',
    completedAt: data.completed_at || '',
  };
}

export async function generateWorkflowWithAI(
  formTitle: string,
  formDescription: string,
  fields: FormField[]
): Promise<{ nodes: WorkflowNode[]; edges: WorkflowEdge[] } | null> {
  const res = await fetch(`${BACKEND_URL}/api/workflow/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      form_title: formTitle,
      form_description: formDescription,
      fields,
    }),
  });
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  return {
    nodes: data.nodes || [],
    edges: data.edges || [],
  };
}

// --- REST API WRAPPERS ---

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem('supabase.auth.token');
  const headers = new Headers(options.headers || {});
  
  if (token) {
    try {
      const parsed = JSON.parse(token);
      const accessToken = parsed.access_token || token;
      headers.set('Authorization', `Bearer ${accessToken}`);
    } catch {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }
  
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${BACKEND_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.detail || 'API request failed');
  }

  return res.json();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiSignUp = (data: any) => fetchApi('/api/auth/signup', { method: 'POST', body: JSON.stringify(data) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiSignIn = (data: any) => fetchApi('/api/auth/signin', { method: 'POST', body: JSON.stringify(data) });
export const apiGetMe = () => fetchApi('/api/auth/me', { method: 'GET' });
export const apiSendOTP = (email: string) => fetchApi('/api/auth/send-otp', { method: 'POST', body: JSON.stringify({ email }) });

// Forms
export const apiGetForms = (status?: string) => fetchApi(`/api/forms${status ? `?status=${status}` : ''}`, { method: 'GET' });
export const apiGetForm = (id: string) => fetchApi(`/api/forms/${id}`, { method: 'GET' });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiCreateForm = (data: any) => fetchApi('/api/forms', { method: 'POST', body: JSON.stringify(data) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiUpdateForm = (id: string, data: any) => fetchApi(`/api/forms/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const apiDeleteForm = (id: string) => fetchApi(`/api/forms/${id}`, { method: 'DELETE' });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiDuplicateForm = (data: any) => fetchApi('/api/forms/duplicate', { method: 'POST', body: JSON.stringify(data) });

// Form Fields
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiSaveFormFields = (id: string, fields: any[]) => fetchApi(`/api/forms/${id}/fields`, { method: 'PUT', body: JSON.stringify(fields) });

// Submissions
export const apiGetSubmissions = (formId?: string) => fetchApi(`/api/submissions${formId ? `?form_id=${formId}` : ''}`, { method: 'GET' });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiCreateSubmission = (data: any) => fetchApi('/api/submissions', { method: 'POST', body: JSON.stringify(data) });
export const apiUpdateSubmissionStatus = (id: string, status: string) => fetchApi(`/api/submissions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });

// Tasks
export const apiGetTasks = () => fetchApi('/api/tasks', { method: 'GET' });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiCreateTask = (data: any) => fetchApi('/api/tasks', { method: 'POST', body: JSON.stringify(data) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiUpdateTask = (id: string, data: any) => fetchApi(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) });

// Workflows
export const apiGetWorkflows = (formId?: string) => fetchApi(`/api/workflows${formId ? `?form_id=${formId}` : ''}`, { method: 'GET' });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const apiUpsertWorkflow = (data: any) => fetchApi('/api/workflows', { method: 'POST', body: JSON.stringify(data) });
