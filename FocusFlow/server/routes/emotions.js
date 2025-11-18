/**
 * Emotions Route
 * Persists and fetches user emotion snapshots via Supabase.
 */
const express = require('express');
const { getSupabaseClient } = require('../utils/supabaseClient');

module.exports = () => {
    const router = express.Router();
    const supabase = getSupabaseClient();

    router.post('/', async (req, res) => {
        const { userId, emotion, intensity, source, metadata } = req.body || {};

        if (!userId || !emotion) {
            return res.status(400).json({
                success: false,
                message: 'userId and emotion are required'
            });
        }

        const payload = {
            user_id: userId,
            emotion,
            intensity: typeof intensity === 'number' ? intensity : null,
            source: source || 'unknown',
            metadata: metadata || {},
            captured_at: new Date().toISOString()
        };

        try {
            const { error } = await supabase.from('UserEmotions').insert(payload);

            if (error) {
                throw error;
            }

            return res.status(201).json({
                success: true,
                message: 'Emotion recorded'
            });
        } catch (err) {
            console.error('Emotion record failed:', err);
            return res.status(500).json({
                success: false,
                message: 'Unable to record emotion'
            });
        }
    });

    router.get('/', async (req, res) => {
        const { userId, from, to, limit } = req.query;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: 'userId query param is required'
            });
        }

        const rowsLimit = Math.min(parseInt(limit, 10) || 20, 100);

        try {
            let query = supabase
                .from('UserEmotions')
                .select('*')
                .eq('user_id', userId)
                .order('captured_at', { ascending: false })
                .limit(rowsLimit);

            if (from) {
                query = query.gte('captured_at', from);
            }

            if (to) {
                query = query.lte('captured_at', to);
            }

            const { data, error } = await query;

            if (error) {
                throw error;
            }

            return res.json({
                success: true,
                data
            });
        } catch (err) {
            console.error('Emotion fetch failed:', err);
            return res.status(500).json({
                success: false,
                message: 'Unable to load emotions'
            });
        }
    });

    return router;
};

