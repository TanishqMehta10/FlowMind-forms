-- FlowMind AI: PostgreSQL Row Level Security (RLS) Policies
-- Run this script in the Supabase SQL Editor to enforce database-level user isolation.

-- 1. Enable RLS on all core tables
ALTER TABLE public.forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.form_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- 2. FORMS Policies (User Access + Public Form Viewing)
DROP POLICY IF EXISTS "Users can view own forms" ON public.forms;
CREATE POLICY "Users can view own forms" ON public.forms
  FOR SELECT USING (auth.uid() = user_id OR status = 'published');

DROP POLICY IF EXISTS "Users can create own forms" ON public.forms;
CREATE POLICY "Users can create own forms" ON public.forms
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own forms" ON public.forms;
CREATE POLICY "Users can update own forms" ON public.forms
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own forms" ON public.forms;
CREATE POLICY "Users can delete own forms" ON public.forms
  FOR DELETE USING (auth.uid() = user_id);

-- 3. FORM FIELDS Policies
DROP POLICY IF EXISTS "Allow field access for form owner or public form" ON public.form_fields;
CREATE POLICY "Allow field access for form owner or public form" ON public.form_fields
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.forms
      WHERE forms.id = form_fields.form_id
      AND (forms.user_id = auth.uid() OR forms.status = 'published')
    )
  );

DROP POLICY IF EXISTS "Allow field modification for form owner" ON public.form_fields;
CREATE POLICY "Allow field modification for form owner" ON public.form_fields
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.forms
      WHERE forms.id = form_fields.form_id
      AND forms.user_id = auth.uid()
    )
  );

-- 4. SUBMISSIONS Policies (Public Respondents Can Submit, Form Owner Can View)
ALTER TABLE public.submissions ALTER COLUMN user_id DROP NOT NULL;

DROP POLICY IF EXISTS "Anyone can submit to published forms" ON public.submissions;
CREATE POLICY "Anyone can submit to published forms" ON public.submissions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.forms
      WHERE forms.id = submissions.form_id
      AND forms.status = 'published'
    )
  );

DROP POLICY IF EXISTS "Form owner can view and manage submissions" ON public.submissions;
CREATE POLICY "Form owner can view and manage submissions" ON public.submissions
  FOR ALL USING (
    (auth.uid() IS NOT NULL AND auth.uid() = user_id) OR
    EXISTS (
      SELECT 1 FROM public.forms
      WHERE forms.id = submissions.form_id
      AND forms.user_id = auth.uid()
    )
  );


-- 5. WORKFLOWS Policies (User Access)
DROP POLICY IF EXISTS "Users can manage own workflows" ON public.workflows;
CREATE POLICY "Users can manage own workflows" ON public.workflows
  FOR ALL USING (auth.uid() = user_id);

-- 6. TASKS Policies (User Access)
DROP POLICY IF EXISTS "Users can manage own tasks" ON public.tasks;
CREATE POLICY "Users can manage own tasks" ON public.tasks
  FOR ALL USING (auth.uid() = user_id);
