/**
 * FocusFlow - Focus Routes
 * Handles focus session management
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Start focus session
    router.post('/start', async (req, res) => {
        try {
            const { userId, minutes } = req.body;
            
            // Check for active session
            const activeSession = await pool.query(
                `SELECT id FROM focus_sessions 
                 WHERE user_id = $1 AND status = 'active'`,
                [userId]
            );
            
            if (activeSession.rows.length > 0) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Active focus session already exists' 
                });
            }
            
            // Get focus mode ID
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                ['focus']
            );
            
            if (modeResult.rows.length === 0) {
                return res.status(500).json({ success: false, error: 'Focus mode not found' });
            }
            
            const modeId = modeResult.rows[0].mode_id;
            
            // Create focus session
            const startTime = new Date();
            const endTime = new Date(startTime.getTime() + minutes * 60000);
            
            const sessionResult = await pool.query(
                `INSERT INTO focus_sessions 
                 (user_id, start_time, end_time, planned_minutes, status)
                 VALUES ($1, $2, $3, $4, 'active')
                 RETURNING id, start_time, planned_minutes`,
                [userId, startTime, endTime, minutes]
            );
            
            // Switch to focus mode
            await pool.query(
                `UPDATE users SET current_mode = 'focus', updated_at = CURRENT_TIMESTAMP
                 WHERE user_id = $1`,
                [userId]
            );
            
            res.json({
                success: true,
                data: {
                    sessionId: sessionResult.rows[0].id,
                    startTime: sessionResult.rows[0].start_time,
                    plannedMinutes: sessionResult.rows[0].planned_minutes
                }
            });
        } catch (error) {
            console.error('Error starting focus session:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Stop focus session
    router.post('/stop', async (req, res) => {
        try {
            const { userId } = req.body;
            
            // Find active session
            const sessionResult = await pool.query(
                `SELECT id, start_time, planned_minutes 
                 FROM focus_sessions 
                 WHERE user_id = $1 AND status = 'active'
                 ORDER BY start_time DESC
                 LIMIT 1`,
                [userId]
            );
            
            if (sessionResult.rows.length === 0) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'No active focus session found' 
                });
            }
            
            const session = sessionResult.rows[0];
            const endTime = new Date();
            const startTime = new Date(session.start_time);
            const durationMinutes = Math.floor((endTime - startTime) / 60000);
            
            // Update session
            await pool.query(
                `UPDATE focus_sessions 
                 SET end_time = $1, duration_minutes = $2, status = 'completed'
                 WHERE id = $3`,
                [endTime, durationMinutes, session.id]
            );
            
            // Get focus mode ID
            const modeResult = await pool.query(
                'SELECT mode_id FROM modes WHERE mode_name = $1',
                ['focus']
            );
            
            const modeId = modeResult.rows[0].mode_id;
            
            // Update stats
            const today = new Date().toISOString().split('T')[0];
            await pool.query(
                `INSERT INTO stats (user_id, mode_id, focus_sessions, duration_minutes, date)
                 VALUES ($1, $2, 1, $3, $4)
                 ON CONFLICT (user_id, mode_id, date)
                 DO UPDATE SET 
                     focus_sessions = stats.focus_sessions + 1,
                     duration_minutes = stats.duration_minutes + $3,
                     updated_at = CURRENT_TIMESTAMP`,
                [userId, modeId, durationMinutes, today]
            );
            
            res.json({
                success: true,
                data: {
                    sessionId: session.id,
                    duration: durationMinutes,
                    mode: 'focus',
                    interruptions: 0
                }
            });
        } catch (error) {
            console.error('Error stopping focus session:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Get active focus session
    router.get('/active', async (req, res) => {
        try {
            const { userId } = req.query;
            
            const sessionResult = await pool.query(
                `SELECT id, start_time, planned_minutes, interruptions
                 FROM focus_sessions 
                 WHERE user_id = $1 AND status = 'active'
                 ORDER BY start_time DESC
                 LIMIT 1`,
                [userId]
            );
            
            if (sessionResult.rows.length === 0) {
                return res.json({ success: true, data: null });
            }
            
            const session = sessionResult.rows[0];
            const startTime = new Date(session.start_time);
            const elapsedMinutes = Math.floor((new Date() - startTime) / 60000);
            const remainingMinutes = session.planned_minutes - elapsedMinutes;
            
            res.json({
                success: true,
                data: {
                    sessionId: session.id,
                    startTime: session.start_time,
                    plannedMinutes: session.planned_minutes,
                    elapsedMinutes: elapsedMinutes,
                    remainingMinutes: remainingMinutes > 0 ? remainingMinutes : 0,
                    interruptions: session.interruptions
                }
            });
        } catch (error) {
            console.error('Error getting active focus session:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

