import { useCallback, useEffect, useState } from 'react';
import type { FormDoc, FormField, Submission, Task, WorkflowNode, WorkflowEdge } from '@/types';
import {
  apiGetForms, apiGetForm, apiCreateForm, apiUpdateForm, apiDeleteForm, apiDuplicateForm,
  apiSaveFormFields,
  apiGetSubmissions, apiCreateSubmission, apiUpdateSubmissionStatus,
  apiGetTasks, apiCreateTask, apiUpdateTask,
  apiGetWorkflows, apiUpsertWorkflow
} from '@/lib/api';
import { supabase } from '@/lib/supabase';
import {
  getAllUserFormsFromLocalStorage,
  getSubmissionsFromLocalStorage,
  saveSubmissionToLocalStorage,
  updateSubmissionInLocalStorage,
  getCurrentUserIdentifier,
  getTasksFromLocalStorage,
  saveTaskToLocalStorage,
  updateTaskInLocalStorage,
  deleteTaskFromLocalStorage,
} from '@/lib/data';

export interface FormRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: 'draft' | 'published' | 'archived';
  emoji: string;
  color: string;
  category: string;
  share_slug: string;
  password_protect: boolean;
  expiration: boolean;
  require_login: boolean;
  created_at: string;
  updated_at: string;
  submissions?: number;
}

export interface FieldRow {
  id: string;
  form_id: string;
  type: string;
  label: string;
  placeholder?: string;
  description?: string;
  required: boolean;
  options?: any;
  width: 'full' | 'half';
  position: number;
}

export function rowToFormDoc(row: FormRow, fields: FormField[], submissionCount: number): FormDoc {
  return {
    id: row.id,
    title: row.title || 'Untitled Form',
    description: row.description || '',
    status: row.status || 'draft',
    emoji: row.emoji || '📝',
    color: row.color || 'royal',
    category: row.category || 'General',
    fields: fields || [],
    submissions: submissionCount || 0,
    conversion: 0,
    updatedAt: timeAgo(row.updated_at),
  };
}

export function rowToField(r: FieldRow): FormField {
  return {
    id: r.id,
    type: r.type as FormField['type'],
    label: r.label,
    placeholder: r.placeholder ?? '',
    description: r.description ?? '',
    required: r.required ?? false,
    options: Array.isArray(r.options) ? r.options : undefined,
    width: r.width === 'half' ? 'half' : 'full',
  };
}

function timeAgo(iso: string): string {
  if (!iso) return 'just now';
  const diff = Date.now() - new Date(iso).getTime();
  if (isNaN(diff)) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
  return `${Math.floor(days / 7)} week${days >= 14 ? 's' : ''} ago`;
}

/* ============ Forms Hook ============ */
export function useForms() {
  const [forms, setForms] = useState<FormDoc[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchForms = useCallback(async () => {
    setForms((current) => {
      if (current.length === 0) setLoading(true);
      return current;
    });

    const localForms = getAllUserFormsFromLocalStorage();
    const currentUserIdentifier = getCurrentUserIdentifier();

    try {
      // 1. Fetch forms directly from Supabase Cloud DB
      let query = supabase
        .from('forms')
        .select('*')
        .order('updated_at', { ascending: false });

      if (currentUserIdentifier && currentUserIdentifier !== 'user_default') {
        query = query.or(`user_id.eq.${currentUserIdentifier},user_id.eq.user_default`);
      }

      const { data: rows, error: formsErr } = await query;

      if (rows && rows.length > 0) {
        const formIds = rows.map((r) => r.id);
        const { data: fieldRows } = await supabase
          .from('form_fields')
          .select('*')
          .in('form_id', formIds)
          .order('position', { ascending: true });

        const formDocs: FormDoc[] = [];
        for (const row of rows as FormRow[]) {
          const fieldsForForm = (fieldRows || [])
            .filter((fr: any) => fr.form_id === row.id)
            .map((fr: any) => rowToField(fr as FieldRow));

          formDocs.push(rowToFormDoc(row, fieldsForForm, row.submissions ?? 0));
        }

        // Combine with local forms if any missing
        const combined = [...formDocs];
        for (const lf of localForms) {
          if (!combined.some((f) => f.id === lf.id)) {
            combined.push(lf);
          }
        }

        setForms(combined);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Supabase fetch forms error:', err);
    }

    try {
      const apiRows = await apiGetForms();
      if (Array.isArray(apiRows) && apiRows.length > 0) {
        const formDocs: FormDoc[] = [];
        for (const row of apiRows as FormRow[]) {
          formDocs.push(rowToFormDoc(row, [], row.submissions ?? 0));
        }
        const combined = [...formDocs];
        for (const lf of localForms) {
          if (!combined.some((f) => f.id === lf.id)) {
            combined.push(lf);
          }
        }
        setForms(combined);
        setLoading(false);
        return;
      }
    } catch {}

    setForms(localForms);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchForms();
    const handler = () => fetchForms();
    window.addEventListener('authChange', handler);
    return () => window.removeEventListener('authChange', handler);
  }, [fetchForms]);

  const createForm = async (partial?: Partial<FormRow>): Promise<string | null> => {
    const userId = getCurrentUserIdentifier();

    const newId = crypto.randomUUID();
    const payload = {
      id: newId,
      user_id: userId,
      title: partial?.title ?? 'Untitled Form',
      description: partial?.description ?? '',
      status: partial?.status ?? 'draft',
      emoji: partial?.emoji ?? '📝',
      color: partial?.color ?? 'royal',
      category: partial?.category ?? 'General',
      share_slug: `form-${Math.random().toString(36).slice(2, 8)}`,
      updated_at: new Date().toISOString(),
    };

    try {
      await supabase.from('forms').upsert(payload);
    } catch (err) {
      console.warn('Supabase form insert warning:', err);
    }

    try {
      await apiCreateForm(payload);
    } catch {}

    await fetchForms();
    return newId;
  };

  const updateForm = async (id: string, patch: Partial<FormRow>) => {
    try {
      await supabase.from('forms').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
    } catch {}
    try {
      await apiUpdateForm(id, patch);
    } catch {}
    await fetchForms();
    return true;
  };

  const deleteForm = async (id: string) => {
    try {
      await supabase.from('form_fields').delete().eq('form_id', id);
      await supabase.from('forms').delete().eq('id', id);
    } catch {}
    try {
      await apiDeleteForm(id);
    } catch {}
    await fetchForms();
    return true;
  };

  const duplicateForm = async (f: FormDoc): Promise<string | null> => {
    const newId = crypto.randomUUID();
    const payload = {
      id: newId,
      title: `${f.title} (Copy)`,
      description: f.description,
      status: 'draft',
      emoji: f.emoji,
      color: f.color,
      category: f.category,
      share_slug: `form-${Math.random().toString(36).slice(2, 8)}`,
      updated_at: new Date().toISOString(),
    };

    try {
      await supabase.from('forms').upsert(payload);
      if (f.fields.length > 0) {
        const mapped = f.fields.map((field, i) => ({
          id: crypto.randomUUID(),
          form_id: newId,
          type: field.type,
          label: field.label,
          placeholder: field.placeholder ?? '',
          description: field.description ?? '',
          required: !!field.required,
          options: field.options ?? [],
          width: field.width ?? 'full',
          position: i,
        }));
        await supabase.from('form_fields').insert(mapped);
      }
    } catch (err) {
      console.warn('Duplicate form error:', err);
    }

    await fetchForms();
    return newId;
  };

  return { forms, loading, createForm, updateForm, deleteForm, duplicateForm, refresh: fetchForms };
}

/* ============ Single Form & Fields Hook ============ */
export function useForm(formId: string | null) {
  const [form, setForm] = useState<FormRow | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchForm = useCallback(async () => {
    if (!formId) {
      setForm(null);
      setFields([]);
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const { data: formRow } = await supabase.from('forms').select('*').eq('id', formId).maybeSingle();
      if (formRow) {
        const { data: fieldRows } = await supabase
          .from('form_fields')
          .select('*')
          .eq('form_id', formRow.id)
          .order('position', { ascending: true });

        setForm(formRow as FormRow);
        setFields((fieldRows as FieldRow[])?.map(rowToField) ?? []);
        setLoading(false);
        return;
      }
    } catch (sbErr) {
      console.warn('Supabase fetch form warning:', sbErr);
    }

    try {
      const res = await apiGetForm(formId);
      if (res && res.form) {
        setForm(res.form);
        setFields((res.fields as FieldRow[])?.map(rowToField) ?? []);
        setLoading(false);
        return;
      }
    } catch {}

    setForm(null);
    setFields([]);
    setLoading(false);
  }, [formId]);

  useEffect(() => {
    fetchForm();
  }, [fetchForm]);

  const saveTitle = async (title: string, description: string) => {
    if (!formId) return;
    try {
      await apiUpdateForm(formId, { title, description });
      await fetchForm();
    } catch {}
  };

  const saveFields = async (newFields: FormField[]) => {
    if (!formId) return;
    try {
      await apiSaveFormFields(formId, newFields);
      setFields(newFields);
    } catch {}
  };

  const updateShareSettings = async (patch: Partial<FormRow>) => {
    if (!formId) return;
    try {
      await apiUpdateForm(formId, patch);
      await fetchForm();
    } catch {}
  };

  return { form, fields, loading, saveTitle, saveFields, updateShareSettings, refresh: fetchForm };
}

/* ============ Submissions Hook ============ */
export function useSubmissions(formId?: string) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSubs = useCallback(async () => {
    setLoading(true);

    const localSubs = getSubmissionsFromLocalStorage();
    let query = supabase.from('submissions').select('*').order('created_at', { ascending: false });
    if (formId) {
      query = query.eq('form_id', formId);
    }

    try {
      const { data: rows } = await query;
      if (rows && rows.length > 0) {
        const mapped: Submission[] = rows.map((r: any) => ({
          id: r.id,
          formId: r.form_id,
          formTitle: '',
          respondent: r.respondent || 'Anonymous',
          email: r.email || 'respondent@example.com',
          submittedAt: timeAgo(r.created_at),
          status: r.status || 'pending',
          priority: r.priority || 'medium',
          data: r.data || {},
        }));

        const combined = [...mapped];
        for (const ls of localSubs) {
          if (!formId || ls.form_id === formId) {
            if (!combined.some((s) => s.id === ls.id)) {
              combined.push({
                id: ls.id,
                formId: ls.form_id,
                formTitle: '',
                respondent: ls.respondent || 'Anonymous',
                email: ls.email || 'respondent@example.com',
                submittedAt: timeAgo(ls.created_at),
                status: ls.status || 'pending',
                priority: ls.priority || 'medium',
                data: ls.data || {},
              });
            }
          }
        }

        setSubmissions(combined);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Supabase fetch submissions warning:', err);
    }

    try {
      const apiRows = await apiGetSubmissions(formId);
      if (Array.isArray(apiRows) && apiRows.length > 0) {
        const mapped: Submission[] = apiRows.map((r: any) => ({
          id: r.id,
          formId: r.form_id,
          formTitle: '',
          respondent: r.respondent || 'Anonymous',
          email: r.email || 'respondent@example.com',
          submittedAt: timeAgo(r.created_at),
          status: r.status || 'pending',
          priority: r.priority || 'medium',
          data: r.data || {},
        }));
        setSubmissions(mapped);
        setLoading(false);
        return;
      }
    } catch {}

    // Fallback to local submissions
    const filteredLocal = formId ? localSubs.filter((s: any) => s.form_id === formId) : localSubs;
    setSubmissions(
      filteredLocal.map((ls: any) => ({
        id: ls.id,
        formId: ls.form_id,
        formTitle: '',
        respondent: ls.respondent || 'Anonymous',
        email: ls.email || 'respondent@example.com',
        submittedAt: timeAgo(ls.created_at),
        status: ls.status || 'pending',
        priority: ls.priority || 'medium',
        data: ls.data || {},
      })),
    );
    setLoading(false);
  }, [formId]);

  useEffect(() => {
    fetchSubs();
    const handler = () => fetchSubs();
    window.addEventListener('authChange', handler);
    window.addEventListener('submissionChange', handler);
    return () => {
      window.removeEventListener('authChange', handler);
      window.removeEventListener('submissionChange', handler);
    };
  }, [fetchSubs]);

  const updateStatus = async (id: string, status: Submission['status']) => {
    // 1. Optimistic React state update
    setSubmissions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status } : s))
    );

    // 2. LocalStorage update
    updateSubmissionInLocalStorage(id, status);

    // 3. Supabase Cloud DB update
    try {
      await supabase.from('submissions').update({ status }).eq('id', id);
    } catch (err) {
      console.warn('Supabase submission status update warning:', err);
    }

    // 4. API backend update
    try {
      await apiUpdateSubmissionStatus(id, status);
    } catch {}

    window.dispatchEvent(new Event('submissionChange'));
    await fetchSubs();
  };

  const createSubmission = async (
    targetFormId: string,
    respondent: string,
    email: string,
    data: Record<string, string>,
    priority: Submission['priority'] = 'medium',
  ) => {
    const newId = `sub_${Math.random().toString(36).slice(2, 10)}`;
    const subRecord = {
      id: newId,
      form_id: targetFormId,
      respondent,
      email,
      data,
      priority,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    try {
      await supabase.from('submissions').insert(subRecord);
    } catch (sbErr) {
      console.warn('Supabase submission insert warning:', sbErr);
    }

    saveSubmissionToLocalStorage(subRecord);

    try {
      await apiCreateSubmission(subRecord as any);
    } catch {}

    window.dispatchEvent(new Event('submissionChange'));
    await fetchSubs();
    return true;
  };

  return { submissions, loading, updateStatus, createSubmission, refresh: fetchSubs };
}

/* ============ Tasks Hook ============ */
export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    setLoading(true);

    const localTasks = getTasksFromLocalStorage();

    try {
      const { data: rows } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
      if (rows && rows.length > 0) {
        const mapped: Task[] = rows.map((r: any) => ({
          id: r.id,
          title: r.title,
          type: r.type || 'review',
          form: r.form || 'Form',
          form_id: r.form_id || '',
          submission_id: r.submission_id || '',
          assignee: r.assignee || 'You',
          due: r.due || 'Today',
          priority: r.priority || 'medium',
          status: r.status || 'todo',
          description: r.description || '',
          created_at: r.created_at,
        }));

        const combined = [...mapped];
        for (const lt of localTasks) {
          if (!combined.some((t) => t.id === lt.id)) {
            combined.push(lt);
          }
        }
        setTasks(combined);
        setLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Supabase fetch tasks warning:', err);
    }

    try {
      const apiRows = await apiGetTasks();
      if (Array.isArray(apiRows) && apiRows.length > 0) {
        const mapped: Task[] = apiRows.map((r: any) => ({
          id: r.id,
          title: r.title,
          type: r.type || 'review',
          form: r.form || 'Form',
          form_id: r.form_id || '',
          submission_id: r.submission_id || '',
          assignee: r.assignee || 'You',
          due: r.due || 'Today',
          priority: r.priority || 'medium',
          status: r.status || 'todo',
          description: r.description || '',
          created_at: r.created_at,
        }));
        setTasks(mapped);
        setLoading(false);
        return;
      }
    } catch {}

    setTasks(localTasks);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTasks();
    const handler = () => fetchTasks();
    window.addEventListener('authChange', handler);
    window.addEventListener('taskChange', handler);
    window.addEventListener('submissionChange', handler);
    return () => {
      window.removeEventListener('authChange', handler);
      window.removeEventListener('taskChange', handler);
      window.removeEventListener('submissionChange', handler);
    };
  }, [fetchTasks]);

  const updateTask = async (id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    updateTaskInLocalStorage(id, patch);

    try {
      await supabase.from('tasks').update(patch).eq('id', id);
    } catch (err) {
      console.warn('Supabase task update warning:', err);
    }

    try {
      await apiUpdateTask(id, patch);
    } catch {}

    window.dispatchEvent(new Event('taskChange'));
    await fetchTasks();
  };

  const createTask = async (task: Omit<Task, 'id'>) => {
    const created = saveTaskToLocalStorage(task);
    if (!created) return false;

    try {
      await supabase.from('tasks').insert(created);
    } catch (sbErr) {
      console.warn('Supabase task insert warning:', sbErr);
    }

    try {
      await apiCreateTask(task);
    } catch {}

    window.dispatchEvent(new Event('taskChange'));
    await fetchTasks();
    return true;
  };

  const deleteTask = async (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    deleteTaskFromLocalStorage(id);

    try {
      await supabase.from('tasks').delete().eq('id', id);
    } catch {}

    window.dispatchEvent(new Event('taskChange'));
    await fetchTasks();
  };

  return { tasks, loading, updateTask, createTask, deleteTask, refresh: fetchTasks };
}

/* ============ Workflows Hook ============ */
export interface WorkflowRow {
  id: string;
  user_id: string;
  form_id: string | null;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  created_at: string;
  updated_at: string;
}

export function useWorkflows() {
  const [workflows, setWorkflows] = useState<WorkflowRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWf = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await apiGetWorkflows();
      setWorkflows(rows as WorkflowRow[]);
    } catch {
      setWorkflows([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchWf();
  }, [fetchWf]);

  const upsertWorkflow = async (wf: Partial<WorkflowRow> & { id?: string }) => {
    try {
      await apiUpsertWorkflow({
        id: wf.id,
        name: wf.name ?? 'Untitled Workflow',
        nodes: wf.nodes ?? [],
        edges: wf.edges ?? [],
        form_id: wf.form_id ?? null,
      });
      await fetchWf();
      return true;
    } catch {
      return false;
    }
  };

  return { workflows, loading, upsertWorkflow, refresh: fetchWf };
}

/* ============ Dashboard Stats Hook ============ */
export function useStats() {
  const [stats, setStats] = useState({
    totalSubmissions: 0,
    activeForms: 0,
    pendingTasks: 0,
    forms: [] as FormDoc[],
    recentSubs: [] as Submission[],
    tasks: [] as Task[],
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setStats((current) => {
      if (current.forms.length === 0) setLoading(true);
      return current;
    });
    try {
      const [formRows, taskRows, subRows] = await Promise.all([
        apiGetForms(),
        apiGetTasks(),
        apiGetSubmissions()
      ]);

      const formDocs: FormDoc[] = [];
      for (const row of (formRows as FormRow[])) {
        formDocs.push(rowToFormDoc(row, [], row.submissions ?? 0));
      }

      const activeForms = formDocs.filter((f) => f.status === 'published').length;
      const pendingTasks = (taskRows as any[]).filter((t) => t.status !== 'done').length;

      setStats({
        totalSubmissions: (subRows as any[]).length,
        activeForms,
        pendingTasks,
        forms: formDocs,
        recentSubs: (subRows as any[]).slice(0, 8).map((r: any) => ({
          id: r.id,
          formId: r.form_id,
          formTitle: (formRows as any[]).find((f: any) => f.id === r.form_id)?.title || 'Form',
          respondent: r.respondent || 'Anonymous',
          email: r.email || 'respondent@example.com',
          submittedAt: timeAgo(r.created_at),
          status: r.status || 'pending',
          priority: r.priority || 'medium',
          data: r.data || {},
        })),
        tasks: (taskRows as any[]).map((r: any) => ({
          id: r.id,
          title: r.title,
          type: r.type || 'review',
          form: r.form || 'Form',
          assignee: r.assignee || 'You',
          due: r.due || 'Today',
          priority: r.priority || 'medium',
          status: r.status || 'todo',
        })),
      });
    } catch {
      setStats({
        totalSubmissions: 0,
        activeForms: 0,
        pendingTasks: 0,
        forms: [],
        recentSubs: [],
        tasks: [],
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchStats();
    const handler = () => fetchStats();
    window.addEventListener('authChange', handler);
    return () => window.removeEventListener('authChange', handler);
  }, [fetchStats]);

  return { stats, loading };
}
