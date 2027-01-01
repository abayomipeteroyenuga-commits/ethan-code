-- Ethan Code learner-owned cloud project storage
-- Safe additive migration. Project ownership is enforced by Neon Auth RLS.
CREATE TABLE IF NOT EXISTS public.ethan_code_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL DEFAULT auth.user_id(),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 120),
  project_type text NOT NULL CHECK (project_type IN ('web', 'python')),
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ethan_code_projects_content_size CHECK (pg_column_size(content) <= 500000)
);
CREATE INDEX IF NOT EXISTS ethan_code_projects_owner_updated_idx
  ON public.ethan_code_projects (user_id, updated_at DESC);
ALTER TABLE public.ethan_code_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY ethan_code_projects_read_own ON public.ethan_code_projects
  FOR SELECT TO authenticated USING (user_id = auth.user_id());
CREATE POLICY ethan_code_projects_insert_own ON public.ethan_code_projects
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.user_id());
CREATE POLICY ethan_code_projects_update_own ON public.ethan_code_projects
  FOR UPDATE TO authenticated USING (user_id = auth.user_id()) WITH CHECK (user_id = auth.user_id());
CREATE POLICY ethan_code_projects_delete_own ON public.ethan_code_projects
  FOR DELETE TO authenticated USING (user_id = auth.user_id());

GRANT SELECT, INSERT, UPDATE ON public.ethan_code_projects TO authenticated;
