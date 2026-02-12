-- Migration: Add attendance table for daily attendance tracking
-- Run this migration to add attendance functionality

-- Create attendance status enum type
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_attendance_status') THEN
        CREATE TYPE enum_attendance_status AS ENUM ('present', 'absent', 'late', 'excused', 'half-day');
    END IF;
END $$;

-- Create attendance table
CREATE TABLE IF NOT EXISTS attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "childId" UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
    "caregiverId" UUID NOT NULL REFERENCES caregiver_profiles(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status enum_attendance_status NOT NULL DEFAULT 'present',
    "checkInTime" TIME,
    "checkOutTime" TIME,
    notes TEXT,
    "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    
    -- Unique constraint: one attendance record per child per date
    CONSTRAINT unique_child_date_attendance UNIQUE ("childId", date)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_attendance_child_id ON attendance("childId");
CREATE INDEX IF NOT EXISTS idx_attendance_caregiver_id ON attendance("caregiverId");
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_status ON attendance(status);
CREATE INDEX IF NOT EXISTS idx_attendance_child_date ON attendance("childId", date);

-- Add comment to table
COMMENT ON TABLE attendance IS 'Daily attendance records for children marked by caregivers';
COMMENT ON COLUMN attendance."childId" IS 'Reference to the child';
COMMENT ON COLUMN attendance."caregiverId" IS 'Reference to the caregiver who marked the attendance';
COMMENT ON COLUMN attendance.date IS 'Date of attendance';
COMMENT ON COLUMN attendance.status IS 'Attendance status: present, absent, late, excused, half-day';
COMMENT ON COLUMN attendance."checkInTime" IS 'Time when child checked in';
COMMENT ON COLUMN attendance."checkOutTime" IS 'Time when child checked out';
COMMENT ON COLUMN attendance.notes IS 'Additional notes about the attendance';
