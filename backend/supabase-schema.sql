-- AirGuard AI Database Schema for Supabase PostgreSQL
-- Run this in your Supabase SQL Editor to set up the database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. AQI History Table
CREATE TABLE IF NOT EXISTS aqi_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255) NOT NULL,
    lat DECIMAL(10, 6) NOT NULL,
    lon DECIMAL(10, 6) NOT NULL,
    aqi INTEGER NOT NULL,
    pollutants JSONB,
    level JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_aqi_history_city ON aqi_history(city);
CREATE INDEX IF NOT EXISTS idx_aqi_history_timestamp ON aqi_history(timestamp DESC);

-- 2. Forecast History Table
CREATE TABLE IF NOT EXISTS forecast_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255) NOT NULL,
    lat DECIMAL(10, 6) NOT NULL,
    lon DECIMAL(10, 6) NOT NULL,
    forecasts JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_forecast_history_city ON forecast_history(city);
CREATE INDEX IF NOT EXISTS idx_forecast_history_timestamp ON forecast_history(timestamp DESC);

-- 3. User Queries Table
CREATE TABLE IF NOT EXISTS user_queries (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255),
    query TEXT NOT NULL,
    response TEXT,
    language VARCHAR(50),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_queries_city ON user_queries(city);
CREATE INDEX IF NOT EXISTS idx_user_queries_timestamp ON user_queries(timestamp DESC);

-- 4. Satellite Analytics Table
CREATE TABLE IF NOT EXISTS satellite_analytics (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255) NOT NULL,
    lat DECIMAL(10, 6) NOT NULL,
    lon DECIMAL(10, 6) NOT NULL,
    satellite JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_satellite_analytics_city ON satellite_analytics(city);
CREATE INDEX IF NOT EXISTS idx_satellite_analytics_timestamp ON satellite_analytics(timestamp DESC);

-- 5. Reports Table
CREATE TABLE IF NOT EXISTS reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255) NOT NULL,
    report_data JSONB NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_city ON reports(city);
CREATE INDEX IF NOT EXISTS idx_reports_timestamp ON reports(timestamp DESC);

-- 6. Chat History Table
CREATE TABLE IF NOT EXISTS chat_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    city VARCHAR(255),
    user_message TEXT NOT NULL,
    ai_response TEXT NOT NULL,
    language VARCHAR(50),
    context JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_history_city ON chat_history(city);
CREATE INDEX IF NOT EXISTS idx_chat_history_timestamp ON chat_history(timestamp DESC);

-- Row Level Security (RLS) Policies
ALTER TABLE aqi_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecast_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE satellite_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_history ENABLE ROW LEVEL SECURITY;

-- Allow public read access (adjust based on your security requirements)
CREATE POLICY "Allow public read on aqi_history" ON aqi_history FOR SELECT USING (true);
CREATE POLICY "Allow public insert on aqi_history" ON aqi_history FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on forecast_history" ON forecast_history FOR SELECT USING (true);
CREATE POLICY "Allow public insert on forecast_history" ON forecast_history FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on user_queries" ON user_queries FOR SELECT USING (true);
CREATE POLICY "Allow public insert on user_queries" ON user_queries FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on satellite_analytics" ON satellite_analytics FOR SELECT USING (true);
CREATE POLICY "Allow public insert on satellite_analytics" ON satellite_analytics FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on reports" ON reports FOR SELECT USING (true);
CREATE POLICY "Allow public insert on reports" ON reports FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read on chat_history" ON chat_history FOR SELECT USING (true);
CREATE POLICY "Allow public insert on chat_history" ON chat_history FOR INSERT WITH CHECK (true);

-- Function to automatically clean old data (optional - keeps last 90 days)
CREATE OR REPLACE FUNCTION clean_old_data()
RETURNS void AS $$
BEGIN
    DELETE FROM aqi_history WHERE timestamp < NOW() - INTERVAL '90 days';
    DELETE FROM forecast_history WHERE timestamp < NOW() - INTERVAL '90 days';
    DELETE FROM user_queries WHERE timestamp < NOW() - INTERVAL '90 days';
    DELETE FROM satellite_analytics WHERE timestamp < NOW() - INTERVAL '90 days';
    DELETE FROM reports WHERE timestamp < NOW() - INTERVAL '90 days';
    DELETE FROM chat_history WHERE timestamp < NOW() - INTERVAL '90 days';
END;
$$ LANGUAGE plpgsql;

-- Uncomment to enable automatic cleanup (run weekly)
-- SELECT cron.schedule('clean-old-data', '0 0 * * 0', 'SELECT clean_old_data()');
