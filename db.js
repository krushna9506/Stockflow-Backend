const mongoose = require('mongoose');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri || uri.includes('<username>')) {
      console.warn('⚠️ MONGO_URI is not set or using placeholder. Running without database connection.');
      return;
    }
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected successfully');
  } catch (err) {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  }
};

// Define Schemas
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true },
  otp: { type: String, required: true },
  type: { type: String, required: true, enum: ['registration', 'reset'] },
  expiresAt: { type: Date, required: true },
  pendingData: { type: Object } // Store registration data temporarily
});

// Create Models
const User = mongoose.model('User', userSchema);
const Otp = mongoose.model('Otp', otpSchema);

module.exports = {
  connectDB,
  User,
  Otp
};
