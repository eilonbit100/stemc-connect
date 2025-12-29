-- ========================================
-- Stage 3: Production-Ready School System
-- ========================================

-- 1. Create classes table
CREATE TABLE public.classes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    school_year TEXT NOT NULL DEFAULT '2024-2025',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Create teacher_classes junction table
CREATE TABLE public.teacher_classes (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    teacher_id UUID NOT NULL,
    class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(teacher_id, class_id)
);

-- 3. Add class_id to profiles for students
ALTER TABLE public.profiles 
ADD COLUMN class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL;

-- 4. Create questions table
CREATE TABLE public.questions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 5. Create submission_status enum
CREATE TYPE public.answer_status AS ENUM ('draft', 'submitted', 'waiting_review', 'returned', 'approved');

-- 6. Create answers table (submissions per question)
CREATE TABLE public.answers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    student_note TEXT,
    status public.answer_status NOT NULL DEFAULT 'draft',
    feedback TEXT,
    grade INTEGER CHECK (grade >= 0 AND grade <= 100),
    grader_id UUID,
    submitted_at TIMESTAMP WITH TIME ZONE,
    graded_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(student_id, question_id)
);

-- 7. Create answer_files table
CREATE TABLE public.answer_files (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    answer_id UUID NOT NULL REFERENCES public.answers(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_type TEXT,
    file_size INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 8. Create storage bucket for submissions
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'submissions',
    'submissions',
    false,
    52428800, -- 50MB
    NULL -- Allow all file types
);

-- ========================================
-- Enable RLS on all new tables
-- ========================================
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_files ENABLE ROW LEVEL SECURITY;

-- ========================================
-- RLS Policies for classes
-- ========================================
CREATE POLICY "Admins can manage classes" ON public.classes
FOR ALL USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Teachers can view their classes" ON public.classes
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
        SELECT 1 FROM public.teacher_classes tc
        WHERE tc.class_id = classes.id AND tc.teacher_id = auth.uid()
    )
);

CREATE POLICY "Students can view their class" ON public.classes
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'student'::app_role) AND
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.user_id = auth.uid() AND p.class_id = classes.id
    )
);

-- ========================================
-- RLS Policies for teacher_classes
-- ========================================
CREATE POLICY "Admins can manage teacher_classes" ON public.teacher_classes
FOR ALL USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'admin'::app_role)
);

CREATE POLICY "Teachers can view their assignments" ON public.teacher_classes
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'teacher'::app_role) AND
    teacher_id = auth.uid()
);

-- ========================================
-- RLS Policies for questions
-- ========================================
CREATE POLICY "Admins can manage questions" ON public.questions
FOR ALL USING (
    is_user_active(auth.uid()) AND 
    (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

CREATE POLICY "Students can view active questions" ON public.questions
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'student'::app_role) AND
    is_active = true AND
    EXISTS (
        SELECT 1 FROM public.tasks t
        JOIN public.task_groups tg ON tg.id = t.task_group_id
        JOIN public.topics tp ON tp.id = tg.topic_id
        WHERE t.id = questions.task_id AND tp.is_enabled = true
    )
);

-- ========================================
-- RLS Policies for answers
-- ========================================
-- Students: own answers only
CREATE POLICY "Students can view their own answers" ON public.answers
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'student'::app_role) AND
    student_id = auth.uid()
);

CREATE POLICY "Students can insert their own answers" ON public.answers
FOR INSERT WITH CHECK (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'student'::app_role) AND
    student_id = auth.uid()
);

CREATE POLICY "Students can update their own draft/returned answers" ON public.answers
FOR UPDATE USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'student'::app_role) AND
    student_id = auth.uid() AND
    status IN ('draft', 'returned')
) WITH CHECK (
    student_id = auth.uid()
);

-- Teachers: students in their classes
CREATE POLICY "Teachers can view answers from their classes" ON public.answers
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
        SELECT 1 FROM public.profiles p
        JOIN public.teacher_classes tc ON tc.class_id = p.class_id
        WHERE p.user_id = answers.student_id AND tc.teacher_id = auth.uid()
    )
);

CREATE POLICY "Teachers can update answers for grading" ON public.answers
FOR UPDATE USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
        SELECT 1 FROM public.profiles p
        JOIN public.teacher_classes tc ON tc.class_id = p.class_id
        WHERE p.user_id = answers.student_id AND tc.teacher_id = auth.uid()
    )
);

-- Admins: full access
CREATE POLICY "Admins can manage all answers" ON public.answers
FOR ALL USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'admin'::app_role)
);

-- ========================================
-- RLS Policies for answer_files
-- ========================================
CREATE POLICY "Students can view their own files" ON public.answer_files
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    EXISTS (
        SELECT 1 FROM public.answers a
        WHERE a.id = answer_files.answer_id AND a.student_id = auth.uid()
    )
);

CREATE POLICY "Students can insert files for their answers" ON public.answer_files
FOR INSERT WITH CHECK (
    is_user_active(auth.uid()) AND 
    EXISTS (
        SELECT 1 FROM public.answers a
        WHERE a.id = answer_files.answer_id AND a.student_id = auth.uid()
    )
);

CREATE POLICY "Students can delete their own files" ON public.answer_files
FOR DELETE USING (
    is_user_active(auth.uid()) AND 
    EXISTS (
        SELECT 1 FROM public.answers a
        WHERE a.id = answer_files.answer_id 
        AND a.student_id = auth.uid()
        AND a.status IN ('draft', 'returned')
    )
);

CREATE POLICY "Teachers can view files from their classes" ON public.answer_files
FOR SELECT USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'teacher'::app_role) AND
    EXISTS (
        SELECT 1 FROM public.answers a
        JOIN public.profiles p ON p.user_id = a.student_id
        JOIN public.teacher_classes tc ON tc.class_id = p.class_id
        WHERE a.id = answer_files.answer_id AND tc.teacher_id = auth.uid()
    )
);

CREATE POLICY "Admins can manage all files" ON public.answer_files
FOR ALL USING (
    is_user_active(auth.uid()) AND 
    has_role(auth.uid(), 'admin'::app_role)
);

-- ========================================
-- Storage Policies for submissions bucket
-- ========================================
CREATE POLICY "Students can upload their own files" ON storage.objects
FOR INSERT WITH CHECK (
    bucket_id = 'submissions' AND
    auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Students can view their own files" ON storage.objects
FOR SELECT USING (
    bucket_id = 'submissions' AND
    auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Students can delete their own files" ON storage.objects
FOR DELETE USING (
    bucket_id = 'submissions' AND
    auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Teachers can view files from their students" ON storage.objects
FOR SELECT USING (
    bucket_id = 'submissions' AND
    is_user_active(auth.uid()) AND
    (has_role(auth.uid(), 'teacher'::app_role) OR has_role(auth.uid(), 'admin'::app_role))
);

-- ========================================
-- Triggers for updated_at
-- ========================================
CREATE TRIGGER update_classes_updated_at
    BEFORE UPDATE ON public.classes
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_questions_updated_at
    BEFORE UPDATE ON public.questions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_answers_updated_at
    BEFORE UPDATE ON public.answers
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ========================================
-- Seed Data: Sample classes
-- ========================================
INSERT INTO public.classes (id, name, school_year) VALUES
    ('11111111-1111-1111-1111-111111111111', 'ז1', '2024-2025'),
    ('22222222-2222-2222-2222-222222222222', 'ז2', '2024-2025'),
    ('33333333-3333-3333-3333-333333333333', 'ח1', '2024-2025'),
    ('44444444-4444-4444-4444-444444444444', 'ח2', '2024-2025');

-- ========================================
-- Seed Data: Questions for each task (2 per task)
-- ========================================
INSERT INTO public.questions (task_id, text, "order", is_active) 
SELECT 
    t.id as task_id,
    CASE 
        WHEN q.num = 1 THEN 'תאר/י את התהליך שביצעת במשימה זו ומה למדת ממנו'
        ELSE 'הסבר/י כיצד תוכל/י ליישם את הידע הזה בעתיד'
    END as text,
    q.num as "order",
    true as is_active
FROM public.tasks t
CROSS JOIN (SELECT 1 as num UNION SELECT 2) q;