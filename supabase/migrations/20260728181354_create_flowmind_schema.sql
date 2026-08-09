/*
# FlowMind AI — Core Schema

## Overview
Creates the full multi-tenant schema for FlowMind AI: forms, form fields,
submissions, tasks, and workflow definitions. All tables are owner-scoped
to the authenticated user via auth.uid() and protected by row-level security.

## New Tables
1. forms — top-level form documents (title, description, status, emoji, color, category, share settings)
2. form_fields — individual fields belonging to a form (type, label, options, required, width, position)
3. submissions — form response records (respondent, email, status, priority, data jsonb)
4. tasks — task center items (title, type, form, assignee, due, priority, status)
5. workflows — workflow definitions (nodes + edges stored as JSONB, linked to a form)

## Security
- RLS enabled on ALL tables.
- Each table has 4 owner-scoped policies (SELECT/INSERT/UPDATE/DELETE) scoped TO authenticated using auth.uid() = user_id.
- Owner columns default to auth.uid() so client inserts that omit user_id still satisfy WITH CHECK.

## Indexes
- forms(user_id), forms(share_slug unique), form_fields(form_id), form_fields(user_id),
  submissions(form_id), submissions(user_id), tasks(user_id), workflows(user_id)

## Realtime
- All tables added to supabase_realtime publication with REPLICA IDENTITY FULL.
*/

-- ============ forms ============
CREATE TABLE IF NOT EXISTS forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Untitled Form',
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  emoji text NOT NULL DEFAULT '📝',
  color text NOT NULL DEFAULT 'royal',
  category text NOT NULL DEFAULT 'General',
  share_slug text UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  password_protect boolean NOT NULL DEFAULT false,
  expiration boolean NOT NULL DEFAULT false,
  require_login boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE forms ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_forms_user ON forms(user_id);
CREATE INDEX IF NOT EXISTS idx_forms_slug ON forms(share_slug);

DROP POLICY IF EXISTS "select_own_forms" ON forms;
CREATE POLICY "select_own_forms" ON forms FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_forms" ON forms;
CREATE POLICY "insert_own_forms" ON forms FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_forms" ON forms;
CREATE POLICY "update_own_forms" ON forms FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_forms" ON forms;
CREATE POLICY "delete_own_forms" ON forms FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ form_fields ============
CREATE TABLE IF NOT EXISTS form_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  label text NOT NULL,
  placeholder text DEFAULT '',
  description text DEFAULT '',
  required boolean NOT NULL DEFAULT false,
  options text[] DEFAULT '{}',
  width text NOT NULL DEFAULT 'full' CHECK (width IN ('full','half')),
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE form_fields ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_fields_form ON form_fields(form_id);
CREATE INDEX IF NOT EXISTS idx_fields_user ON form_fields(user_id);

DROP POLICY IF EXISTS "select_own_fields" ON form_fields;
CREATE POLICY "select_own_fields" ON form_fields FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_fields" ON form_fields;
CREATE POLICY "insert_own_fields" ON form_fields FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_fields" ON form_fields;
CREATE POLICY "update_own_fields" ON form_fields FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_fields" ON form_fields;
CREATE POLICY "delete_own_fields" ON form_fields FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ submissions ============
CREATE TABLE IF NOT EXISTS submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  respondent text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','review')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_subs_form ON submissions(form_id);
CREATE INDEX IF NOT EXISTS idx_subs_user ON submissions(user_id);

DROP POLICY IF EXISTS "select_own_subs" ON submissions;
CREATE POLICY "select_own_subs" ON submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_subs" ON submissions;
CREATE POLICY "insert_own_subs" ON submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_subs" ON submissions;
CREATE POLICY "update_own_subs" ON submissions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_subs" ON submissions;
CREATE POLICY "delete_own_subs" ON submissions FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ tasks ============
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  type text NOT NULL DEFAULT 'action' CHECK (type IN ('approval','review','action')),
  form text NOT NULL DEFAULT '',
  assignee text NOT NULL DEFAULT 'You',
  due text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in-progress','done')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id);

DROP POLICY IF EXISTS "select_own_tasks" ON tasks;
CREATE POLICY "select_own_tasks" ON tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_tasks" ON tasks;
CREATE POLICY "insert_own_tasks" ON tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_tasks" ON tasks;
CREATE POLICY "update_own_tasks" ON tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_tasks" ON tasks;
CREATE POLICY "delete_own_tasks" ON tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ workflows ============
CREATE TABLE IF NOT EXISTS workflows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  form_id uuid REFERENCES forms(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT 'Untitled Workflow',
  nodes jsonb NOT NULL DEFAULT '[]'::jsonb,
  edges jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_wf_user ON workflows(user_id);

DROP POLICY IF EXISTS "select_own_wf" ON workflows;
CREATE POLICY "select_own_wf" ON workflows FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_wf" ON workflows;
CREATE POLICY "insert_own_wf" ON workflows FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_wf" ON workflows;
CREATE POLICY "update_own_wf" ON workflows FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_wf" ON workflows;
CREATE POLICY "delete_own_wf" ON workflows FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ updated_at triggers ============
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_forms_touch ON forms;
CREATE TRIGGER trg_forms_touch BEFORE UPDATE ON forms
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_wf_touch ON workflows;
CREATE TRIGGER trg_wf_touch BEFORE UPDATE ON workflows
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- ============ Realtime ============
ALTER TABLE forms REPLICA IDENTITY FULL;
ALTER TABLE form_fields REPLICA IDENTITY FULL;
ALTER TABLE submissions REPLICA IDENTITY FULL;
ALTER TABLE tasks REPLICA IDENTITY FULL;
ALTER TABLE workflows REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE forms;
ALTER PUBLICATION supabase_realtime ADD TABLE form_fields;
ALTER PUBLICATION supabase_realtime ADD TABLE submissions;
ALTER PUBLICATION supabase_realtime ADD TABLE tasks;
ALTER PUBLICATION supabase_realtime ADD TABLE workflows;
