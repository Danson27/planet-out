
-- Courses
CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  professor TEXT,
  schedule TEXT,
  color TEXT NOT NULL DEFAULT '#6366f1',
  kind TEXT NOT NULL DEFAULT 'enrolled' CHECK (kind IN ('enrolled','tutoring')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own courses select" ON public.courses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own courses insert" ON public.courses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own courses update" ON public.courses FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own courses delete" ON public.courses FOR DELETE USING (auth.uid() = user_id);

-- Assignments
CREATE TABLE public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo','in_progress','completed')),
  file_path TEXT,
  file_name TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own a select" ON public.assignments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own a insert" ON public.assignments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own a update" ON public.assignments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own a delete" ON public.assignments FOR DELETE USING (auth.uid() = user_id);

-- Makeup lessons
CREATE TABLE public.makeup_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  date_missed DATE NOT NULL,
  topic TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','caught_up')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.makeup_lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own m select" ON public.makeup_lessons FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "own m insert" ON public.makeup_lessons FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own m update" ON public.makeup_lessons FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "own m delete" ON public.makeup_lessons FOR DELETE USING (auth.uid() = user_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER t_courses_updated BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_assignments_updated BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t_makeup_updated BEFORE UPDATE ON public.makeup_lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket (private) for assignment files
INSERT INTO storage.buckets (id, name, public) VALUES ('assignment-files','assignment-files', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "users read own files" ON storage.objects FOR SELECT
  USING (bucket_id = 'assignment-files' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users upload own files" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'assignment-files' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users update own files" ON storage.objects FOR UPDATE
  USING (bucket_id = 'assignment-files' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "users delete own files" ON storage.objects FOR DELETE
  USING (bucket_id = 'assignment-files' AND auth.uid()::text = (storage.foldername(name))[1]);
