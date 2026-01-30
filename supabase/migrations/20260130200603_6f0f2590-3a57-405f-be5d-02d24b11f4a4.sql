-- 1) Add sender_name column to group_chat_messages
ALTER TABLE public.group_chat_messages 
ADD COLUMN IF NOT EXISTS sender_name text;

-- 2) Create trigger function to auto-populate sender_name on INSERT
CREATE OR REPLACE FUNCTION public.set_chat_sender_name()
RETURNS TRIGGER AS $$
BEGIN
  -- Always fetch the name from profiles to prevent spoofing
  SELECT full_name INTO NEW.sender_name 
  FROM public.profiles 
  WHERE user_id = NEW.sender_id;
  
  -- Fallback if no profile found
  IF NEW.sender_name IS NULL THEN
    NEW.sender_name := 'משתמש';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 3) Create the trigger
DROP TRIGGER IF EXISTS set_sender_name_trigger ON public.group_chat_messages;
CREATE TRIGGER set_sender_name_trigger
  BEFORE INSERT ON public.group_chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_chat_sender_name();

-- 4) Backfill existing messages with sender names
UPDATE public.group_chat_messages m
SET sender_name = p.full_name
FROM public.profiles p
WHERE m.sender_id = p.user_id
  AND m.sender_name IS NULL;

-- 5) Create chat_bans table to fix console errors
CREATE TABLE IF NOT EXISTS public.chat_bans (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  group_number integer NOT NULL,
  banned_at timestamp with time zone NOT NULL DEFAULT now(),
  banned_until timestamp with time zone,
  ban_reason text,
  banned_by uuid,
  is_auto_ban boolean NOT NULL DEFAULT false,
  unbanned_at timestamp with time zone,
  unbanned_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 6) Enable RLS on chat_bans
ALTER TABLE public.chat_bans ENABLE ROW LEVEL SECURITY;

-- 7) RLS policies for chat_bans
CREATE POLICY "Admins can manage all bans"
  ON public.chat_bans
  FOR ALL
  USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Teachers can manage bans in their classes"
  ON public.chat_bans
  FOR ALL
  USING (
    is_user_active(auth.uid()) 
    AND has_role(auth.uid(), 'teacher'::app_role)
    AND EXISTS (
      SELECT 1 FROM teacher_classes tc
      WHERE tc.teacher_id = auth.uid() AND tc.class_id = chat_bans.class_id
    )
  );

CREATE POLICY "Students can view their own bans"
  ON public.chat_bans
  FOR SELECT
  USING (
    is_user_active(auth.uid()) 
    AND has_role(auth.uid(), 'student'::app_role)
    AND user_id = auth.uid()
  );

-- 8) Create index for faster ban lookups
CREATE INDEX IF NOT EXISTS idx_chat_bans_user_class_group 
  ON public.chat_bans(user_id, class_id, group_number)
  WHERE unbanned_at IS NULL;