/**
 * FocusFlow - Node.js API Server
 * Main server file for handling all API requests
 */

// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/focusflow',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Import route handlers
const modeRoutes = require('./routes/mode');
const focusRoutes = require('./routes/focus');
const summaryRoutes = require('./routes/summary');
const channelRoutes = require('./routes/channels');
const scheduleRoutes = require('./routes/schedule');
const statsRoutes = require('./routes/stats');
const userRoutes = require('./routes/users');
const emotionRoutes = require('./routes/emotions');

// Use routes
app.use('/api/mode', modeRoutes(pool));
app.use('/api/focus', focusRoutes(pool));
app.use('/api/summary', summaryRoutes(pool));
app.use('/api/channels', channelRoutes(pool));
app.use('/api/schedule', scheduleRoutes(pool));
app.use('/api/stats', statsRoutes(pool));
app.use('/api/users', userRoutes(pool));
app.use('/api/emotions', emotionRoutes());

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize database tables
require('./database/init')(pool).then(() => {
    console.log('Database initialized successfully');
    
    // Start schedulers
    require('./schedulers/modeScheduler')(pool);
    require('./schedulers/focusTimer')(pool);
    require('./schedulers/meetingSummary')(pool);
    
    // Start server
    app.listen(PORT, () => {
        console.log(`FocusFlow API server running on port ${PORT}`);
    });
}).catch(err => {
    console.error('Database initialization failed:', err);
    process.exit(1);
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ 
        success: false, 
        error: err.message || 'Internal server error' 
    });
});

module.exports = app;

