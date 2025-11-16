/**
 * FocusFlow - Zoho Cliq API Helper
 * Utility functions for interacting with Zoho Cliq API
 */

const https = require('https');
const http = require('http');

/**
 * Make API request to Zoho Cliq
 * @param {string} method - HTTP method
 * @param {string} path - API path
 * @param {Object} data - Request data
 * @param {string} accessToken - Access token
 * @returns {Promise<Object>} Response data
 */
async function cliqApiRequest(method, path, data = null, accessToken = null) {
    const CLIQ_API_BASE = process.env.CLIQ_API_URL || 'https://cliq.zoho.com/api/v2';
    const token = accessToken || process.env.CLIQ_ACCESS_TOKEN;
    
    if (!token) {
        throw new Error('Zoho Cliq access token not configured');
    }
    
    return new Promise((resolve, reject) => {
        const url = new URL(path, CLIQ_API_BASE);
        const isHttps = url.protocol === 'https:';
        const requestModule = isHttps ? https : http;
        
        const options = {
            hostname: url.hostname,
            port: url.port || (isHttps ? 443 : 80),
            path: url.pathname + url.search,
            method: method,
            headers: {
                'Authorization': `Zoho-oauthtoken ${token}`,
                'Content-Type': 'application/json'
            }
        };
        
        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            const jsonData = JSON.stringify(data);
            options.headers['Content-Length'] = Buffer.byteLength(jsonData);
        }
        
        const req = requestModule.request(options, (res) => {
            let responseData = '';
            
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(responseData);
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(parsed);
                    } else {
                        reject(new Error(`API Error: ${parsed.error || responseData}`));
                    }
                } catch (error) {
                    resolve(responseData);
                }
            });
        });
        
        req.on('error', (error) => {
            reject(error);
        });
        
        if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            req.write(JSON.stringify(data));
        }
        
        req.end();
    });
}

/**
 * Update user status in Cliq
 * @param {string} userId - User ID
 * @param {string} status - Status text
 * @param {string} message - Status message
 * @returns {Promise<Object>} Response data
 */
async function updateUserStatus(userId, status, message = '') {
    try {
        return await cliqApiRequest(
            'POST',
            `/users/${userId}/status`,
            { status, message }
        );
    } catch (error) {
        console.error('Error updating user status:', error);
        throw error;
    }
}

/**
 * Mute channel notifications for user
 * @param {string} channelId - Channel ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Response data
 */
async function muteChannel(channelId, userId) {
    try {
        return await cliqApiRequest(
            'POST',
            `/channels/${channelId}/notifications/mute`,
            { userId }
        );
    } catch (error) {
        console.error('Error muting channel:', error);
        throw error;
    }
}

/**
 * Unmute channel notifications for user
 * @param {string} channelId - Channel ID
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Response data
 */
async function unmuteChannel(channelId, userId) {
    try {
        return await cliqApiRequest(
            'POST',
            `/channels/${channelId}/notifications/unmute`,
            { userId }
        );
    } catch (error) {
        console.error('Error unmuting channel:', error);
        throw error;
    }
}

/**
 * Send message to user
 * @param {string} userId - User ID
 * @param {string} text - Message text
 * @param {Object} card - Card object (optional)
 * @returns {Promise<Object>} Response data
 */
async function sendMessage(userId, text, card = null) {
    try {
        const messageData = {
            to: userId,
            text: text
        };
        
        if (card) {
            messageData.card = card;
        }
        
        return await cliqApiRequest(
            'POST',
            '/messages',
            messageData
        );
    } catch (error) {
        console.error('Error sending message:', error);
        throw error;
    }
}

/**
 * Get user channels
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of channels
 */
async function getUserChannels(userId) {
    try {
        const response = await cliqApiRequest(
            'GET',
            `/users/${userId}/channels`
        );
        return response.channels || [];
    } catch (error) {
        console.error('Error getting user channels:', error);
        throw error;
    }
}

/**
 * Get channel details
 * @param {string} channelId - Channel ID
 * @returns {Promise<Object>} Channel details
 */
async function getChannelDetails(channelId) {
    try {
        return await cliqApiRequest(
            'GET',
            `/channels/${channelId}`
        );
    } catch (error) {
        console.error('Error getting channel details:', error);
        throw error;
    }
}

/**
 * Create a card message for Cliq
 * @param {string} title - Card title
 * @param {string} theme - Card theme (success, error, warning, modern-inline)
 * @param {Array} body - Body items
 * @param {Array} actions - Action buttons
 * @returns {Object} Card object
 */
function createCard(title, theme = 'modern-inline', body = [], actions = []) {
    return {
        title: title,
        theme: theme,
        body: body,
        actions: actions
    };
}

/**
 * Create a summary card
 * @param {Object} summaryData - Summary data
 * @returns {Object} Card object
 */
function createSummaryCard(summaryData) {
    const { mode, startTime, endTime, messages, totalMessages } = summaryData;
    
    const body = [
        {
            title: `Summary Period: ${startTime} to ${endTime}`,
            text: `Mode: ${mode.toUpperCase()}\nTotal Messages: ${totalMessages}`
        }
    ];
    
    // Add message summaries (limit to 10)
    if (messages && messages.length > 0) {
        messages.slice(0, 10).forEach((msg, index) => {
            body.push({
                title: `#${index + 1} - ${msg.channelName || 'Unknown Channel'}`,
                text: `From: ${msg.senderName || 'Unknown'}\n${(msg.text || '').substring(0, 100)}${msg.text && msg.text.length > 100 ? '...' : ''}`
            });
        });
        
        if (messages.length > 10) {
            body.push({
                text: `... and ${messages.length - 10} more messages. Check the widget for full details.`
            });
        }
    } else {
        body.push({
            title: 'No Missed Messages',
            text: 'Great! You\'re all caught up!'
        });
    }
    
    return createCard(
        'Missed Messages Summary',
        'modern-inline',
        body,
        [
            {
                type: 'button',
                label: 'View Full Summary',
                action: 'open_widget'
            }
        ]
    );
}

module.exports = {
    cliqApiRequest,
    updateUserStatus,
    muteChannel,
    unmuteChannel,
    sendMessage,
    getUserChannels,
    getChannelDetails,
    createCard,
    createSummaryCard
};

