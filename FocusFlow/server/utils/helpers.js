/**
 * FocusFlow - Helper Utilities
 * Common utility functions used across the application
 */

/**
 * Format time in minutes to readable format
 * @param {number} minutes - Time in minutes
 * @returns {string} Formatted time string (e.g., "2h 30m")
 */
function formatTime(minutes) {
    if (!minutes || minutes === 0) return '0m';
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours > 0 && mins > 0) {
        return `${hours}h ${mins}m`;
    } else if (hours > 0) {
        return `${hours}h`;
    } else {
        return `${mins}m`;
    }
}

/**
 * Format date to readable string
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
    });
}

/**
 * Format time to HH:MM format
 * @param {Date|string} time - Time to format
 * @returns {string} Formatted time string (HH:MM)
 */
function formatTimeString(time) {
    if (!time) return '';
    const d = new Date(time);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Get day of week name
 * @param {number} day - Day of week (0-6, Sunday = 0)
 * @returns {string} Day name
 */
function getDayName(day) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[day] || '';
}

/**
 * Validate mode name
 * @param {string} mode - Mode name to validate
 * @returns {boolean} True if valid
 */
function isValidMode(mode) {
    const validModes = ['focus', 'work', 'meeting', 'afterwork'];
    return validModes.includes(mode?.toLowerCase());
}

/**
 * Calculate time difference in minutes
 * @param {Date|string} start - Start time
 * @param {Date|string} end - End time
 * @returns {number} Difference in minutes
 */
function timeDifferenceMinutes(start, end) {
    const startTime = new Date(start);
    const endTime = new Date(end);
    return Math.floor((endTime - startTime) / 60000);
}

/**
 * Generate heatmap intensity based on duration
 * @param {number} minutes - Duration in minutes
 * @returns {number} Intensity level (0-4)
 */
function getHeatmapIntensity(minutes) {
    if (!minutes || minutes === 0) return 0;
    if (minutes < 30) return 1;
    if (minutes < 60) return 2;
    if (minutes < 120) return 3;
    return 4;
}

/**
 * Sanitize message text for storage
 * @param {string} text - Message text
 * @returns {string} Sanitized text
 */
function sanitizeMessageText(text) {
    if (!text) return '';
    // Remove newlines and excessive whitespace
    return text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 5000);
}

/**
 * Validate user ID format
 * @param {string} userId - User ID to validate
 * @returns {boolean} True if valid
 */
function isValidUserId(userId) {
    return userId && typeof userId === 'string' && userId.length > 0;
}

/**
 * Parse time string to Date object
 * @param {string} timeStr - Time string (HH:MM format)
 * @returns {Date|null} Date object or null if invalid
 */
function parseTimeString(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return null;
    
    const parts = timeStr.split(':');
    if (parts.length !== 2) return null;
    
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    
    if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        return null;
    }
    
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);
    return date;
}

/**
 * Check if current time matches scheduled time (within 1 minute)
 * @param {string} scheduledTime - Scheduled time (HH:MM format)
 * @returns {boolean} True if matches
 */
function isScheduledTime(scheduledTime) {
    const now = new Date();
    const currentTime = formatTimeString(now);
    
    // Check if times match exactly or within 1 minute
    const scheduled = parseTimeString(scheduledTime);
    if (!scheduled) return false;
    
    const diff = Math.abs(now - scheduled);
    return diff < 60000; // Within 1 minute
}

/**
 * Get default working hours
 * @returns {Object} Default working hours object
 */
function getDefaultWorkingHours() {
    return {
        start: '09:00',
        end: '18:00'
    };
}

/**
 * Check if current time is within working hours
 * @param {Object} workingHours - Working hours object with start and end
 * @param {string} timezone - User timezone
 * @returns {boolean} True if within working hours
 */
function isWithinWorkingHours(workingHours, timezone = 'UTC') {
    const now = new Date();
    const currentTime = formatTimeString(now);
    
    const start = workingHours?.start || '09:00';
    const end = workingHours?.end || '18:00';
    
    return currentTime >= start && currentTime <= end;
}

/**
 * Generate summary text from messages
 * @param {Array} messages - Array of message objects
 * @returns {string} Generated summary text
 */
function generateMessageSummary(messages) {
    if (!messages || messages.length === 0) {
        return 'No messages received.';
    }
    
    const count = messages.length;
    const channels = [...new Set(messages.map(m => m.channelName))];
    const senders = [...new Set(messages.map(m => m.senderName))];
    
    let summary = `Received ${count} message${count > 1 ? 's' : ''} during this period.\n\n`;
    
    if (channels.length > 0) {
        summary += `Channels: ${channels.slice(0, 5).join(', ')}${channels.length > 5 ? ` and ${channels.length - 5} more` : ''}\n`;
    }
    
    if (senders.length > 0) {
        summary += `From: ${senders.slice(0, 5).join(', ')}${senders.length > 5 ? ` and ${senders.length - 5} more` : ''}\n`;
    }
    
    return summary;
}

module.exports = {
    formatTime,
    formatDate,
    formatTimeString,
    getDayName,
    isValidMode,
    timeDifferenceMinutes,
    getHeatmapIntensity,
    sanitizeMessageText,
    isValidUserId,
    parseTimeString,
    isScheduledTime,
    getDefaultWorkingHours,
    isWithinWorkingHours,
    generateMessageSummary
};

