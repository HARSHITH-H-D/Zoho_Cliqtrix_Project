/**
 * FocusFlow - Database Initialization
 * Creates all required tables for the extension
 */

module.exports = async (pool) => {
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Users table
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                user_id VARCHAR(255) PRIMARY KEY,
                timezone VARCHAR(50) DEFAULT 'UTC',
                working_hours JSONB DEFAULT '{"start": "09:00", "end": "18:00"}',
                current_mode VARCHAR(50) DEFAULT 'work',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Modes table
        await client.query(`
            CREATE TABLE IF NOT EXISTS modes (
                mode_id SERIAL PRIMARY KEY,
                mode_name VARCHAR(50) UNIQUE NOT NULL,
                display_name VARCHAR(100) NOT NULL,
                description TEXT,
                defaults JSONB DEFAULT '{}',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // User mode config table
        await client.query(`
            CREATE TABLE IF NOT EXISTS user_mode_config (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
                mode_id INTEGER REFERENCES modes(mode_id) ON DELETE CASCADE,
                muted_channels TEXT[] DEFAULT ARRAY[]::TEXT[],
                allowed_channels TEXT[] DEFAULT ARRAY[]::TEXT[],
                notification_settings JSONB DEFAULT '{}',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, mode_id)
            )
        `);
        
        // Schedules table
        await client.query(`
            CREATE TABLE IF NOT EXISTS schedules (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
                mode_id INTEGER REFERENCES modes(mode_id) ON DELETE CASCADE,
                time TIME NOT NULL,
                days_of_week INTEGER[] DEFAULT ARRAY[1,2,3,4,5]::INTEGER[],
                enabled BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Stats table
        await client.query(`
            CREATE TABLE IF NOT EXISTS stats (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
                mode_id INTEGER REFERENCES modes(mode_id) ON DELETE CASCADE,
                focus_sessions INTEGER DEFAULT 0,
                duration_minutes INTEGER DEFAULT 0,
                interruptions INTEGER DEFAULT 0,
                date DATE DEFAULT CURRENT_DATE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, mode_id, date)
            )
        `);
        
        // Missed messages table
        await client.query(`
            CREATE TABLE IF NOT EXISTS missed_messages (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
                message_text TEXT,
                channel_id VARCHAR(255),
                channel_name VARCHAR(255),
                sender_id VARCHAR(255),
                sender_name VARCHAR(255),
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                mode VARCHAR(50),
                processed BOOLEAN DEFAULT false,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Focus sessions table
        await client.query(`
            CREATE TABLE IF NOT EXISTS focus_sessions (
                id SERIAL PRIMARY KEY,
                user_id VARCHAR(255) REFERENCES users(user_id) ON DELETE CASCADE,
                start_time TIMESTAMP NOT NULL,
                end_time TIMESTAMP,
                duration_minutes INTEGER,
                planned_minutes INTEGER,
                status VARCHAR(50) DEFAULT 'active',
                interruptions INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Insert default modes
        await client.query(`
            INSERT INTO modes (mode_name, display_name, description, defaults) VALUES
            ('focus', 'FOCUS', 'Deep work mode with minimal distractions', 
             '{"muteLowPriority": true, "status": "Deep Work", "autoMute": true}'),
            ('work', 'WORK', 'Normal work mode with standard notifications', 
             '{"muteLowPriority": false, "status": "Available", "autoMute": false}'),
            ('meeting', 'MEETING', 'Meeting mode with almost everything muted', 
             '{"muteLowPriority": true, "status": "In a Meeting", "autoMute": true, "collectMessages": true}'),
            ('afterwork', 'AFTER WORK', 'After work mode with fun channels active', 
             '{"muteWorkChannels": true, "status": "Away", "autoMute": false}')
            ON CONFLICT (mode_name) DO NOTHING
        `);
        
        // Create indexes
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_user_mode_config_user_id ON user_mode_config(user_id);
            CREATE INDEX IF NOT EXISTS idx_schedules_user_id ON schedules(user_id);
            CREATE INDEX IF NOT EXISTS idx_stats_user_id_date ON stats(user_id, date);
            CREATE INDEX IF NOT EXISTS idx_missed_messages_user_id ON missed_messages(user_id);
            CREATE INDEX IF NOT EXISTS idx_missed_messages_timestamp ON missed_messages(timestamp);
            CREATE INDEX IF NOT EXISTS idx_focus_sessions_user_id ON focus_sessions(user_id);
        `);
        
        await client.query('COMMIT');
        console.log('Database tables created successfully');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
};

