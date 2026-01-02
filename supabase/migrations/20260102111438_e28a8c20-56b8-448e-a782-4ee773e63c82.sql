-- Add explicit SELECT policy for user_credentials (currently only has ALL policy)
CREATE POLICY "Admins can view credentials" 
ON public.user_credentials 
FOR SELECT 
USING (is_user_active(auth.uid()) AND has_role(auth.uid(), 'admin'::app_role));