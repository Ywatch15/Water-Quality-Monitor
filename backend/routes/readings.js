const express = require('express');
const Reading = require('../models/Reading');

const router = express.Router();

function parseLimit(limit) {
  const parsed = Number.parseInt(limit, 10);
  if (Number.isNaN(parsed) || parsed <= 0) return 200;
  return Math.min(parsed, 500);
}

function validateReadingPayload(body) {
  const requiredFields = ['pH', 'turbidity', 'tds', 'temperature'];
  const missingField = requiredFields.find((field) => body[field] === undefined);

  if (missingField) {
    return `${missingField} is required`;
  }

  const invalidField = requiredFields.find((field) => !Number.isFinite(Number(body[field])));

  if (invalidField) {
    return `${invalidField} must be a valid number`;
  }

  return null;
}

router.post('/', async (req, res) => {
  try {
    const validationError = validateReadingPayload(req.body);

    if (validationError) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const reading = await Reading.create({
      pH: Number(req.body.pH),
      turbidity: Number(req.body.turbidity),
      tds: Number(req.body.tds),
      temperature: Number(req.body.temperature),
    });

    return res.status(201).json({ success: true, reading });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to save reading',
      details: error.message,
    });
  }
});

router.get('/', async (req, res) => {
  try {
    const limit = parseLimit(req.query.limit);
    const readings = await Reading.find().sort({ timestamp: -1 }).limit(limit).lean();

    return res.json(readings);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch readings',
      details: error.message,
    });
  }
});

router.get('/latest', async (req, res) => {
  try {
    const reading = await Reading.findOne().sort({ timestamp: -1 }).lean();

    if (!reading) {
      return res.status(404).json({ success: false, error: 'No readings found' });
    }

    return res.json(reading);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch latest reading',
      details: error.message,
    });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [stats] = await Reading.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          safe_count: {
            $sum: { $cond: [{ $eq: ['$label', 'Safe'] }, 1, 0] },
          },
          moderate_count: {
            $sum: { $cond: [{ $eq: ['$label', 'Moderate'] }, 1, 0] },
          },
          unsafe_count: {
            $sum: { $cond: [{ $eq: ['$label', 'Unsafe'] }, 1, 0] },
          },
          avg_wqi: { $avg: '$wqi' },
          avg_pH: { $avg: '$pH' },
          avg_turbidity: { $avg: '$turbidity' },
          avg_tds: { $avg: '$tds' },
          avg_temperature: { $avg: '$temperature' },
        },
      },
      {
        $project: {
          _id: 0,
          total: 1,
          safe_count: 1,
          moderate_count: 1,
          unsafe_count: 1,
          avg_wqi: { $round: ['$avg_wqi', 2] },
          avg_pH: { $round: ['$avg_pH', 2] },
          avg_turbidity: { $round: ['$avg_turbidity', 2] },
          avg_tds: { $round: ['$avg_tds', 2] },
          avg_temperature: { $round: ['$avg_temperature', 2] },
        },
      },
    ]);

    return res.json(
      stats || {
        total: 0,
        safe_count: 0,
        moderate_count: 0,
        unsafe_count: 0,
        avg_wqi: 0,
        avg_pH: 0,
        avg_turbidity: 0,
        avg_tds: 0,
        avg_temperature: 0,
      }
    );
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to compute stats',
      details: error.message,
    });
  }
});

router.delete('/', async (req, res) => {
  try {
    const adminKey = process.env.ADMIN_KEY;

    if (!adminKey || req.header('x-admin-key') !== adminKey) {
      return res.status(401).json({ success: false, error: 'Invalid admin key' });
    }

    const result = await Reading.deleteMany({});

    return res.json({ success: true, deleted_count: result.deletedCount });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to delete readings',
      details: error.message,
    });
  }
});

module.exports = router;
