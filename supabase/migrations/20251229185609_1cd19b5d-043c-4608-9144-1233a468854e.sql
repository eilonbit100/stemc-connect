-- Add RLS policy for teachers to view students from their assigned classes
CREATE POLICY "Teachers can view students from their classes"
ON public.profiles
FOR SELECT
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'teacher'::app_role) 
  AND role = 'student'::app_role
  AND class_id IN (
    SELECT tc.class_id 
    FROM teacher_classes tc 
    WHERE tc.teacher_id = auth.uid()
  )
);