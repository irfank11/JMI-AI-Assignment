require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const quizRoutes = require('./routes/quiz');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(
  helmet({
    contentSecurityPolicy: false, // relaxed for the bundled SPA; tighten if you add external scripts
  })
);

const allowedOrigin = process.env.CLIENT_ORIGIN || '*';
app.use(cors({ origin: allowedOrigin === '*' ? true : allowedOrigin.split(',') }));

app.use(express.json({ limit: '200kb' }));

// Basic abuse protection on the AI-backed endpoints.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a moment and try again.' },
});
app.use('/api/', apiLimiter);

app.use('/api/quiz', quizRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// ---------------------------------------------------------------------------
// Serve the built React frontend (single-container deployment).
// `npm run build` in /client outputs to /client/dist, which we copy to
// /server/public in the Dockerfile so this works with a single `node index.js`.
// ---------------------------------------------------------------------------
const clientBuildPath = path.join(__dirname, 'public');
app.use(express.static(clientBuildPath));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(clientBuildPath, 'index.html'), (err) => {
    if (err) next(err);
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('[unhandled error]', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`QuizGen server listening on port ${PORT}`);
});
