-- Add unique constraint for student_id and question_id combination
ALTER TABLE answers 
ADD CONSTRAINT answers_student_question_unique 
UNIQUE (student_id, question_id);

-- Create function to sync answers to group members
CREATE OR REPLACE FUNCTION sync_answer_to_group_members()
RETURNS TRIGGER AS $$
DECLARE
  member_id uuid;
  submitter_class_id uuid;
  submitter_group_number integer;
BEGIN
  -- Only trigger when status changes to 'submitted'
  IF NEW.status = 'submitted' AND (OLD.status IS NULL OR OLD.status != 'submitted') THEN
    
    -- Get the submitter's class and group
    SELECT class_id, group_number 
    INTO submitter_class_id, submitter_group_number
    FROM profiles 
    WHERE user_id = NEW.student_id;
    
    -- Only proceed if the submitter is in a group
    IF submitter_group_number IS NOT NULL AND submitter_class_id IS NOT NULL THEN
      
      -- Loop through all group members (excluding the submitter)
      FOR member_id IN 
        SELECT user_id 
        FROM profiles 
        WHERE class_id = submitter_class_id 
          AND group_number = submitter_group_number 
          AND is_active = true 
          AND user_id != NEW.student_id
      LOOP
        -- Insert or update answer for this group member
        INSERT INTO answers (
          student_id,
          question_id,
          task_id,
          task_group_id,
          student_note,
          status,
          submitted_at
        ) VALUES (
          member_id,
          NEW.question_id,
          NEW.task_id,
          NEW.task_group_id,
          NEW.student_note,
          'submitted',
          NEW.submitted_at
        )
        ON CONFLICT (student_id, question_id) 
        DO UPDATE SET
          student_note = EXCLUDED.student_note,
          status = 'submitted',
          submitted_at = EXCLUDED.submitted_at,
          updated_at = now()
        WHERE answers.status IN ('draft', 'returned');
        -- Don't overwrite if already submitted/approved
        
      END LOOP;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for UPDATE (when status changes to submitted)
CREATE TRIGGER sync_answer_to_group_trigger
  AFTER UPDATE OF status ON answers
  FOR EACH ROW
  WHEN (NEW.status = 'submitted' AND OLD.status != 'submitted')
  EXECUTE FUNCTION sync_answer_to_group_members();

-- Create trigger for INSERT (when inserted directly with submitted status)
CREATE TRIGGER sync_answer_to_group_on_insert_trigger
  AFTER INSERT ON answers
  FOR EACH ROW
  WHEN (NEW.status = 'submitted')
  EXECUTE FUNCTION sync_answer_to_group_members();