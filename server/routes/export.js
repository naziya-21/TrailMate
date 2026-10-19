/**
 * server/routes/export.js — Itinerary PDF Export Route
 */

import express from 'express';
import { generateItineraryPdfBuffer, buildItineraryHtml } from '../services/pdfService.js';

const router = express.Router();

/**
 * POST /api/export/pdf
 * Compiles and downloads the final itinerary as an archival 2-page PDF dossier
 */
router.post('/pdf', async (req, res) => {
  try {
    const { trip = {}, itinerary = {} } = req.body || {};
    const dest = trip.destination || 'expedition';
    const destSlug = dest.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const pdfBuffer = await generateItineraryPdfBuffer(trip, itinerary);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${destSlug}-expedition-itinerary.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.setHeader('Cache-Control', 'no-cache');
    return res.send(pdfBuffer);
  } catch (err) {
    console.error('[export/pdf] Generation error:', err.message);
    res.status(500).json({
      error: 'Failed to compile PDF dossier on server.',
      message: err.message,
    });
  }
});

/**
 * POST /api/export/html
 * Returns the raw standalone HTML dossier template
 */
router.post('/html', (req, res) => {
  try {
    const { trip = {}, itinerary = {} } = req.body || {};
    const html = buildItineraryHtml(trip, itinerary);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
