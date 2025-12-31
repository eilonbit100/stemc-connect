-- Add new columns to questions table for supporting both questions and videos
ALTER TABLE public.questions 
ADD COLUMN IF NOT EXISTS title text,
ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'question',
ADD COLUMN IF NOT EXISTS video_url text;

-- Add check constraint for type
ALTER TABLE public.questions 
ADD CONSTRAINT questions_type_check CHECK (type IN ('question', 'video'));