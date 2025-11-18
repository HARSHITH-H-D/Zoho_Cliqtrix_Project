/**
 * Supabase Client
 * Centralized helper to talk to Supabase for emotion tracking.
 */
const { createClient } = require('@supabase/supabase-js');

let cachedClient = null;

function getSupabaseClient() {
    if (cachedClient) {
        return cachedClient;
    }

    const { SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;

    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY env vars.');
    }

    cachedClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
        auth: { persistSession: false },
        global: { headers: { 'x-focusflow-service': 'server' } }
    });

    return cachedClient;
}

module.exports = {
    getSupabaseClient
};

