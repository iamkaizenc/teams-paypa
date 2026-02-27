-- Teams Channels (Artisan yapı - Telegram'daki telegram_groups karşılığı)
CREATE TABLE IF NOT EXISTS teams_channels (
    id SERIAL PRIMARY KEY,
    channel_id TEXT UNIQUE NOT NULL,
    team_id TEXT,
    type TEXT NOT NULL CHECK (type IN ('SITE', 'DEPARTMAN', 'DEVIR_KASA', 'GUN_SONU', 'GUN_SONU_TEST')),
    name TEXT,
    site_id TEXT,
    department_id TEXT,
    last_uygunluk_value TEXT,
    last_bloke_value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Teams Channels Legacy (Telegram'daki telegram_groups_legacy karşılığı)
CREATE TABLE IF NOT EXISTS teams_channels_legacy (
    id SERIAL PRIMARY KEY,
    channel_id TEXT UNIQUE NOT NULL,
    team_id TEXT,
    type TEXT NOT NULL CHECK (type IN ('SITE2', 'PROVIDER')),
    name TEXT,
    external_id TEXT,
    partner_ids TEXT,
    department_ids TEXT,
    last_uygunluk_value TEXT,
    last_bloke_value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- İndeksler
CREATE INDEX IF NOT EXISTS idx_teams_channels_type ON teams_channels(type);
CREATE INDEX IF NOT EXISTS idx_teams_channels_team_id ON teams_channels(team_id);
CREATE INDEX IF NOT EXISTS idx_teams_channels_legacy_type ON teams_channels_legacy(type);
CREATE INDEX IF NOT EXISTS idx_teams_channels_legacy_team_id ON teams_channels_legacy(team_id);

-- RLS (Row Level Security) - ihtiyaç halinde etkinleştirilebilir
-- ALTER TABLE teams_channels ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE teams_channels_legacy ENABLE ROW LEVEL SECURITY;
