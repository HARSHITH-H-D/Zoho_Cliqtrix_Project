/**
 * FocusFlow - Stats Routes
 * Handles statistics and reporting
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Get today's stats
    router.get('/today', async (req, res) => {
        try {
            const { userId } = req.query;
            const today = new Date().toISOString().split('T')[0];
            
            const statsResult = await pool.query(
                `SELECT s.mode_id, m.mode_name, 
                        SUM(s.focus_sessions) as focus_sessions,
                        SUM(s.duration_minutes) as duration_minutes,
                        SUM(s.interruptions) as interruptions
                 FROM stats s
                 JOIN modes m ON s.mode_id = m.mode_id
                 WHERE s.user_id = $1 AND s.date = $2
                 GROUP BY s.mode_id, m.mode_name`,
                [userId, today]
            );
            
            let focusSessions = 0;
            let focusTime = 0;
            let workTime = 0;
            let interruptions = 0;
            
            statsResult.rows.forEach(row => {
                if (row.mode_name === 'focus') {
                    focusSessions += parseInt(row.focus_sessions) || 0;
                    focusTime += parseInt(row.duration_minutes) || 0;
                } else if (row.mode_name === 'work') {
                    workTime += parseInt(row.duration_minutes) || 0;
                }
                interruptions += parseInt(row.interruptions) || 0;
            });
            
            res.json({
                success: true,
                focusSessions: focusSessions,
                focusTime: focusTime,
                workTime: workTime,
                interruptions: interruptions
            });
        } catch (error) {
            console.error('Error getting today stats:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    // Get weekly stats
    router.get('/weekly', async (req, res) => {
        try {
            const { userId } = req.query;
            
            // Get date range for last 7 days
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - 7);
            
            const statsResult = await pool.query(
                `SELECT s.mode_id, m.mode_name, s.date,
                        SUM(s.focus_sessions) as focus_sessions,
                        SUM(s.duration_minutes) as duration_minutes,
                        SUM(s.interruptions) as interruptions
                 FROM stats s
                 JOIN modes m ON s.mode_id = m.mode_id
                 WHERE s.user_id = $1 AND s.date >= $2 AND s.date <= $3
                 GROUP BY s.mode_id, m.mode_name, s.date
                 ORDER BY s.date ASC`,
                [userId, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]]
            );
            
            let totalFocusHours = 0;
            let totalInterruptions = 0;
            let totalFocusSessions = 0;
            const heatmap = new Array(7).fill(0);
            
            statsResult.rows.forEach(row => {
                if (row.mode_name === 'focus') {
                    const minutes = parseInt(row.duration_minutes) || 0;
                    totalFocusHours += minutes / 60;
                    totalFocusSessions += parseInt(row.focus_sessions) || 0;
                }
                totalInterruptions += parseInt(row.interruptions) || 0;
                
                // Update heatmap based on day
                const date = new Date(row.date);
                const dayOfWeek = date.getDay();
                const intensity = Math.min(4, Math.floor((parseInt(row.duration_minutes) || 0) / 60));
                heatmap[dayOfWeek] = Math.max(heatmap[dayOfWeek], intensity);
            });
            
            const avgFocusDuration = totalFocusSessions > 0 
                ? (totalFocusHours * 60) / totalFocusSessions 
                : 0;
            
            res.json({
                success: true,
                focusHours: totalFocusHours,
                interruptions: totalInterruptions,
                avgFocusDuration: avgFocusDuration,
                heatmap: heatmap
            });
        } catch (error) {
            console.error('Error getting weekly stats:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

