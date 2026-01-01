-- Remove teacher viewing policy for regular messages
DROP POLICY IF EXISTS "Teachers can view messages from their classes" ON public.group_chat_messages;

-- Teachers can only view blocked messages (for review)
CREATE POLICY "Teachers can view blocked messages from their classes" 
ON public.group_chat_messages 
FOR SELECT 
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'teacher') 
  AND is_blocked = true
  AND EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.teacher_id = auth.uid() AND tc.class_id = group_chat_messages.class_id
  )
);