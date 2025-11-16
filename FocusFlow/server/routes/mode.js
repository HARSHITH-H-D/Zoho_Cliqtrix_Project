/**
 * FocusFlow - Mode Routes
 * Handles mode switching and configuration
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Get current mode
    router.get('/current', async (req, res) => {
        try {
            const { userId } = req.query;
            
            const result = await pool.query(
                'SELECT current_mode FROM users WHERE user_id = $1',
                [userId]
            );
            
            if (result.rows.length === 0) {
                // Initialize user if not exists
                await pool.query(
                    'INSERT INTO users (user_id, current_mode) VALUES ($1, $2)',
                    [userId, 'work']
                );
                return res.json({ success: true, mode: 'work' });
            }
            
            res.json({ success: true, mode: result.rows[0].current_mode });
        } catch (error) {
            console.error('Error getting current mode:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Switch mode
    router.post('/switch', async (req, res) => {
        try {
            const { userId, mode, auto = false } = req.body;
            
            // Validate mode
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                [mode]
            );
            
            if (modeResult.rows.length === 0) {
                return res.status(400).json({ success: false, error: 'Invalid mode' });
            }
            
            const modeId = modeResult.rows[0].mode_id;
            
            // Update or create user
            await pool.query(
                `INSERT INTO users (user_id, current_mode, updated_at) 
                 VALUES ($1, $2, CURRENT_TIMESTAMP)
                 ON CONFLICT (user_id) 
                 DO UPDATE SET current_mode = $2, updated_at = CURRENT_TIMESTAMP`,
                [userId, mode]
            );
            
            // Get user mode config
            const configResult = await pool.query(
                `SELECT muted_channels, allowed_channels, notification_settings
                 FROM user_mode_config
                 WHERE user_id = $1 AND mode_id = $2`,
                [userId, modeId]
            );
            
            let config = {
                mutedChannels: [],
                allowedChannels: [],
                notificationSettings: {}
            };
            
            if (configResult.rows.length > 0) {
                config.mutedChannels = configResult.rows[0].muted_channels || [];
                config.allowedChannels = configResult.rows[0].allowed_channels || [];
                config.notificationSettings = configResult.rows[0].notification_settings || {};
            } else {
                // Get default config for mode
                const defaultResult = await pool.query(
                    'SELECT defaults FROM modes WHERE mode_id = $1',
                    [modeId]
                );
                
                if (defaultResult.rows.length > 0) {
                    config.notificationSettings = defaultResult.rows[0].defaults || {};
                }
            }
            
            // Update stats
            const today = new Date().toISOString().split('T')[0];
            await pool.query(
                `INSERT INTO stats (user_id, mode_id, date)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (user_id, mode_id, date) DO NOTHING`,
                [userId, modeId, today]
            );
            
            res.json({
                success: true,
                data: {
                    mode: mode,
                    modeId: modeId,
                    mutedChannels: config.mutedChannels,
                    allowedChannels: config.allowedChannels,
                    notificationSettings: config.notificationSettings,
                    auto: auto
                }
            });
        } catch (error) {
            console.error('Error switching mode:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Get mode configuration
    router.get('/config', async (req, res) => {
        try {
            const { userId, mode } = req.query;
            
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                [mode]
            );
            
            if (modeResult.rows.length === 0) {
                return res.status(400).json({ success: false, error: 'Invalid mode' });
            }
            
            const modeId = modeResult.rows[0].mode_id;
            
            const configResult = await pool.query(
                `SELECT muted_channels, allowed_channels, notification_settings
                 FROM user_mode_config
                 WHERE user_id = $1 AND mode_id = $2`,
                [userId, modeId]
            );
            
            if (configResult.rows.length > 0) {
                res.json({ success: true, data: configResult.rows[0] });
            } else {
                // Return default config
                const defaultResult = await pool.query(
                    'SELECT defaults FROM modes WHERE mode_id = $1',
                    [modeId]
                );
                
                res.json({
                    success: true,
                    data: {
                        muted_channels: [],
                        allowed_channels: [],
                        notification_settings: defaultResult.rows[0]?.defaults || {}
                    }
                });
            }
        } catch (error) {
            console.error('Error getting mode config:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Update mode configuration
    router.post('/config', async (req, res) => {
        try {
            const { userId, mode, mutedChannels, allowedChannels, notificationSettings } = req.body;
            
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                [mode]
            );
            
            if (modeResult.rows.length === 0) {
                return res.status(400).json({ success: false, error: 'Invalid mode' });
            }
            
            const modeId = modeResult.rows[0].mode_id;
            
            await pool.query(
                `INSERT INTO user_mode_config 
                 (user_id, mode_id, muted_channels, allowed_channels, notification_settings, updated_at)
                 VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
                 ON CONFLICT (user_id, mode_id)
                 DO UPDATE SET 
                     muted_channels = $3,
                     allowed_channels = $4,
                     notification_settings = $5,
                     updated_at = CURRENT_TIMESTAMP`,
                [userId, modeId, mutedChannels || [], allowedChannels || [], notificationSettings || {}]
            );
            
            res.json({ success: true });
        } catch (error) {
            console.error('Error updating mode config:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

