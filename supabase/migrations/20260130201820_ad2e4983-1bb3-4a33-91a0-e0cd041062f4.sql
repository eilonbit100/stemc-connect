-- Drop the problematic policy that causes infinite recursion
DROP POLICY IF EXISTS "Students can view group members basic info" ON public.profiles;

-- Create security definer functions to get user's class_id and group_number without triggering RLS
CREATE OR REPLACE FUNCTION public.get_my_class_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT class_id FROM public.profiles WHERE user_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_my_group_number()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT group_number FROM public.profiles WHERE user_id = auth.uid()
$$;

-- Create the policy using the security definer functions to avoid recursion
CREATE POLICY "Students can view group members basic info"
ON public.profiles FOR SELECT
TO authenticated
USING (
  -- User can see their own profile
  user_id = auth.uid()
  OR
  -- User can see profiles of group members (same class and group)
  (
    class_id = public.get_my_class_id()
    AND group_number = public.get_my_group_number()
    AND public.get_my_group_number() IS NOT NULL
  )
);