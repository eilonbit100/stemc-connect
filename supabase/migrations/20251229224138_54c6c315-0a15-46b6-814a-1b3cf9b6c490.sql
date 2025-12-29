-- Add initial_password column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN initial_password text;

-- Add comment explaining the column purpose
COMMENT ON COLUMN public.profiles.initial_password IS 'Stores the initial/generic password set by admin when creating a user. Visible only to admins.';