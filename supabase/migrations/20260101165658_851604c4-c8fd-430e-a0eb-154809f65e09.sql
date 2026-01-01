-- Remove initial_password column - passwords should not be stored in plain text
ALTER TABLE public.profiles DROP COLUMN IF EXISTS initial_password;