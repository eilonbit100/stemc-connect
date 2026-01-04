-- Create table for group topic selections
CREATE TABLE public.group_topic_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  group_number INTEGER NOT NULL,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  task_group_id UUID NOT NULL REFERENCES public.task_groups(id) ON DELETE CASCADE,
  selected_by UUID NOT NULL,
  is_locked BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Prevent duplicate selections - same group can't select same task_group twice
  UNIQUE(class_id, group_number, task_group_id)
);

-- Enable RLS
ALTER TABLE public.group_topic_selections ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Students can view their group's selections
CREATE POLICY "Students can view their group selections"
ON public.group_topic_selections
FOR SELECT
USING (
  is_user_active(auth.uid()) 
  AND has_role(auth.uid(), 'student'::app_role)
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid()
    AND p.class_id = group_topic_selections.class_id
    AND p.group_number = group_topic_selections.group_number
  )
);

-- Students can insert selections for their group (max 2 per topic)
CREATE POLICY "Students can insert group selections"
ON public.group_topic_selections
FOR INSERT
WITH CHECK (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'student'::app_role)
  AND selected_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid()
    AND p.class_id = group_topic_selections.class_id
    AND p.group_number = group_topic_selections.group_number
  )
  -- Check that group doesn't already have 2 selections for this topic
  AND (
    SELECT COUNT(*) FROM group_topic_selections gs
    WHERE gs.class_id = group_topic_selections.class_id
    AND gs.group_number = group_topic_selections.group_number
    AND gs.topic_id = group_topic_selections.topic_id
  ) < 2
);

-- Teachers can view selections from their classes
CREATE POLICY "Teachers can view class selections"
ON public.group_topic_selections
FOR SELECT
USING (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.teacher_id = auth.uid()
    AND tc.class_id = group_topic_selections.class_id
  )
);

-- Teachers can delete/reset selections for their classes
CREATE POLICY "Teachers can delete class selections"
ON public.group_topic_selections
FOR DELETE
USING (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'teacher'::app_role)
  AND EXISTS (
    SELECT 1 FROM teacher_classes tc
    WHERE tc.teacher_id = auth.uid()
    AND tc.class_id = group_topic_selections.class_id
  )
);

-- Admins can manage all selections
CREATE POLICY "Admins can manage all selections"
ON public.group_topic_selections
FOR ALL
USING (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Create index for faster queries
CREATE INDEX idx_group_selections_lookup 
ON public.group_topic_selections(class_id, group_number, topic_id);