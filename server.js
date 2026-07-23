require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db');

const authRoutes = require('./routes/auth');
const mockRoutes = require('./routes/mock');

const app = express();
const PORT = process.env.PORT || 8000;

// Connect to Database
connectDB();

// Middleware
app.use(cors()); // Allow all origins (perfect for local Flutter Web development)
app.use(express.json()); // Parse JSON bodies

// Map Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', mockRoutes); // Map mock routes to the base v1 path

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ detail: 'Internal Server Error' });
});

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`=========================================`);
  console.log(`🚀 StockFlow Backend running on port ${PORT}`);
  console.log(`=========================================`);
});
