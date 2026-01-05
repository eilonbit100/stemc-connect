-- Fix infinite recursion in RLS policy for group_topic_selections by removing self-referential COUNT
-- and enforcing the 2-selections rule with a trigger instead.

-- 1) Replace INSERT policy (remove COUNT(*) subquery that causes recursion)
DROP POLICY IF EXISTS "Students can insert group selections" ON public.group_topic_selections;

CREATE POLICY "Students can insert group selections"
ON public.group_topic_selections
FOR INSERT
WITH CHECK (
  is_user_active(auth.uid())
  AND has_role(auth.uid(), 'student'::app_role)
  AND selected_by = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.user_id = auth.uid()
      AND p.class_id = group_topic_selections.class_id
      AND p.group_number = group_topic_selections.group_number
  )
);

-- 2) Enforce max 2 selections per (class_id, group_number, topic_id) via trigger
CREATE OR REPLACE FUNCTION public.enforce_max_two_group_topic_selections()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  selection_count integer;
BEGIN
  SELECT count(*)
  INTO selection_count
  FROM public.group_topic_selections
  WHERE class_id = NEW.class_id
    AND group_number = NEW.group_number
    AND topic_id = NEW.topic_id;

  IF selection_count >= 2 THEN
    RAISE EXCEPTION 'Cannot select more than 2 task groups for this topic'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_max_two_group_topic_selections ON public.group_topic_selections;

CREATE TRIGGER trg_enforce_max_two_group_topic_selections
BEFORE INSERT ON public.group_topic_selections
FOR EACH ROW
EXECUTE FUNCTION public.enforce_max_two_group_topic_selections();
