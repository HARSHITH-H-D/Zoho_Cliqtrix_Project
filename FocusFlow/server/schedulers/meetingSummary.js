/**
 * FocusFlow - Meeting Summary Scheduler
 * Generates summaries for messages collected during meeting mode
 */

module.exports = (pool) => {
    const cron = require('node-cron');
    
    // Check every 5 minutes for users who exited meeting mode
    cron.schedule('*/5 * * * *', async () => {
        try {
            // Find users who were in meeting mode but are now in a different mode
            // and have unprocessed missed messages
            const usersResult = await pool.query(
                `SELECT DISTINCT m.user_id, u.current_mode
                 FROM missed_messages m
                 JOIN users u ON m.user_id = u.user_id
                 WHERE m.mode = 'meeting' 
                   AND m.processed = false
                   AND u.current_mode != 'meeting'
                 GROUP BY m.user_id, u.current_mode`
            );
            
            for (const user of usersResult.rows) {
                // Get all unprocessed meeting messages
                const messagesResult = await pool.query(
                    `SELECT id, message_text, channel_id, channel_name, 
                            sender_id, sender_name, timestamp
                     FROM missed_messages
                     WHERE user_id = $1 
                       AND mode = 'meeting' 
                       AND processed = false
                     ORDER BY timestamp ASC`,
                    [user.user_id]
                );
                
                if (messagesResult.rows.length > 0) {
                    const messages = messagesResult.rows;
                    const firstMessage = messages[0];
                    const lastMessage = messages[messages.length - 1];
                    
                    // Generate summary
                    const summary = {
                        mode: 'meeting',
                        startTime: firstMessage.timestamp,
                        endTime: lastMessage.timestamp,
                        totalMessages: messages.length,
                        messages: messages.map(msg => ({
                            text: msg.message_text,
                            channelName: msg.channel_name,
                            senderName: msg.sender_name,
                            timestamp: msg.timestamp
                        }))
                    };
                    
                    // Mark messages as processed
                    const messageIds = messages.map(m => m.id);
                    await pool.query(
                        `UPDATE missed_messages 
                         SET processed = true 
                         WHERE id = ANY($1)`,
                        [messageIds]
                    );
                    
                    // TODO: Send summary to user via Cliq API
                    // This would format and send the summary as a message or card
                    
                    console.log(`Generated meeting summary for user ${user.user_id}: ${messages.length} messages`);
                }
            }
        } catch (error) {
            console.error('Error in meeting summary scheduler:', error);
        }
    });
    
    console.log('Meeting summary scheduler started');
};

