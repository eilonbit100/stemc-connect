-- Add last_seen_at column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

-- Create RLS policy for students to view group members' basic info
-- First drop if exists to avoid conflicts
DROP POLICY IF EXISTS "Students can view group members basic info" ON public.profiles;

-- Create policy that allows students to see profiles of members in their same class and group
CREATE POLICY "Students can view group members basic info"
ON public.profiles FOR SELECT
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role)
  AND role = 'student'
  AND is_active = true
  AND class_id IS NOT NULL
  AND group_number IS NOT NULL
  AND class_id = (SELECT p.class_id FROM profiles p WHERE p.user_id = auth.uid())
  AND group_number = (SELECT p.group_number FROM profiles p WHERE p.user_id = auth.uid())
);