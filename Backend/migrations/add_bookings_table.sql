-- ============================================================================
-- Migration: Create Bookings table
-- Description: Adds the bookings table for parents to book care slots for
--              their children, including payment proof tracking.
-- NOTE: The application uses sequelize.sync({ alter: true }) so this migration
--       is provided mainly as a reference / manual fallback.
-- ============================================================================

-- 1. Create ENUM types (PostgreSQL)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_bookingPeriod') THEN
        CREATE TYPE "enum_bookings_bookingPeriod" AS ENUM ('one_day', 'weekly', 'monthly', 'six_months');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_paymentStatus') THEN
        CREATE TYPE "enum_bookings_paymentStatus" AS ENUM ('pending', 'uploaded', 'verified', 'rejected');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'enum_bookings_status') THEN
        CREATE TYPE "enum_bookings_status" AS ENUM ('active', 'cancelled', 'completed');
    END IF;
END$$;

-- 2. Create the bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Who is booking
    "parentId"      UUID        NOT NULL REFERENCES parent_profiles(id) ON DELETE CASCADE,
    "childId"       UUID        NOT NULL REFERENCES children(id) ON DELETE CASCADE,

    -- Auto-filled parent info (snapshot at booking time)
    "parentName"    VARCHAR(255) NOT NULL,
    "parentEmail"   VARCHAR(255) NOT NULL,
    "parentPhone"   VARCHAR(255) NOT NULL,

    -- Schedule
    "bookingDate"   DATE         NOT NULL,
    "bookingPeriod" "enum_bookings_bookingPeriod" NOT NULL,
    "startTime"     TIME         NOT NULL,
    "endTime"       TIME         NOT NULL,

    -- Extras
    "enrichmentActivity" BOOLEAN DEFAULT FALSE,

    -- Pricing (NPR)
    "totalHours"          DECIMAL(5,2)  NOT NULL,
    "basePrice"           DECIMAL(10,2) NOT NULL,
    "enrichmentPrice"     DECIMAL(10,2) DEFAULT 0,
    "totalPrice"          DECIMAL(10,2) NOT NULL,

    -- Payment
    "paymentStatus"      "enum_bookings_paymentStatus" DEFAULT 'pending',
    "paymentProofFileId"  UUID,
    "paymentVerifiedBy"   UUID REFERENCES users(id),
    "paymentVerifiedAt"   TIMESTAMPTZ,
    "paymentNotes"        TEXT,

    -- Booking status
    status          "enum_bookings_status" DEFAULT 'active',
    notes           TEXT,

    -- Timestamps
    "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Add indexes for common queries
CREATE INDEX IF NOT EXISTS idx_bookings_parent        ON bookings ("parentId");
CREATE INDEX IF NOT EXISTS idx_bookings_child         ON bookings ("childId");
CREATE INDEX IF NOT EXISTS idx_bookings_date          ON bookings ("bookingDate");
CREATE INDEX IF NOT EXISTS idx_bookings_period        ON bookings ("bookingPeriod");
CREATE INDEX IF NOT EXISTS idx_bookings_payment       ON bookings ("paymentStatus");
CREATE INDEX IF NOT EXISTS idx_bookings_status        ON bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_parent_status ON bookings ("parentId", status);
CREATE INDEX IF NOT EXISTS idx_bookings_child_date    ON bookings ("childId", "bookingDate");

-- 4. Add new notification types for bookings
-- If the notification type ENUM already exists, add the new values:
DO $$
BEGIN
    ALTER TYPE "enum_notifications_type" ADD VALUE IF NOT EXISTS 'new_booking';
    ALTER TYPE "enum_notifications_type" ADD VALUE IF NOT EXISTS 'booking_payment_verified';
    ALTER TYPE "enum_notifications_type" ADD VALUE IF NOT EXISTS 'booking_payment_rejected';
EXCEPTION
    WHEN duplicate_object THEN NULL;
END$$;
