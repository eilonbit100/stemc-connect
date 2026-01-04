-- Update task_groups policy to check topic permissions for teachers
DROP POLICY IF EXISTS "Admins can manage task groups" ON public.task_groups;

CREATE POLICY "Admins and authorized teachers can manage task groups"
ON public.task_groups
FOR ALL
USING (
  is_user_active(auth.uid()) AND (
    has_role(auth.uid(), 'admin'::app_role) OR
    (
      has_role(auth.uid(), 'teacher'::app_role) AND
      EXISTS (
        SELECT 1 FROM teacher_topic_permissions ttp
        WHERE ttp.topic_id = task_groups.topic_id AND ttp.teacher_id = auth.uid()
      )
    )
  )
);

-- Update tasks policy to check topic permissions for teachers
DROP POLICY IF EXISTS "Admins can manage tasks" ON public.tasks;

CREATE POLICY "Admins and authorized teachers can manage tasks"
ON public.tasks
FOR ALL
USING (
  is_user_active(auth.uid()) AND (
    has_role(auth.uid(), 'admin'::app_role) OR
    (
      has_role(auth.uid(), 'teacher'::app_role) AND
      EXISTS (
        SELECT 1 FROM task_groups tg
        JOIN teacher_topic_permissions ttp ON ttp.topic_id = tg.topic_id
        WHERE tg.id = tasks.task_group_id AND ttp.teacher_id = auth.uid()
      )
    )
  )
);