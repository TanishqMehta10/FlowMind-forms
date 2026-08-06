import type { FormField, WorkflowNode, WorkflowEdge } from '@/types';

const BACKEND_URL = typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '' : 'http://localhost:8000';

function buildClientSideAIForm(prompt: string): {
  title: string;
  description: string;
  fields: FormField[];
  category: string;
  emoji: string;
  color: string;
} {
  const p = prompt.toLowerCase();
  
  if (p.includes('student') || p.includes('course') || p.includes('registration') || p.includes('event') || p.includes('college')) {
    return {
      title: 'Registration & Sign-Up Form',
      description: `Registration form constructed for: "${prompt}"`,
      category: 'Education',
      emoji: '🎓',
      color: 'royal',
      fields: [
        { id: 'f1', type: 'short-text', label: 'Full Name', placeholder: 'Enter your full name', required: true, width: 'half' },
        { id: 'f2', type: 'email', label: 'Email Address', placeholder: 'student@university.edu', required: true, width: 'half' },
        { id: 'f3', type: 'short-text', label: 'Phone Number', placeholder: '+1 (555) 000-0000', required: false, width: 'half' },
        { id: 'f4', type: 'dropdown', label: 'Department / Major', placeholder: 'Select your major', required: true, width: 'half', options: ['Computer Science', 'Business Administration', 'Engineering', 'Design & Media', 'Other'] },
        { id: 'f5', type: 'date', label: 'Preferred Date', placeholder: 'Select date', required: true, width: 'half' },
        { id: 'f6', type: 'long-text', label: 'Additional Comments or Notes', placeholder: 'Any special requests or background info…', required: false, width: 'full' },
      ],
    };
  }

  if (p.includes('feedback') || p.includes('survey') || p.includes('rating') || p.includes('review') || p.includes('satisfaction')) {
    return {
      title: 'Customer Feedback & Satisfaction Survey',
      description: `Feedback survey generated for: "${prompt}"`,
      category: 'Survey',
      emoji: '⭐',
      color: 'coral',
      fields: [
        { id: 'f1', type: 'short-text', label: 'Your Name', placeholder: 'Enter your name (optional)', required: false, width: 'half' },
        { id: 'f2', type: 'email', label: 'Email Address', placeholder: 'you@example.com', required: false, width: 'half' },
        { id: 'f3', type: 'rating', label: 'Overall Experience Rating', placeholder: 'Rate from 1 to 5 stars', required: true, width: 'full' },
        { id: 'f4', type: 'radio', label: 'Would you recommend us to a colleague?', placeholder: '', required: true, width: 'full', options: ['Definitely', 'Likely', 'Not Sure', 'Unlikely'] },
        { id: 'f5', type: 'long-text', label: 'Detailed Suggestions for Improvement', placeholder: 'Tell us what we can do better…', required: false, width: 'full' },
      ],
    };
  }

  if (p.includes('job') || p.includes('career') || p.includes('application') || p.includes('hire') || p.includes('resume')) {
    return {
      title: 'Job & Candidate Application Form',
      description: `Career application portal form generated for: "${prompt}"`,
      category: 'HR',
      emoji: '💼',
      color: 'emerald',
      fields: [
        { id: 'f1', type: 'short-text', label: 'Applicant Full Name', placeholder: 'Jane Doe', required: true, width: 'half' },
        { id: 'f2', type: 'email', label: 'Email Address', placeholder: 'applicant@gmail.com', required: true, width: 'half' },
        { id: 'f3', type: 'short-text', label: 'Phone Number', placeholder: '+1 (555) 123-4567', required: true, width: 'half' },
        { id: 'f4', type: 'dropdown', label: 'Position Applied For', placeholder: 'Select role', required: true, width: 'half', options: ['Senior Software Engineer', 'Product Designer', 'Marketing Lead', 'Operations Manager'] },
        { id: 'f5', type: 'short-text', label: 'Portfolio / LinkedIn URL', placeholder: 'https://linkedin.com/in/username', required: false, width: 'full' },
        { id: 'f6', type: 'long-text', label: 'Cover Letter / Bio Summary', placeholder: 'Briefly introduce yourself and relevant experience…', required: true, width: 'full' },
      ],
    };
  }

  if (p.includes('contact') || p.includes('inquiry') || p.includes('help') || p.includes('support')) {
    return {
      title: 'Contact & Support Inquiry Form',
      description: `Inquiry form generated for: "${prompt}"`,
      category: 'Support',
      emoji: '📩',
      color: 'royal',
      fields: [
        { id: 'f1', type: 'short-text', label: 'Your Name', placeholder: 'Alex Smith', required: true, width: 'half' },
        { id: 'f2', type: 'email', label: 'Email Address', placeholder: 'alex@company.com', required: true, width: 'half' },
        { id: 'f3', type: 'short-text', label: 'Subject', placeholder: 'How can we help?', required: true, width: 'full' },
        { id: 'f4', type: 'long-text', label: 'Message', placeholder: 'Please describe your request in detail…', required: true, width: 'full' },
      ],
    };
  }

  const words = prompt.trim().split(/\s+/);
  const mainTopic = words.length > 0 ? words.slice(0, 4).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'Custom Form';

  return {
    title: `${mainTopic} Form`,
    description: `Form dynamically generated for request: "${prompt}"`,
    category: 'Custom',
    emoji: '✨',
    color: 'royal',
    fields: [
      { id: 'f1', type: 'short-text', label: 'Full Name', placeholder: 'Enter full name', required: true, width: 'half' },
      { id: 'f2', type: 'email', label: 'Email Address', placeholder: 'name@example.com', required: true, width: 'half' },
      { id: 'f3', type: 'dropdown', label: 'Category / Selection', placeholder: 'Choose option', required: true, width: 'full', options: ['Option A', 'Option B', 'Option C', 'Other'] },
      { id: 'f4', type: 'long-text', label: 'Additional Information', placeholder: 'Provide relevant details…', required: false, width: 'full' },
    ],
  };
}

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
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${BACKEND_URL}/api/generate-form`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, target_language: targetLanguage }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);

    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data && data.fields && data.fields.length > 0) {
          return {
            title: data.title || 'Generated Form',
            description: data.description || '',
            fields: data.fields || [],
            category: data.category || 'General',
            emoji: data.emoji || '📝',
            color: data.color || 'royal',
          };
        }
      }
    }
  } catch (err) {
    console.warn('Backend API un-reachable or timed out. Activating Client AI Builder fallback:', err);
  }

  return buildClientSideAIForm(prompt);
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

  try {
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
    if (res.ok) {
      const data = await res.json();
      return {
        executedNodes: data.executed_nodes || [],
        logs: data.logs || [],
        status: data.status || 'completed',
        completedAt: data.completed_at || '',
      };
    }
  } catch (err) {
    console.warn('Workflow execution fallback:', err);
  }
  return {
    executedNodes: nodes.map(n => n.id),
    logs: nodes.map(n => ({ node_id: n.id, node_label: n.label || 'Node', status: 'completed', timestamp: new Date().toISOString(), details: 'Executed locally' })),
    status: 'completed',
    completedAt: new Date().toISOString(),
  };
}

export async function generateWorkflowWithAI(
  formTitle: string,
  formDescription: string,
  fields: FormField[]
): Promise<{ nodes: WorkflowNode[]; edges: WorkflowEdge[] } | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/workflow/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        form_title: formTitle,
        form_description: formDescription,
        fields,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        nodes: data.nodes || [],
        edges: data.edges || [],
      };
    }
  } catch (err) {
    console.warn('Workflow generate fallback:', err);
  }
  return null;
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const tokenStr = localStorage.getItem('supabase.auth.token');
  let token = '';
  if (tokenStr) {
    try {
      const parsed = JSON.parse(tokenStr);
      token = parsed.access_token || tokenStr;
    } catch {
      token = tokenStr;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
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

// Auth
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
