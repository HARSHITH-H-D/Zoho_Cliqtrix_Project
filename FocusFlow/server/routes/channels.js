/**
 * FocusFlow - Channel Routes
 * Handles channel management and notification settings
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Get all channels for user
    router.get('/', async (req, res) => {
        try {
            const { userId } = req.query;
            
            // In a real implementation, this would fetch channels from Cliq API
            // For now, return mock data structure
            // TODO: Integrate with Zoho Cliq API to fetch actual channels
            
            // Get user's mode configurations to determine which channels are muted
            const configResult = await pool.query(
                `SELECT umc.mode_id, m.mode_name, umc.muted_channels, umc.allowed_channels
                 FROM user_mode_config umc
                 JOIN modes m ON umc.mode_id = m.mode_id
                 WHERE umc.user_id = $1`,
                [userId]
            );
            
            // This would be populated from Cliq API
            const channels = [
                // Example structure - replace with actual API call
            ];
            
            res.json({
                success: true,
                channels: channels,
                configs: configResult.rows
            });
        } catch (error) {
            console.error('Error getting channels:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Toggle channel mute status
    router.post('/toggle', async (req, res) => {
        try {
            const { userId, channelId, muted, mode } = req.body;
            
            if (!mode) {
                // Get current mode
                const userResult = await pool.query(
                    'SELECT current_mode FROM users WHERE user_id = $1',
                    [userId]
                );
                
                if (userResult.rows.length === 0) {
                    return res.status(404).json({ success: false, error: 'User not found' });
                }
                
                mode = userResult.rows[0].current_mode;
            }
            
            // Get mode ID
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                [mode]
            );
            
            if (modeResult.rows.length === 0) {
                return res.status(400).json({ success: false, error: 'Invalid mode' });
            }
            
            const modeId = modeResult.rows[0].mode_id;
            
            // Get current config
            const configResult = await pool.query(
                `SELECT muted_channels, allowed_channels
                 FROM user_mode_config
                 WHERE user_id = $1 AND mode_id = $2`,
                [userId, modeId]
            );
            
            let mutedChannels = [];
            let allowedChannels = [];
            
            if (configResult.rows.length > 0) {
                mutedChannels = configResult.rows[0].muted_channels || [];
                allowedChannels = configResult.rows[0].allowed_channels || [];
            }
            
            // Update muted/allowed channels
            if (muted) {
                if (!mutedChannels.includes(channelId)) {
                    mutedChannels.push(channelId);
                }
                allowedChannels = allowedChannels.filter(id => id !== channelId);
            } else {
                mutedChannels = mutedChannels.filter(id => id !== channelId);
                if (!allowedChannels.includes(channelId)) {
                    allowedChannels.push(channelId);
                }
            }
            
            // Save config
            await pool.query(
                `INSERT INTO user_mode_config 
                 (user_id, mode_id, muted_channels, allowed_channels, updated_at)
                 VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
                 ON CONFLICT (user_id, mode_id)
                 DO UPDATE SET 
                     muted_channels = $3,
                     allowed_channels = $4,
                     updated_at = CURRENT_TIMESTAMP`,
                [userId, modeId, mutedChannels, allowedChannels]
            );
            
            res.json({ success: true });
        } catch (error) {
            console.error('Error toggling channel:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

