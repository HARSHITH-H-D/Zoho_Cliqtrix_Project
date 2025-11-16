/**
 * FocusFlow - Focus Timer Scheduler
 * Monitors active focus sessions and handles completion
 */

module.exports = (pool) => {
    const cron = require('node-cron');
    
    // Check every minute for expired focus sessions
    cron.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            
            // Find expired active sessions
            const expiredSessions = await pool.query(
                `SELECT id, user_id, start_time, planned_minutes
                 FROM focus_sessions
                 WHERE status = 'active' AND end_time <= $1`,
                [now]
            );
            
            for (const session of expiredSessions.rows) {
                const startTime = new Date(session.start_time);
                const durationMinutes = Math.floor((now - startTime) / 60000);
                
                // Update session
                await pool.query(
                    `UPDATE focus_sessions 
                     SET end_time = $1, duration_minutes = $2, status = 'completed'
                     WHERE id = $3`,
                    [now, durationMinutes, session.id]
                );
                
                // Get focus mode ID
                const modeResult = await pool.query(
                    'SELECT mode_id FROM modes WHERE mode_name = $1',
                    ['focus']
                );
                
                if (modeResult.rows.length > 0) {
                    const modeId = modeResult.rows[0].mode_id;
                    
                    // Update stats
                    const today = now.toISOString().split('T')[0];
                    await pool.query(
                        `INSERT INTO stats (user_id, mode_id, focus_sessions, duration_minutes, date)
                         VALUES ($1, $2, 1, $3, $4)
                         ON CONFLICT (user_id, mode_id, date)
                         DO UPDATE SET 
                             focus_sessions = stats.focus_sessions + 1,
                             duration_minutes = stats.duration_minutes + $3,
                             updated_at = CURRENT_TIMESTAMP`,
                        [session.user_id, modeId, durationMinutes, today]
                    );
                }
                
                // TODO: Send notification to user via Cliq API
                // Switch back to work mode
                await pool.query(
                    `UPDATE users 
                     SET current_mode = 'work', updated_at = CURRENT_TIMESTAMP
                     WHERE user_id = $1`,
                    [session.user_id]
                );
                
                console.log(`Focus session ${session.id} completed for user ${session.user_id}`);
            }
        } catch (error) {
            console.error('Error in focus timer scheduler:', error);
        }
    });
    
    console.log('Focus timer scheduler started');
};

