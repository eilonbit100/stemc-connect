-- Ensure group_number has proper validation (3 digit number: 100-999)
ALTER TABLE public.profiles 
ADD CONSTRAINT profiles_group_number_check 
CHECK (group_number IS NULL OR (group_number >= 100 AND group_number <= 999));

-- Create index for efficient group queries
CREATE INDEX IF NOT EXISTS idx_profiles_class_group ON public.profiles(class_id, group_number);

-- Create a function to get group members for a student
CREATE OR REPLACE FUNCTION public.get_group_member_ids(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p2.user_id
  FROM profiles p1
  JOIN profiles p2 ON p1.class_id = p2.class_id 
                   AND p1.group_number = p2.group_number
                   AND p1.group_number IS NOT NULL
  WHERE p1.user_id = _user_id
    AND p2.is_active = true
$$;

-- Update RLS policy for answers to allow viewing group members' answers
DROP POLICY IF EXISTS "Students can view their own answers" ON public.answers;
CREATE POLICY "Students can view their group answers" 
ON public.answers 
FOR SELECT 
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND (
    student_id = auth.uid() 
    OR student_id IN (SELECT get_group_member_ids(auth.uid()))
  )
);