-- Create storage bucket for question images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('question-images', 'question-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

-- Allow admins and teachers to upload question images
CREATE POLICY "Admins and teachers can upload question images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'question-images' AND
  is_user_active(auth.uid()) AND
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Allow admins and teachers to update their images
CREATE POLICY "Admins and teachers can update question images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'question-images' AND
  is_user_active(auth.uid()) AND
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Allow admins and teachers to delete question images
CREATE POLICY "Admins and teachers can delete question images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'question-images' AND
  is_user_active(auth.uid()) AND
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Allow everyone to view question images (since questions are public to students)
CREATE POLICY "Question images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'question-images');