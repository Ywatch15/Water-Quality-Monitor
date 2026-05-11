require('dotenv').config();

const cors = require('cors');
const express = require('express');
const mongoose = require('mongoose');
const readingsRouter = require('./routes/readings');

const app = express();
const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error('MONGO_URI is required in .env');
}

app.use(cors({ origin: '*' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    service: 'Smart Water Quality Monitor API',
    status: 'running',
  });
});

app.use('/api/readings', readingsRouter);

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

mongoose
  .connect(mongoUri)
  .then(() => {
    app.listen(port, () => {
      console.log(`API server running on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
