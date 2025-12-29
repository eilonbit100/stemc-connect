-- Add group_number column to profiles for student groups within classes
ALTER TABLE public.profiles 
ADD COLUMN group_number integer DEFAULT NULL;

-- Add comment to explain the column
COMMENT ON COLUMN public.profiles.group_number IS 'Group number within the class for collaborative work';