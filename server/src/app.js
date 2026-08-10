const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const triageRoutes = require('./routes/triageRoutes');
const datasetRoutes = require('./routes/datasetRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes');

const app = express();

// Information leakage prevention
app.disable('x-powered-by');

// Security headers
app.use(helmet());

// Hardened CORS configuration
const allowedOrigins = [
  process.env.CLIENT_ORIGIN,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS origin not allowed'));
      }
    },
    credentials: true
  })
);

// Payload size restrictions (100kb max)
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// API Routes
app.use('/api/triage', triageRoutes);
app.use('/api/dataset', datasetRoutes);
app.use('/api/evaluation', evaluationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

// Sanitized Global error handler (no stack trace or path leakage)
app.use((err, req, res, next) => {
  console.error('Server error handler caught:', err.message || err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: status === 400 ? (err.message || 'Bad Request') : 'Failed to process request.'
  });
});

module.exports = app;
