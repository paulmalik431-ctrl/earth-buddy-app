-- Fix 1: Make payment-screenshots bucket private
-- This prevents public access to sensitive financial documents
UPDATE storage.buckets 
SET public = false 
WHERE name = 'payment-screenshots';

-- Add RLS policy for users to view their own payment screenshots
CREATE POLICY "Users can view their own payment screenshots"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'payment-screenshots' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to upload their own payment screenshots
CREATE POLICY "Users can upload their own payment screenshots"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'payment-screenshots' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own payment screenshots
CREATE POLICY "Users can update their own payment screenshots"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'payment-screenshots' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own payment screenshots
CREATE POLICY "Users can delete their own payment screenshots"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'payment-screenshots' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);