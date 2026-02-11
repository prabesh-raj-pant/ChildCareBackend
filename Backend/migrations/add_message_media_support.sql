-- Migration: Add photo/media support to messages
-- Date: 2026-02-11

-- 1. Add mediaUrl column to messages table (stores SecureFile UUID)
ALTER TABLE messages
ADD COLUMN IF NOT EXISTS "mediaUrl" UUID NULL;

-- 2. Allow content to be nullable (photo-only messages have no text)
ALTER TABLE messages
ALTER COLUMN content DROP NOT NULL;

-- 3. Add 'messagePhotos' to the secure_files fileCategory ENUM
-- PostgreSQL requires recreating the ENUM type or using ALTER TYPE
ALTER TYPE "enum_secure_files_fileCategory"
ADD VALUE IF NOT EXISTS 'messagePhotos';

-- 4. Add index on mediaUrl for faster lookups
CREATE INDEX IF NOT EXISTS idx_messages_media_url
ON messages ("mediaUrl");
