-- Create table for group chat messages
CREATE TABLE public.group_chat_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  group_number INTEGER NOT NULL,
  sender_id UUID NOT NULL,
  message TEXT NOT NULL,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  block_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.group_chat_messages ENABLE ROW LEVEL SECURITY;

-- Students can view messages from their group (only non-blocked)
CREATE POLICY "Students can view their group messages"
ON public.group_chat_messages
FOR SELECT
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role)
  AND is_blocked = false
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid()
    AND p.class_id = group_chat_messages.class_id
    AND p.group_number = group_chat_messages.group_number
  )
);

-- Students can insert messages (will go through edge function for moderation)
CREATE POLICY "Students can insert messages"
ON public.group_chat_messages
FOR INSERT
WITH CHECK (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'student'::app_role)
  AND sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid()
    AND p.class_id = group_chat_messages.class_id
    AND p.group_number = group_chat_messages.group_number
  )
);

-- Teachers can view all messages from their classes (including blocked for monitoring)
CREATE POLICY "Teachers can view messages from their classes"
ON public.group_chat_messages
FOR SELECT
USING (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.teacher_id = auth.uid()
    AND tc.class_id = group_chat_messages.class_id
  )
);

-- Admins can manage all messages
CREATE POLICY "Admins can manage all messages"
ON public.group_chat_messages
FOR ALL
USING (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Create index for faster queries
CREATE INDEX idx_group_chat_class_group ON public.group_chat_messages(class_id, group_number, created_at DESC);

-- Enable realtime for this table
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_chat_messages;