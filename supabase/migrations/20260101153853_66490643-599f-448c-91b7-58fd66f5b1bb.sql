-- Make task_id nullable in answers table
ALTER TABLE public.answers 
ALTER COLUMN task_id DROP NOT NULL;

-- Add task_group_id column to answers table
ALTER TABLE public.answers 
ADD COLUMN task_group_id uuid REFERENCES public.task_groups(id) ON DELETE CASCADE;

-- Add constraint to ensure at least one of task_id or task_group_id is set
ALTER TABLE public.answers 
ADD CONSTRAINT answers_task_or_group_check 
CHECK (task_id IS NOT NULL OR task_group_id IS NOT NULL);

-- Create index for task_group_id queries
CREATE INDEX idx_answers_task_group_id ON public.answers(task_group_id);

-- Update RLS policies to include task_group_id support
-- Students can view their own answers (updated)
DROP POLICY IF EXISTS "Students can view their own answers" ON public.answers;
CREATE POLICY "Students can view their own answers" 
ON public.answers 
FOR SELECT 
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND (student_id = auth.uid())
);

-- Students can insert their own answers (updated)
DROP POLICY IF EXISTS "Students can insert their own answers" ON public.answers;
CREATE POLICY "Students can insert their own answers" 
ON public.answers 
FOR INSERT 
WITH CHECK (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND (student_id = auth.uid())
);

-- Students can update their own draft/returned answers (updated)
DROP POLICY IF EXISTS "Students can update their own draft/returned answers" ON public.answers;
CREATE POLICY "Students can update their own draft/returned answers" 
ON public.answers 
FOR UPDATE 
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND (student_id = auth.uid()) 
  AND (status = ANY (ARRAY['draft'::answer_status, 'returned'::answer_status]))
)
WITH CHECK (student_id = auth.uid());