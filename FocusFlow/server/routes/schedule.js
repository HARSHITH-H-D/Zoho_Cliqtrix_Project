/**
 * FocusFlow - Schedule Routes
 * Handles daily schedule management
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Get user schedule
    router.get('/', async (req, res) => {
        try {
            const { userId } = req.query;
            
            const scheduleResult = await pool.query(
                `SELECT s.id, s.time, s.days_of_week, s.enabled, 
                        m.mode_name, m.display_name
                 FROM schedules s
                 JOIN modes m ON s.mode_id = m.mode_id
                 WHERE s.user_id = $1
                 ORDER BY s.time ASC`,
                [userId]
            );
            
            const schedule = scheduleResult.rows.map(row => ({
                id: row.id,
                time: row.time,
                mode: row.mode_name,
                modeDisplayName: row.display_name,
                daysOfWeek: row.days_of_week,
                enabled: row.enabled
            }));
            
            res.json({
                success: true,
                schedule: schedule
            });
        } catch (error) {
            console.error('Error getting schedule:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Save user schedule
    router.post('/', async (req, res) => {
        try {
            const { userId, schedule } = req.body;
            
            // Delete existing schedule
            await pool.query(
                'DELETE FROM schedules WHERE user_id = $1',
                [userId]
            );
            
            // Insert new schedule items
            for (const item of schedule) {
                // Get mode ID
                const modeResult = await pool.query(
                    'SELECT mode_id FROM modes WHERE mode_name = $1',
                    [item.mode]
                );
                
                if (modeResult.rows.length === 0) {
                    console.warn(`Mode ${item.mode} not found, skipping`);
                    continue;
                }
                
                const modeId = modeResult.rows[0].mode_id;
                
                await pool.query(
                    `INSERT INTO schedules 
                     (user_id, mode_id, time, days_of_week, enabled)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [
                        userId, 
                        modeId, 
                        item.time, 
                        item.daysOfWeek || [1,2,3,4,5],
                        item.enabled !== false
                    ]
                );
            }
            
            res.json({ success: true });
        } catch (error) {
            console.error('Error saving schedule:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Delete schedule item
    router.delete('/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { userId } = req.query;
            
            await pool.query(
                'DELETE FROM schedules WHERE id = $1 AND user_id = $2',
                [id, userId]
            );
            
            res.json({ success: true });
        } catch (error) {
            console.error('Error deleting schedule item:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

