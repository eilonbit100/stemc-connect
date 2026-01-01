-- Add task_group_id column to questions table
ALTER TABLE public.questions 
ADD COLUMN task_group_id uuid REFERENCES public.task_groups(id) ON DELETE CASCADE;

-- Create index for the new column
CREATE INDEX idx_questions_task_group_id ON public.questions(task_group_id);

-- Make task_id nullable since questions can now be directly under task_groups
ALTER TABLE public.questions 
ALTER COLUMN task_id DROP NOT NULL;

-- Update RLS policy for students to view questions from their task groups
DROP POLICY IF EXISTS "Students can view active questions" ON public.questions;

CREATE POLICY "Students can view active questions" 
ON public.questions 
FOR SELECT 
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND is_active = true 
  AND (
    -- Questions linked via task_group_id
    (task_group_id IS NOT NULL AND EXISTS (
      SELECT 1
      FROM task_groups tg
      JOIN topics tp ON tp.id = tg.topic_id
      WHERE tg.id = questions.task_group_id AND tp.is_enabled = true
    ))
    OR
    -- Legacy: Questions linked via task_id
    (task_id IS NOT NULL AND EXISTS (
      SELECT 1
      FROM tasks t
      JOIN task_groups tg ON tg.id = t.task_group_id
      JOIN topics tp ON tp.id = tg.topic_id
      WHERE t.id = questions.task_id AND tp.is_enabled = true
    ))
  )
);