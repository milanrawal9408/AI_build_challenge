const express = require('express');
const router = express.Router();
const multer = require('multer');
const datasetController = require('../controllers/datasetController');
const { uploadLimiter } = require('../middleware/rateLimiter');

// Configure multer for memory storage (max 5MB upload limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

// GET all active messages
router.get('/messages', datasetController.getAll);

// GET single message by id
router.get('/messages/:id', datasetController.getById);

// POST CSV upload (10 req / 10 min)
router.post('/upload', uploadLimiter, upload.single('file'), datasetController.uploadCsv);

// POST reset to builtin dataset
router.post('/reset', datasetController.resetDataset);

module.exports = router;
