-- Migration: Create notifications table
-- Run: psql -U postgres -d childcareapp -f migrations/add_notifications_table.sql

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(255) NOT NULL CHECK (type IN (
        'new_parent', 'new_caregiver', 'new_child', 'new_certification',
        'new_message', 'activity_added', 'child_checked_in', 'child_checked_out',
        'child_assigned', 'certification_verified'
    )),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    "isRead" BOOLEAN DEFAULT FALSE,
    "readAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications ("userId");
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications (type);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications ("isRead");
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications ("userId", "isRead");
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications ("createdAt");
