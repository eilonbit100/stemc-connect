-- Drop the problematic policy that still has subqueries on the same table
DROP POLICY IF EXISTS "Students can view group members basic info" ON public.profiles;

-- Create a new policy using the security definer functions we created
CREATE POLICY "Students can view group members basic info"
ON public.profiles FOR SELECT
TO authenticated
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role) 
  AND role = 'student'::app_role
  AND is_active = true
  AND class_id IS NOT NULL
  AND group_number IS NOT NULL
  AND class_id = public.get_my_class_id()
  AND group_number = public.get_my_group_number()
);