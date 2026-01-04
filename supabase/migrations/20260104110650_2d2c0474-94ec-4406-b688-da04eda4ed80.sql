-- Create teacher permissions table
CREATE TABLE public.teacher_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL UNIQUE,
  can_manage_questions boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.teacher_permissions ENABLE ROW LEVEL SECURITY;

-- Only admins can manage permissions
CREATE POLICY "Admins can manage teacher permissions"
ON public.teacher_permissions
FOR ALL
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'));

-- Teachers can view their own permissions
CREATE POLICY "Teachers can view their own permissions"
ON public.teacher_permissions
FOR SELECT
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'teacher') AND teacher_id = auth.uid());

-- Create trigger for updated_at
CREATE TRIGGER update_teacher_permissions_updated_at
BEFORE UPDATE ON public.teacher_permissions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Update questions RLS policy to check teacher permissions
DROP POLICY IF EXISTS "Admins can manage questions" ON public.questions;

CREATE POLICY "Admins can manage questions"
ON public.questions
FOR ALL
USING (
  is_user_active(auth.uid()) AND (
    has_role(auth.uid(), 'admin') OR 
    (
      has_role(auth.uid(), 'teacher') AND 
      EXISTS (
        SELECT 1 FROM public.teacher_permissions tp 
        WHERE tp.teacher_id = auth.uid() AND tp.can_manage_questions = true
      )
    )
  )
);