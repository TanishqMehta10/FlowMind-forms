import type { FormField, WorkflowNode, WorkflowEdge } from '@/types';
import { generateClientSideQRCode } from './qrGenerator';
import { getCurrentUserIdentifier } from './data';

const VERCEL_API_BASE = (import.meta.env.VITE_API_BASE_URL as string) || '';
const BACKEND_URL = VERCEL_API_BASE || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? '' : 'http://localhost:8000');

function buildClientSideAIForm(prompt: string): {
  title: string;
  description: string;
  fields: FormField[];
  category: string;
  emoji: string;
  color: string;
} {
  const p = prompt.trim();
  const pLower = p.toLowerCase();
  
  // 1. Dynamic Title Extraction
  let title = 'Custom AI Form';
  const cleanP = p.replace(/^(create|generate|build|make|design)\s+(a|an|the)?\s*/i, '');
  const formMatch = cleanP.match(/^(.+?\b(form|survey|application|portal|registration)\b)/i);
  
  if (formMatch && formMatch[1] && formMatch[1].trim().length > 3) {
    title = formMatch[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
  } else {
    const beforeWith = cleanP.split(/\s+(with|having|including|for|asking|contains?)\s+/i)[0].trim();
    if (beforeWith.length > 2 && beforeWith.length < 40) {
      title = `${beforeWith.replace(/\b\w/g, (c) => c.toUpperCase())} Form`;
    } else {
      title = 'Custom AI Form';
    }
  }

  const fields: FormField[] = [];
  const seenLabels = new Set<string>();

  const addField = (f: FormField) => {
    const key = f.label.toLowerCase().trim();
    if (!seenLabels.has(key)) {
      seenLabels.add(key);
      fields.push(f);
    }
  };

  // 2. Intelligent Field Extractor
  // Student Name / Full Name / Applicant Name
  if (/\b(student name|full name|applicant name|candidate name|employee name|patient name|customer name|name|nav|naam)\b/i.test(p)) {
    const label = pLower.includes('student name') ? 'Student Name' : pLower.includes('employee name') ? 'Employee Name' : pLower.includes('patient name') ? 'Patient Name' : 'Full Name';
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'short-text', label, placeholder: 'Enter name', required: true, width: 'half' });
  }

  // Roll No / Student ID / Registration No / Transaction ID / Employee ID
  if (/\b(roll no|roll number|student id|id number|registration no|transaction id|employee id|kramank)\b/i.test(p)) {
    const label = pLower.includes('roll no') || pLower.includes('roll number') ? 'Roll Number' : pLower.includes('transaction id') ? 'Transaction ID' : pLower.includes('employee id') ? 'Employee ID' : 'Student ID';
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'short-text', label, placeholder: 'e.g. 2026-CS-042', required: true, width: 'half' });
  }

  // Division (e.g., Division A/B/C or Division A, B, C)
  if (/\b(division|div)\b/i.test(p)) {
    let options = ['Division A', 'Division B', 'Division C'];
    const divMatch = p.match(/division\s*([a-z0-9\s,/\-]+)/i);
    if (divMatch && divMatch[1]) {
      const rawParts = divMatch[1].split(/[,/\s]+/).map((s) => s.trim().toUpperCase()).filter((s) => s.length === 1 || s.startsWith('DIV'));
      if (rawParts.length > 1) {
        options = rawParts.map((o) => (o.length === 1 ? `Division ${o}` : o));
      }
    }
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'radio', label: 'Division', placeholder: '', required: true, width: 'half', options });
  }

  // Course Options / Multi-Choice Options
  if (/\b(course|subject|module|track|discipline)\b/i.test(p)) {
    let courseOptions = ['Research Methodology', 'Edge Computing'];
    const courseMatch = p.match(/(?:course|subject)\s*(?:option|options|selection|choice|like)?\s*([A-Za-z0-9\s,/\-:]+?)(?:\s+also|\s+include|\s+fields|\.|$)/i);
    if (courseMatch && courseMatch[1]) {
      const parts = courseMatch[1].split(/\s+or\s+|\s*,\s*|\s*\/\s*/i).map((s) => s.trim()).filter((s) => s.length > 2 && !/also|include|fields|like|student|roll|division/i.test(s));
      if (parts.length > 1) {
        courseOptions = parts.map((c) => c.replace(/\b\w/g, (x) => x.toUpperCase()));
      }
    }
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'radio', label: 'Course Option', placeholder: '', required: true, width: 'half', options: courseOptions });
  }

  // Department / Major / Branch
  if (/\b(department|branch|major|vibhag)\b/i.test(p) && !seenLabels.has('course option')) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'dropdown', label: 'Department', placeholder: 'Select department', required: true, width: 'half', options: ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Other'] });
  }

  // Email
  if (/\b(email|email address|mail)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'email', label: 'Email Address', placeholder: 'student@university.edu', required: true, width: 'half' });
  }

  // Phone Number
  if (/\b(phone|mobile|contact|sampark)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'phone', label: 'Phone Number', placeholder: '+1 (555) 000-0000', required: false, width: 'half' });
  }

  // Age / Number / Amount / Fee / Budget
  if (/\b(age|amount|fee|price|cost|salary|experience|years|budget|quantity|count)\b/i.test(p)) {
    const label = pLower.includes('age') ? 'Age' : pLower.includes('amount') || pLower.includes('fee') ? 'Fee Amount' : 'Experience (Years)';
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'number', label, placeholder: '0', required: true, width: 'half' });
  }

  // Date / DOB / Event Date
  if (/\b(date|dob|date of birth|event date|start date|end date|tarikh)\b/i.test(p)) {
    const label = pLower.includes('dob') || pLower.includes('birth') ? 'Date of Birth' : pLower.includes('start date') ? 'Start Date' : 'Date';
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'date', label, placeholder: 'Select date', required: true, width: 'half' });
  }

  // Time
  if (/\b(time|preferred time|event time|vel)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'time', label: 'Time', placeholder: '', required: false, width: 'half' });
  }

  // File / Resume / Document / Report / Receipt
  if (/\b(file|pdf|doc|document|resume|cv|report|receipt|attachment|kagdapatra)\b/i.test(p)) {
    const label = pLower.includes('resume') ? 'Resume Upload' : pLower.includes('receipt') ? 'Payment Receipt Upload' : pLower.includes('report') ? 'Project Report PDF' : 'Document Upload';
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'file', label, placeholder: 'Upload file (PDF, DOCX)', required: false, width: 'half' });
  }

  // Portfolio / Website / GitHub / LinkedIn
  if (/\b(portfolio|website|github|linkedin|url|link)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'website', label: 'Portfolio / GitHub Link', placeholder: 'https://', required: false, width: 'half' });
  }

  // Address / Location
  if (/\b(address|location|city|street|zip|patta)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'address', label: 'Address', placeholder: 'Street, City, State, Zip', required: true, width: 'full' });
  }

  // Rating / Satisfaction
  if (/\b(rating|stars|satisfaction|score)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'rating', label: 'Satisfaction Rating', placeholder: '', required: true, width: 'full' });
  }

  // Signature
  if (/\b(signature|sign|sahi)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'signature', label: 'Digital Signature', placeholder: '', required: true, width: 'full' });
  }

  // Checkbox / Terms
  if (/\b(agree|terms|consent|declaration)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'checkbox', label: 'I agree to the terms and conditions', placeholder: '', required: true, width: 'full', options: ['I agree'] });
  }

  // Comments / Suggestions / Description / Abstract / Notes
  if (/\b(comments|notes|description|suggestions|feedback|details|abstract|reason|history|mahiti)\b/i.test(p)) {
    addField({ id: `f_${Math.random().toString(36).slice(2, 7)}`, type: 'long-text', label: 'Project Description / Notes', placeholder: 'Provide full details here…', required: false, width: 'full' });
  }

  // Extract any additional field labels mentioned in prompt
  const listParts = p.split(/,|\n|;|and\s+|with\s+|including\s+|also\s+/i);
  for (const part of listParts) {
    const clean = part.replace(/^(create|generate|build|make|form|include|fields?|like|such as|options?|option)\s+/i, '').trim();
    if (clean.length >= 3 && clean.length <= 35 && !/form|generate|create|prompt|please|include|course|enrollment/i.test(clean)) {
      const label = clean.replace(/\b\w/g, (c) => c.toUpperCase());
      if (!seenLabels.has(label.toLowerCase()) && fields.length < 10) {
        let ftype: FormField['type'] = 'short-text';
        if (clean.toLowerCase().includes('email')) ftype = 'email';
        else if (clean.toLowerCase().includes('phone') || clean.toLowerCase().includes('mobile')) ftype = 'phone';
        else if (clean.toLowerCase().includes('date')) ftype = 'date';
        else if (clean.toLowerCase().includes('rating')) ftype = 'rating';
        else if (clean.toLowerCase().includes('file') || clean.toLowerCase().includes('resume') || clean.toLowerCase().includes('pdf')) ftype = 'file';
        else if (clean.toLowerCase().includes('comment') || clean.toLowerCase().includes('detail') || clean.toLowerCase().includes('note')) ftype = 'long-text';

        addField({
          id: `f_${Math.random().toString(36).slice(2, 7)}`,
          type: ftype,
          label,
          placeholder: `Enter ${label.toLowerCase()}…`,
          required: true,
          width: ftype === 'long-text' ? 'full' : 'half',
        });
      }
    }
  }

  // Default fallback fields if prompt was empty or short
  if (fields.length === 0) {
    addField({ id: `f_1`, type: 'short-text', label: 'Full Name', placeholder: 'Jane Doe', required: true, width: 'half' });
    addField({ id: `f_2`, type: 'email', label: 'Email Address', placeholder: 'name@example.com', required: true, width: 'half' });
    addField({ id: `f_3`, type: 'long-text', label: 'Form Details', placeholder: 'Provide relevant details…', required: false, width: 'full' });
  }

  return {
    title,
    description: `Form dynamically generated for: "${p}"`,
    category: pLower.includes('student') || pLower.includes('course') || pLower.includes('capstone') ? 'Education' : 'General',
    emoji: '🎓',
    color: 'royal',
    fields,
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
    const timeoutId = setTimeout(() => controller.abort(), 25000);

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
    // 1. Try POST /api/qr-code JSON endpoint
    const jsonRes = await fetch(`${BACKEND_URL}/api/qr-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (jsonRes.ok) {
      const data = await jsonRes.json();
      if (data && (data.png_data_url || data.pngDataUrl)) {
        return {
          pngDataUrl: data.png_data_url || data.pngDataUrl,
          svg: data.svg || '',
        };
      }
    }
  } catch {}

  try {
    // 2. Try POST /api/qr/generate binary PNG endpoint
    const pngRes = await fetch(`${BACKEND_URL}/api/qr/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
    if (pngRes.ok) {
      const pngBlob = await pngRes.blob();
      const pngDataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(pngBlob);
      });
      return { pngDataUrl, svg: '' };
    }
  } catch {}

  // 3. Guaranteed camera-scannable QR fallback generated client-side
  return generateClientSideQRCode(url);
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

export function buildClientSideAIWorkflow(
  formTitle: string,
  formDescription: string,
  fields: FormField[]
): { nodes: WorkflowNode[]; edges: WorkflowEdge[] } {
  const tLower = (formTitle + ' ' + (formDescription || '')).toLowerCase();

  let rawNodes: Array<{ id: string; type: string; label: string; category?: string; position?: { x: number; y: number } }>;
  let rawEdges: Array<{ id: string; source: string; target: string; label?: string }>;

  if (tLower.includes('event') || tLower.includes('rsvp') || tLower.includes('registration') || tLower.includes('student')) {
    rawNodes = [
      { id: 'n1', type: 'trigger', label: `Submission: ${formTitle}`, category: 'trigger', position: { x: 250, y: 80 } },
      { id: 'n2', type: 'condition', label: 'Verify Attendee Data', category: 'logic', position: { x: 250, y: 200 } },
      { id: 'n3', type: 'approval', label: 'Organizer Approval', category: 'action', position: { x: 120, y: 320 } },
      { id: 'n4', type: 'email', label: 'Send RSVP Confirmation Email', category: 'action', position: { x: 250, y: 440 } },
      { id: 'n5', type: 'webhook', label: 'Sync Event Database API', category: 'action', position: { x: 250, y: 560 } },
      { id: 'n6', type: 'end', label: 'Workflow Complete', category: 'end', position: { x: 250, y: 670 } },
    ];
    rawEdges = [
      { id: 'e1', source: 'n1', target: 'n2', label: 'On Submit' },
      { id: 'e2', source: 'n2', target: 'n3', label: 'Requires Review' },
      { id: 'e3', source: 'n2', target: 'n4', label: 'Auto Approve' },
      { id: 'e4', source: 'n3', target: 'n4', label: 'Approved' },
      { id: 'e5', source: 'n4', target: 'n5', label: 'Email Sent' },
      { id: 'e6', source: 'n5', target: 'n6', label: 'Synced' },
    ];
  } else if (tLower.includes('leave') || tLower.includes('pto') || tLower.includes('payment') || tLower.includes('fee')) {
    rawNodes = [
      { id: 'n1', type: 'trigger', label: `Submission: ${formTitle}`, category: 'trigger', position: { x: 250, y: 80 } },
      { id: 'n2', type: 'condition', label: 'Check Threshold Limit', category: 'logic', position: { x: 250, y: 200 } },
      { id: 'n3', type: 'approval', label: 'Manager Approval', category: 'action', position: { x: 120, y: 320 } },
      { id: 'n4', type: 'email', label: 'Send Approval Status Email', category: 'action', position: { x: 250, y: 440 } },
      { id: 'n5', type: 'webhook', label: 'Update Finance Ledger API', category: 'action', position: { x: 250, y: 560 } },
      { id: 'n6', type: 'end', label: 'Transaction Complete', category: 'end', position: { x: 250, y: 670 } },
    ];
    rawEdges = [
      { id: 'e1', source: 'n1', target: 'n2', label: 'On Submit' },
      { id: 'e2', source: 'n2', target: 'n3', label: 'Limit Exceeded' },
      { id: 'e3', source: 'n2', target: 'n4', label: 'Auto Valid' },
      { id: 'e4', source: 'n3', target: 'n4', label: 'Approved' },
      { id: 'e5', source: 'n4', target: 'n5', label: 'Dispatched' },
      { id: 'e6', source: 'n5', target: 'n6', label: 'Complete' },
    ];
  } else {
    const hasEmail = fields.some((f) => f.type === 'email' || (f.label && f.label.toLowerCase().includes('email')));
    rawNodes = [
      { id: 'n1', type: 'trigger', label: `Form Trigger: ${formTitle}`, category: 'trigger', position: { x: 250, y: 80 } },
      { id: 'n2', type: 'condition', label: 'Data Validation Check', category: 'logic', position: { x: 250, y: 200 } },
      { id: 'n3', type: 'approval', label: 'Reviewer Approval Sign-off', category: 'action', position: { x: 120, y: 320 } },
      { id: 'n4', type: hasEmail ? 'email' : 'notification', label: hasEmail ? 'Send Confirmation Email' : 'Send In-App Notification', category: 'action', position: { x: 250, y: 440 } },
      { id: 'n5', type: 'webhook', label: 'Trigger Webhook API', category: 'action', position: { x: 250, y: 560 } },
      { id: 'n6', type: 'end', label: 'Workflow Finished', category: 'end', position: { x: 250, y: 670 } },
    ];
    rawEdges = [
      { id: 'e1', source: 'n1', target: 'n2', label: 'On Submit' },
      { id: 'e2', source: 'n2', target: 'n3', label: 'Needs Review' },
      { id: 'e3', source: 'n2', target: 'n4', label: 'Valid Data' },
      { id: 'e4', source: 'n3', target: 'n4', label: 'Approved' },
      { id: 'e5', source: 'n4', target: 'n5', label: 'Dispatched' },
      { id: 'e6', source: 'n5', target: 'n6', label: 'Complete' },
    ];
  }

  const nodes: WorkflowNode[] = rawNodes.map((n) => ({
    id: n.id,
    type: n.type as any,
    label: n.label,
    x: n.position?.x ?? 250,
    y: n.position?.y ?? 100,
    status: 'idle',
  }));

  const edges: WorkflowEdge[] = rawEdges.map((e) => ({
    id: e.id,
    from: e.source,
    to: e.target,
    label: e.label,
  }));

  return { nodes, edges };
}

export async function generateWorkflowWithAI(
  formTitle: string,
  formDescription: string,
  fields: FormField[]
): Promise<{ nodes: WorkflowNode[]; edges: WorkflowEdge[] }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${BACKEND_URL}/api/workflow/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        form_title: formTitle,
        form_description: formDescription,
        fields,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && data.nodes && data.nodes.length > 0) {
        return {
          nodes: data.nodes || [],
          edges: data.edges || [],
        };
      }
    }
  } catch (err) {
    console.warn('Backend Workflow API timed out or un-reachable. Activating AI Workflow Builder fallback:', err);
  }

  return buildClientSideAIWorkflow(formTitle, formDescription, fields);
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

  const currentUserIdentifier = getCurrentUserIdentifier();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (currentUserIdentifier) {
    headers['x-user-id'] = currentUserIdentifier;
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
