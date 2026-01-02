-- Step 1: Drop the dangerous policy that allows anyone to insert notifications
DROP POLICY IF EXISTS "System can insert notifications" ON notifications;

-- Step 2: Update the trigger function to include detailed sender info
CREATE OR REPLACE FUNCTION public.notify_on_answer_submit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  student_name TEXT;
  student_group INTEGER;
  class_name TEXT;
  teacher_record RECORD;
  message_text TEXT;
BEGIN
  -- Only trigger when status changes to 'submitted' or 'waiting_review'
  IF NEW.status IN ('submitted', 'waiting_review') AND 
     (OLD.status IS NULL OR OLD.status NOT IN ('submitted', 'waiting_review')) THEN
    
    -- Get student details including group and class
    SELECT p.full_name, p.group_number, c.name 
    INTO student_name, student_group, class_name
    FROM profiles p
    LEFT JOIN classes c ON c.id = p.class_id
    WHERE p.user_id = NEW.student_id;
    
    -- Build message with group and student info
    message_text := 'הגשה חדשה מקבוצה ' || COALESCE(student_group::text, '?') || 
                    ' (' || COALESCE(student_name, 'תלמיד') || ')' ||
                    CASE WHEN class_name IS NOT NULL THEN ' - ' || class_name ELSE '' END;
    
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
        message_text,
        NEW.id
      );
    END LOOP;
    
    -- Also notify admins
    INSERT INTO notifications (user_id, type, title, message, related_id)
    SELECT user_id, 'new_submission', 'הגשה חדשה', message_text, NEW.id
    FROM profiles WHERE role = 'admin' AND is_active = true;
  END IF;
  
  RETURN NEW;
END;
$$;