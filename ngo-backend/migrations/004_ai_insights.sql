-- Migration: 004_ai_insights.sql
-- Description: Persist Gemini AI receipt audits, impact report summaries, and NGO KYC verification notes

ALTER TABLE expenses ADD COLUMN IF NOT EXISTS ai_audit JSONB;
ALTER TABLE evidence ADD COLUMN IF NOT EXISTS ai_analysis JSONB;
ALTER TABLE impact_reports ADD COLUMN IF NOT EXISTS executive_summary TEXT;
ALTER TABLE ngos ADD COLUMN IF NOT EXISTS ai_verification JSONB;
