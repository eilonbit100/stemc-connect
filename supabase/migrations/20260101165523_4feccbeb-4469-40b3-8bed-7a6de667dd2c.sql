-- Fix Storage policies: Teachers can only view files from their classes, Admins can view all

-- Drop existing teacher policy
DROP POLICY IF EXISTS "Teachers can view files from their students" ON storage.objects;

-- Create policy for Admins to view ALL files
CREATE POLICY "Admins can view all files" ON storage.objects
FOR SELECT USING (
    bucket_id = 'submissions' AND
    is_user_active(auth.uid()) AND
    has_role(auth.uid(), 'admin')
);

-- Create policy for Teachers to view ONLY files from their classes
CREATE POLICY "Teachers can view files from their classes only" ON storage.objects
FOR SELECT USING (
    bucket_id = 'submissions' AND
    is_user_active(auth.uid()) AND
    has_role(auth.uid(), 'teacher') AND
    EXISTS (
        SELECT 1 FROM profiles p
        JOIN teacher_classes tc ON tc.class_id = p.class_id
        WHERE p.user_id::text = (storage.foldername(name))[1]
        AND tc.teacher_id = auth.uid()
    )
);