-- BANDHILKI Users Schema
-- Neon PostgreSQL compatible, production-grade

-- Enable uuid-ossp extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create status enum type
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
    CREATE TYPE user_status AS ENUM ('registration', 'selected', 'waiting', 'present');
  END IF;
END$$;

-- Drop existing table to ensure clean schema
DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255) NOT NULL,
  mobile        VARCHAR(15) NOT NULL UNIQUE,
  email         VARCHAR(255) NOT NULL UNIQUE,
  city          VARCHAR(100),
  organization  VARCHAR(255),
  gender        VARCHAR(50),
  address       TEXT,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status        user_status NOT NULL DEFAULT 'registration',
  qr_generated  BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent          BOOLEAN NOT NULL DEFAULT FALSE,
  email_sent_at       TIMESTAMPTZ,
  email_resent_at     TIMESTAMPTZ,
  resent_count        INTEGER NOT NULL DEFAULT 0,
  avatar              VARCHAR(10),
  scan_time           TIMESTAMPTZ,
  scanned_by_user_id  UUID,
  scanned_by_name     TEXT,
  scanned_at          TIMESTAMPTZ,
  qr_token            TEXT UNIQUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance indexes for 8k-9k+ registrations

-- QR scanning speed (scanner page)
CREATE INDEX idx_users_qr_token ON users (qr_token) WHERE qr_token IS NOT NULL;

-- Mobile lookup (registration, duplicate check)
CREATE INDEX idx_users_mobile ON users (mobile);

-- Email lookup (registration, duplicate check)
CREATE INDEX idx_users_email ON users (email);

-- Status filtering (dashboard filters, bulk operations)
CREATE INDEX idx_users_status ON users (status);

-- Newest registrations first (default listing order)
CREATE INDEX idx_users_created_at_desc ON users (created_at DESC);
