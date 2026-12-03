-- Migration: 003_service_offers.sql
-- Description: Allow anyone (volunteers or citizens) to offer a service/skill directly to an NGO

CREATE TABLE IF NOT EXISTS ngo_service_offers (
  id SERIAL PRIMARY KEY,
  ngo_id INTEGER NOT NULL REFERENCES ngos(id) ON DELETE CASCADE,
  supporter_id INTEGER REFERENCES supporters(id) ON DELETE SET NULL,
  sender_name VARCHAR(255) NOT NULL,
  sender_email VARCHAR(255) NOT NULL,
  sender_phone VARCHAR(50),
  service_category VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  availability VARCHAR(255),
  preferred_city VARCHAR(120),
  status VARCHAR(30) DEFAULT 'pending',
  ngo_note TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_service_offers_ngo ON ngo_service_offers(ngo_id);
CREATE INDEX IF NOT EXISTS idx_service_offers_status ON ngo_service_offers(status);
