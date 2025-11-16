/**
 * FocusFlow - Summary Routes
 * Handles missed messages summaries
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Get missed messages summary
    router.post('/missed', async (req, res) => {
        try {
            const { userId } = req.body;
            
            // Get user's current mode
            const userResult = await pool.query(
                'SELECT current_mode FROM users WHERE user_id = $1',
                [userId]
            );
            
            if (userResult.rows.length === 0) {
                return res.status(404).json({ success: false, error: 'User not found' });
            }
            
            const currentMode = userResult.rows[0].current_mode;
            
            // Get missed messages from the last 24 hours
            const twentyFourHoursAgo = new Date();
            twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
            
            const messagesResult = await pool.query(
                `SELECT id, message_text, channel_id, channel_name, 
                        sender_id, sender_name, timestamp, mode
                 FROM missed_messages
                 WHERE user_id = $1 AND timestamp >= $2 AND processed = false
                 ORDER BY timestamp DESC
                 LIMIT 100`,
                [userId, twentyFourHoursAgo]
            );
            
            const messages = messagesResult.rows.map(row => ({
                id: row.id,
                text: row.message_text,
                channelId: row.channel_id,
                channelName: row.channel_name || 'Unknown Channel',
                senderId: row.sender_id,
                senderName: row.sender_name || 'Unknown User',
                timestamp: row.timestamp,
                mode: row.mode
            }));
            
            // Mark messages as processed
            if (messages.length > 0) {
                const messageIds = messages.map(m => m.id);
                await pool.query(
                    `UPDATE missed_messages 
                     SET processed = true 
                     WHERE id = ANY($1)`,
                    [messageIds]
                );
            }
            
            res.json({
                success: true,
                data: {
                    mode: currentMode,
                    startTime: twentyFourHoursAgo.toISOString(),
                    endTime: new Date().toISOString(),
                    messages: messages,
                    totalMessages: messages.length
                }
            });
        } catch (error) {
            console.error('Error getting missed messages summary:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Store missed message (called from webhook handler)
    router.post('/store', async (req, res) => {
        try {
            const { 
                userId, 
                messageText, 
                channelId, 
                channelName, 
                senderId, 
                senderName,
                timestamp,
                mode 
            } = req.body;
            
            await pool.query(
                `INSERT INTO missed_messages 
                 (user_id, message_text, channel_id, channel_name, 
                  sender_id, sender_name, timestamp, mode)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [
                    userId, 
                    messageText, 
                    channelId, 
                    channelName, 
                    senderId, 
                    senderName,
                    timestamp ? new Date(timestamp) : new Date(),
                    mode || 'meeting'
                ]
            );
            
            res.json({ success: true });
        } catch (error) {
            console.error('Error storing missed message:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

