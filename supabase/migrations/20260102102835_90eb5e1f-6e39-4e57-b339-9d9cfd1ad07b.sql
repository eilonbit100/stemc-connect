-- Add username column (unique, for login)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS username TEXT UNIQUE;

-- Add initial_password column (to store auto-generated password)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS initial_password TEXT;

-- Create index on username for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);