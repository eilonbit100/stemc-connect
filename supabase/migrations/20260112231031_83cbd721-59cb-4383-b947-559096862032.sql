-- Add is_open_mode column to profiles table
-- When true, student has access to all topics and questions without progression restrictions
ALTER TABLE public.profiles 
ADD COLUMN is_open_mode boolean NOT NULL DEFAULT false;

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.is_open_mode IS 
  'When true, student has access to all topics and questions without progression restrictions';