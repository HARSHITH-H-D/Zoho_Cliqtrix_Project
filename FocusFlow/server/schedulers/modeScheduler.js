/**
 * FocusFlow - Mode Scheduler
 * Automatically switches user modes based on their schedule
 */

module.exports = (pool) => {
    const cron = require('node-cron');
    
    // Run every minute to check for scheduled mode changes
    cron.schedule('* * * * *', async () => {
        try {
            const now = new Date();
            const currentTime = now.toTimeString().slice(0, 5); // HH:MM format
            const dayOfWeek = now.getDay() || 7; // Convert Sunday (0) to 7
            
            // Find schedules that match current time and day
            const schedulesResult = await pool.query(
                `SELECT s.user_id, s.mode_id, m.mode_name
                 FROM schedules s
                 JOIN modes m ON s.mode_id = m.mode_id
                 WHERE s.time = $1 
                   AND s.enabled = true
                   AND $2 = ANY(s.days_of_week)`,
                [currentTime, dayOfWeek]
            );
            
            for (const schedule of schedulesResult.rows) {
                // Get user's current mode
                const userResult = await pool.query(
                    'SELECT current_mode FROM users WHERE user_id = $1',
                    [schedule.user_id]
                );
                
                if (userResult.rows.length === 0) continue;
                
                const currentMode = userResult.rows[0].current_mode;
                
                // Only switch if mode is different
                if (currentMode !== schedule.mode_name) {
                    // Switch mode
                    await pool.query(
                        `UPDATE users 
                         SET current_mode = $1, updated_at = CURRENT_TIMESTAMP
                         WHERE user_id = $2`,
                        [schedule.mode_name, schedule.user_id]
                    );
                    
                    // Get mode config and apply notifications
                    const configResult = await pool.query(
                        `SELECT muted_channels, allowed_channels
                         FROM user_mode_config
                         WHERE user_id = $1 AND mode_id = $2`,
                        [schedule.user_id, schedule.mode_id]
                    );
                    
                    // TODO: Send webhook to Cliq to update user status and notifications
                    // This would trigger the Incoming_Webhook_Handler in Cliq
                    
                    console.log(`Auto-switched user ${schedule.user_id} to ${schedule.mode_name} mode`);
                }
            }
        } catch (error) {
            console.error('Error in mode scheduler:', error);
        }
    });
    
    console.log('Mode scheduler started');
};

