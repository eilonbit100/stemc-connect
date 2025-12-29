-- Create submission status enum
CREATE TYPE public.submission_status AS ENUM ('not_submitted', 'pending_review', 'returned', 'approved');

-- Create topics table
CREATE TABLE public.topics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '📚',
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  coming_soon_text TEXT DEFAULT 'בקרוב',
  "order" INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create task_groups table
CREATE TABLE public.task_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '📋',
  "order" INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tasks table
CREATE TABLE public.tasks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_group_id UUID NOT NULL REFERENCES public.task_groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create submissions table (basic skeleton for status tracking)
CREATE TABLE public.submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  status submission_status NOT NULL DEFAULT 'not_submitted',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(task_id, student_id)
);

-- Enable RLS on all tables
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

-- RLS for topics: active students can view all topics
CREATE POLICY "Active students can view topics"
ON public.topics
FOR SELECT
USING (
  is_user_active(auth.uid()) AND has_role(auth.uid(), 'student'::app_role)
);

-- Admins and teachers can manage topics
CREATE POLICY "Admins can manage topics"
ON public.topics
FOR ALL
USING (
  is_user_active(auth.uid()) AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- RLS for task_groups: students can view only from enabled topics
CREATE POLICY "Students can view task groups from enabled topics"
ON public.task_groups
FOR SELECT
USING (
  is_user_active(auth.uid()) AND has_role(auth.uid(), 'student'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.topics t 
    WHERE t.id = topic_id AND t.is_enabled = true
  )
);

-- Admins and teachers can manage task groups
CREATE POLICY "Admins can manage task groups"
ON public.task_groups
FOR ALL
USING (
  is_user_active(auth.uid()) AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- RLS for tasks: students can view only from enabled topics
CREATE POLICY "Students can view tasks from enabled topics"
ON public.tasks
FOR SELECT
USING (
  is_user_active(auth.uid()) AND has_role(auth.uid(), 'student'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.task_groups tg
    JOIN public.topics t ON t.id = tg.topic_id
    WHERE tg.id = task_group_id AND t.is_enabled = true
  )
);

-- Admins and teachers can manage tasks
CREATE POLICY "Admins can manage tasks"
ON public.tasks
FOR ALL
USING (
  is_user_active(auth.uid()) AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- RLS for submissions: students can view/manage only their own
CREATE POLICY "Students can view their own submissions"
ON public.submissions
FOR SELECT
USING (auth.uid() = student_id AND is_user_active(auth.uid()));

CREATE POLICY "Students can insert their own submissions"
ON public.submissions
FOR INSERT
WITH CHECK (auth.uid() = student_id AND is_user_active(auth.uid()));

CREATE POLICY "Students can update their own submissions"
ON public.submissions
FOR UPDATE
USING (auth.uid() = student_id AND is_user_active(auth.uid()));

-- Admins and teachers can view all submissions
CREATE POLICY "Admins can view all submissions"
ON public.submissions
FOR SELECT
USING (
  is_user_active(auth.uid()) AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Admins and teachers can update submissions (for grading)
CREATE POLICY "Admins can update submissions"
ON public.submissions
FOR UPDATE
USING (
  is_user_active(auth.uid()) AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Create triggers for updated_at
CREATE TRIGGER update_topics_updated_at
BEFORE UPDATE ON public.topics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_task_groups_updated_at
BEFORE UPDATE ON public.task_groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_submissions_updated_at
BEFORE UPDATE ON public.submissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert seed data: Topics
INSERT INTO public.topics (name, icon, is_enabled, coming_soon_text, "order") VALUES
('חלל', '🚀', true, NULL, 1),
('רפואה', '🧬', false, 'בקרוב', 2),
('אדריכלות', '🏛️', false, 'בקרוב', 3),
('סייבר', '🔐', false, 'בקרוב', 4);

-- Get the space topic ID and insert task groups
DO $$
DECLARE
  space_topic_id UUID;
  mandatory_group_id UUID;
  science_group_id UUID;
  technology_group_id UUID;
  engineering_group_id UUID;
  math_group_id UUID;
BEGIN
  SELECT id INTO space_topic_id FROM public.topics WHERE name = 'חלל';
  
  -- Insert task groups
  INSERT INTO public.task_groups (topic_id, name, icon, "order") VALUES
  (space_topic_id, 'משימת חובה', '⭐', 1) RETURNING id INTO mandatory_group_id;
  
  INSERT INTO public.task_groups (topic_id, name, icon, "order") VALUES
  (space_topic_id, 'Science', '🔬', 2) RETURNING id INTO science_group_id;
  
  INSERT INTO public.task_groups (topic_id, name, icon, "order") VALUES
  (space_topic_id, 'Technology', '💻', 3) RETURNING id INTO technology_group_id;
  
  INSERT INTO public.task_groups (topic_id, name, icon, "order") VALUES
  (space_topic_id, 'Engineering', '⚙️', 4) RETURNING id INTO engineering_group_id;
  
  INSERT INTO public.task_groups (topic_id, name, icon, "order") VALUES
  (space_topic_id, 'Math', '📐', 5) RETURNING id INTO math_group_id;
  
  -- Insert tasks for each group
  -- Mandatory tasks
  INSERT INTO public.tasks (task_group_id, title, description, "order") VALUES
  (mandatory_group_id, 'הכרות עם הפרויקט', 'צפייה בסרטון הקדמה וכתיבת תגובה', 1),
  (mandatory_group_id, 'בחירת נושא מחקר', 'בחירת נושא מחקר אישי בתחום החלל', 2);
  
  -- Science tasks
  INSERT INTO public.tasks (task_group_id, title, description, "order") VALUES
  (science_group_id, 'מערכת השמש', 'מחקר על כוכבי הלכת במערכת השמש', 1),
  (science_group_id, 'כוכבים וגלקסיות', 'לימוד על סוגי כוכבים ומחזור חייהם', 2),
  (science_group_id, 'חיים בחלל', 'חקירת האפשרות לחיים מחוץ לכדור הארץ', 3);
  
  -- Technology tasks
  INSERT INTO public.tasks (task_group_id, title, description, "order") VALUES
  (technology_group_id, 'לוויינים', 'לימוד על סוגי לוויינים ושימושיהם', 1),
  (technology_group_id, 'טלסקופים', 'הכרות עם טלסקופים מפורסמים', 2),
  (technology_group_id, 'תקשורת בחלל', 'איך מתקשרים עם חלליות?', 3);
  
  -- Engineering tasks
  INSERT INTO public.tasks (task_group_id, title, description, "order") VALUES
  (engineering_group_id, 'בניית רקטה', 'עקרונות הנדסיים של רקטות', 1),
  (engineering_group_id, 'תחנת החלל', 'תכנון והנדסה של תחנת החלל הבינלאומית', 2),
  (engineering_group_id, 'חליפות חלל', 'הנדסת חליפות חלל והגנה על אסטרונאוטים', 3);
  
  -- Math tasks
  INSERT INTO public.tasks (task_group_id, title, description, "order") VALUES
  (math_group_id, 'מסלולי לוויינים', 'חישוב מסלולים אליפטיים', 1),
  (math_group_id, 'מרחקים בחלל', 'יחידות מידה ומרחקים ביקום', 2),
  (math_group_id, 'כוח הכבידה', 'חישובי כוח כבידה ומסה', 3);
END $$;