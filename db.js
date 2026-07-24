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

const businessSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  id: { type: Number, required: true },
  name: { type: String, required: true },
  ownerName: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String },
  address: { type: String },
  logoPath: { type: String },
  businessType: { type: String, default: 'General' },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const categorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  businessId: { type: Number, required: true },
  id: { type: Number, required: true },
  name: { type: String, required: true },
  color: { type: String, default: '#2196F3' },
  icon: { type: String, default: 'category' },
  description: { type: String },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const productSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  businessId: { type: Number, required: true },
  id: { type: Number, required: true },
  name: { type: String, required: true },
  categoryId: { type: Number },
  purchasePrice: { type: Number, default: 0.0 },
  sellingPrice: { type: Number, default: 0.0 },
  currentQuantity: { type: Number, default: 0 },
  minimumStock: { type: Number, default: 0 },
  imagePath: { type: String },
  sku: { type: String },
  isActive: { type: Boolean, default: true },
  attributes: { type: Object }
}, { timestamps: true });

const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  businessId: { type: Number, required: true },
  id: { type: Number, required: true },
  productId: { type: Number, required: true },
  type: { type: String, required: true },
  quantity: { type: Number, required: true },
  quantityBefore: { type: Number, default: 0 },
  quantityAfter: { type: Number, default: 0 },
  unitPrice: { type: Number, default: 0.0 },
  totalAmount: { type: Number, default: 0.0 },
  supplier: { type: String },
  customer: { type: String },
  notes: { type: String },
  referenceNo: { type: String },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

businessSchema.index({ userId: 1, id: 1 }, { unique: true });
categorySchema.index({ userId: 1, businessId: 1, id: 1 }, { unique: true });
productSchema.index({ userId: 1, businessId: 1, id: 1 }, { unique: true });
transactionSchema.index({ userId: 1, businessId: 1, id: 1 }, { unique: true });

const Business = mongoose.model('Business', businessSchema);
const Category = mongoose.model('Category', categorySchema);
const Product = mongoose.model('Product', productSchema);
const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = {
  connectDB,
  User,
  Otp,
  Business,
  Category,
  Product,
  Transaction
};

