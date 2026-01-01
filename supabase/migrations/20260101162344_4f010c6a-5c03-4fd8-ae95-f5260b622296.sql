-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL, -- 'new_submission', 'answer_reviewed', 'answer_returned'
  title TEXT NOT NULL,
  message TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  related_id UUID, -- answer_id or submission reference
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view their own notifications"
ON public.notifications
FOR SELECT
USING (auth.uid() = user_id AND is_user_active(auth.uid()));

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications"
ON public.notifications
FOR UPDATE
USING (auth.uid() = user_id AND is_user_active(auth.uid()));

-- Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications"
ON public.notifications
FOR DELETE
USING (auth.uid() = user_id AND is_user_active(auth.uid()));

-- System can insert notifications (via triggers)
CREATE POLICY "System can insert notifications"
ON public.notifications
FOR INSERT
WITH CHECK (true);

-- Create function to notify teacher when answer is submitted
CREATE OR REPLACE FUNCTION public.notify_on_answer_submit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  student_name TEXT;
  teacher_record RECORD;
BEGIN
  -- Only trigger when status changes to 'submitted' or 'waiting_review'
  IF NEW.status IN ('submitted', 'waiting_review') AND 
     (OLD.status IS NULL OR OLD.status NOT IN ('submitted', 'waiting_review')) THEN
    
    -- Get student name
    SELECT full_name INTO student_name FROM profiles WHERE user_id = NEW.student_id;
    
    -- Notify all teachers of the student's class
    FOR teacher_record IN 
      SELECT tc.teacher_id 
      FROM teacher_classes tc
      JOIN profiles p ON p.class_id = tc.class_id
      WHERE p.user_id = NEW.student_id
    LOOP
      INSERT INTO notifications (user_id, type, title, message, related_id)
      VALUES (
        teacher_record.teacher_id,
        'new_submission',
        'הגשה חדשה',
        'התקבלה הגשה חדשה מ' || COALESCE(student_name, 'תלמיד'),
        NEW.id
      );
    END LOOP;
    
    -- Also notify admins
    INSERT INTO notifications (user_id, type, title, message, related_id)
    SELECT user_id, 'new_submission', 'הגשה חדשה', 
           'התקבלה הגשה חדשה מ' || COALESCE(student_name, 'תלמיד'), NEW.id
    FROM profiles WHERE role = 'admin' AND is_active = true;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create function to notify student when answer is reviewed
CREATE OR REPLACE FUNCTION public.notify_on_answer_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Notify when status changes to 'approved' or 'returned'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    INSERT INTO notifications (user_id, type, title, message, related_id)
    VALUES (
      NEW.student_id,
      'answer_reviewed',
      'התשובה אושרה! ✅',
      CASE WHEN NEW.grade IS NOT NULL 
        THEN 'התשובה שלך אושרה עם ציון ' || NEW.grade
        ELSE 'התשובה שלך אושרה'
      END,
      NEW.id
    );
  ELSIF NEW.status = 'returned' AND OLD.status != 'returned' THEN
    INSERT INTO notifications (user_id, type, title, message, related_id)
    VALUES (
      NEW.student_id,
      'answer_returned',
      'התשובה הוחזרה לתיקון',
      COALESCE('משוב: ' || NEW.feedback, 'התשובה שלך הוחזרה לתיקון'),
      NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create triggers
CREATE TRIGGER on_answer_submit
  AFTER INSERT OR UPDATE ON public.answers
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_answer_submit();

CREATE TRIGGER on_answer_review
  AFTER UPDATE ON public.answers
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_answer_review();

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;