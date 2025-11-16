/**
 * FocusFlow - User Routes
 * Handles user initialization and management
 */

module.exports = (pool) => {
    const express = require('express');
    const router = express.Router();
    
    // Initialize user
    router.post('/initialize', async (req, res) => {
        try {
            const { userId, timezone = 'UTC' } = req.body;
            
            // Check if user exists
            const existingUser = await pool.query(
                'SELECT user_id FROM users WHERE user_id = $1',
                [userId]
            );
            
            if (existingUser.rows.length > 0) {
                return res.json({ success: true, message: 'User already exists' });
            }
            
            // Create user
            await pool.query(
                `INSERT INTO users (user_id, timezone, current_mode, working_hours)
                 VALUES ($1, $2, 'work', '{"start": "09:00", "end": "18:00"}'::jsonb)`,
                [userId, timezone]
            );
            
            res.json({ success: true, message: 'User initialized successfully' });
        } catch (error) {
            console.error('Error initializing user:', error);
            res.status(500).json({ success: false, error: error.message });
        }
    });
    
    return router;
};

