-- Migration to add missing columns to caregiver_certifications table
-- Run this SQL against your database to fix the 500 errors

-- First, check if columns exist and add them if they don't

-- Add certificateName column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "certificateName" VARCHAR(255);

-- Add verification related columns
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "isVerified" BOOLEAN DEFAULT false;

-- Create the ENUM type if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_caregiver_certifications_verificationStatus') THEN
        CREATE TYPE "enum_caregiver_certifications_verificationStatus" AS ENUM ('pending', 'verified', 'rejected');
    END IF;
END $$;

-- Add verificationStatus column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "verificationStatus" "enum_caregiver_certifications_verificationStatus" DEFAULT 'pending';

-- Add verifiedAt column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP WITH TIME ZONE;

-- Add verifiedBy column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "verifiedBy" UUID;

-- Add verificationNotes column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "verificationNotes" TEXT;

-- Add badgeType column
ALTER TABLE caregiver_certifications 
ADD COLUMN IF NOT EXISTS "badgeType" VARCHAR(255);

-- Update existing records to have default verification status
UPDATE caregiver_certifications 
SET "verificationStatus" = 'pending' 
WHERE "verificationStatus" IS NULL;

UPDATE caregiver_certifications 
SET "isVerified" = false 
WHERE "isVerified" IS NULL;

-- Verify the migration was successful
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'caregiver_certifications'
ORDER BY ordinal_position;
