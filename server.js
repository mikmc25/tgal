const express = require('express');
const app = express();
const PORT = process.env.PORT || 7860;

// Required middleware
app.use(express.json());

// Root endpoint - fixes "Cannot GET /"
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    endpoints: {
      manifest: '/manifest.json',
      stream: '/stream/:type/:id'
    }
  });
});

// Stremio manifest
app.get('/manifest.json', (req, res) => {
  res.json({
    id: 'com.stremio.addon',
    version: '1.0.0',
    name: 'Torrent Streamer',
    resources: ['stream'],
    types: ['movie', 'series']
  });
});

// Stream endpoint
app.get('/stream/:type/:id', async (req, res) => {
  try {
    // Your stream logic here
    res.json({ streams: [] }); // Replace with actual implementation
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Access at: http://localhost:${PORT}`);
});