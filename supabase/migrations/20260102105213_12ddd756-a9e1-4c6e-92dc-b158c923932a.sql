-- Step 1: Create user_credentials table for sensitive login data (admin-only access)
CREATE TABLE public.user_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  initial_password text,
  created_at timestamptz DEFAULT now()
);

-- Step 2: Enable RLS - only admins can access
ALTER TABLE public.user_credentials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can manage credentials"
ON public.user_credentials FOR ALL
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'::app_role));

-- Step 3: Migrate existing data from profiles
INSERT INTO public.user_credentials (user_id, username, initial_password)
SELECT user_id, username, initial_password 
FROM public.profiles
WHERE username IS NOT NULL;

-- Step 4: Remove sensitive columns from profiles table
ALTER TABLE public.profiles DROP COLUMN IF EXISTS username;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS initial_password;

-- Step 5: Add policies for students to delete draft submissions
CREATE POLICY "Students can delete draft submissions"
ON public.submissions FOR DELETE
USING (auth.uid() = student_id AND is_user_active(auth.uid()) AND status = 'not_submitted');

-- Step 6: Add policies for students to edit/delete recent chat messages (5 minutes)
CREATE POLICY "Students can update recent messages"
ON public.group_chat_messages FOR UPDATE
USING (
  is_user_active(auth.uid()) AND 
  has_role(auth.uid(), 'student'::app_role) AND 
  sender_id = auth.uid() AND 
  is_blocked = false AND 
  created_at > now() - interval '5 minutes'
);

CREATE POLICY "Students can delete recent messages"
ON public.group_chat_messages FOR DELETE
USING (
  is_user_active(auth.uid()) AND 
  has_role(auth.uid(), 'student'::app_role) AND 
  sender_id = auth.uid() AND 
  is_blocked = false AND 
  created_at > now() - interval '5 minutes'
);