-- FlowMind AI: Corrective Migration for Anonymous Public Form Submissions
-- Allows unauthenticated (anon) users to submit form responses while maintaining security boundaries and user_id association for logged-in users.

-- 1. Alter submissions.user_id to allow NULL values for anonymous respondents
ALTER TABLE public.submissions 
  ALTER COLUMN user_id DROP NOT NULL,
  ALTER COLUMN user_id SET DEFAULT auth.uid();

-- 2. Drop legacy restrictive policies on submissions if present
DROP POLICY IF EXISTS "select_own_subs" ON public.submissions;
DROP POLICY IF EXISTS "insert_own_subs" ON public.submissions;
DROP POLICY IF EXISTS "update_own_subs" ON public.submissions;
DROP POLICY IF EXISTS "delete_own_subs" ON public.submissions;

-- 3. Policy: Anyone (including unauthenticated anonymous users) can submit responses ONLY to published forms
DROP POLICY IF EXISTS "Anyone can submit to published forms" ON public.submissions;
CREATE POLICY "Anyone can submit to published forms" ON public.submissions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.forms
      WHERE forms.id = submissions.form_id
      AND forms.status = 'published'
    )
  );

-- 4. Policy: Only Form Owners and Submission Authors can view and manage submissions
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
