-- Create teacher topic permissions table
CREATE TABLE public.teacher_topic_permissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID NOT NULL,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(teacher_id, topic_id)
);

-- Enable RLS
ALTER TABLE public.teacher_topic_permissions ENABLE ROW LEVEL SECURITY;

-- Admins can manage all topic permissions
CREATE POLICY "Admins can manage teacher topic permissions"
ON public.teacher_topic_permissions
FOR ALL
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'::app_role));

-- Teachers can view their own topic permissions
CREATE POLICY "Teachers can view their own topic permissions"
ON public.teacher_topic_permissions
FOR SELECT
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'teacher'::app_role) AND teacher_id = auth.uid());

-- Update questions policy to check topic permissions
DROP POLICY IF EXISTS "Admins can manage questions" ON public.questions;

CREATE POLICY "Admins and authorized teachers can manage questions"
ON public.questions
FOR ALL
USING (
  is_user_active(auth.uid()) AND (
    has_role(auth.uid(), 'admin'::app_role) OR
    (
      has_role(auth.uid(), 'teacher'::app_role) AND
      (
        -- Check if teacher has permission for the question's topic via task_group
        (task_group_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM task_groups tg
          JOIN teacher_topic_permissions ttp ON ttp.topic_id = tg.topic_id
          WHERE tg.id = questions.task_group_id AND ttp.teacher_id = auth.uid()
        ))
        OR
        -- Check if teacher has permission for the question's topic via task
        (task_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM tasks t
          JOIN task_groups tg ON tg.id = t.task_group_id
          JOIN teacher_topic_permissions ttp ON ttp.topic_id = tg.topic_id
          WHERE t.id = questions.task_id AND ttp.teacher_id = auth.uid()
        ))
      )
    )
  )
);