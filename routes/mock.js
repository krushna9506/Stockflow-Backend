const express = require('express');
const router = express.Router();
const db = require('../db');

// Mock empty arrays for core data routes so the frontend doesn't crash on Dashboard load
router.get('/businesses', (req, res) => res.json([]));
router.get('/products', (req, res) => res.json([]));
router.get('/categories', (req, res) => res.json([]));
router.get('/transactions', (req, res) => res.json([]));
router.get('/update/check', (req, res) => res.json({ latest_version: "1.0.0", force_update: false }));

// Sync Endpoint mock
router.post('/sync', (req, res) => {
  res.json({
    status: 'success',
    synced_records: 0
  });
});

module.exports = router;
