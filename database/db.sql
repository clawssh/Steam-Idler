-- Steam Idler Database Schema
-- This file contains the SQL statements to create all required tables

-- Settings table for application configuration
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY,
    auto_restart INTEGER DEFAULT 1,
    restart_interval INTEGER DEFAULT 3600000,
    auto_detect_games INTEGER DEFAULT 1,
    detection_interval INTEGER DEFAULT 10000,
    stop_idling_when_playing INTEGER DEFAULT 1,
    online_status INTEGER DEFAULT 1,
    afk_message TEXT DEFAULT 'Hi, I''m idling.',
    login_delay INTEGER DEFAULT 2000,
    relog_delay INTEGER DEFAULT 15000,
    use_local_ip INTEGER DEFAULT 1,
    log_playtime_to_file INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Users table for Steam accounts
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    password TEXT NOT NULL,
    shared_secret TEXT,
    identity_secret TEXT,
    steam_guard_code TEXT,
    refresh_token TEXT,
    access_token TEXT,
    token_expires_at DATETIME,
    last_login DATETIME,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Games table for games to idle
CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    app_id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    is_global INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- User-specific games table
CREATE TABLE IF NOT EXISTS user_games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    game_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
    UNIQUE(user_id, game_id)
);

-- Proxies table for proxy rotation
CREATE TABLE IF NOT EXISTS proxies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    host TEXT NOT NULL,
    port INTEGER NOT NULL,
    username TEXT,
    password TEXT,
    type TEXT DEFAULT 'http',
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Playtime logging table
CREATE TABLE IF NOT EXISTS playtime_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    game_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    duration_minutes INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- Insert default settings AFTER tables are created
INSERT OR IGNORE INTO settings (id, auto_restart, restart_interval, auto_detect_games, detection_interval, stop_idling_when_playing, online_status, afk_message, login_delay, relog_delay, use_local_ip, log_playtime_to_file) 
VALUES (1, 1, 3600000, 1, 10000, 1, 1, 'Hi, I''m idling.', 2000, 15000, 1, 1);

-- Create indexes AFTER tables are created
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_games_app_id ON games(app_id);
CREATE INDEX IF NOT EXISTS idx_user_games_user_id ON user_games(user_id);
CREATE INDEX IF NOT EXISTS idx_user_games_game_id ON user_games(game_id);
CREATE INDEX IF NOT EXISTS idx_proxies_active ON proxies(is_active);
CREATE INDEX IF NOT EXISTS idx_playtime_logs_user_id ON playtime_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_playtime_logs_game_id ON playtime_logs(game_id);
