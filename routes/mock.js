const express = require('express');
const jwt = require('jsonwebtoken');
const { Business, Category, Product, Transaction } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-stockflow-key';

// Middleware to extract user ID from JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ detail: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.sub;
    next();
  } catch (err) {
    return res.status(403).json({ detail: 'Invalid or expired token' });
  }
};

// ----------------------------------------------------
// 1. BUSINESSES
// ----------------------------------------------------
router.get('/businesses', authenticateToken, async (req, res) => {
  try {
    const businesses = await Business.find({ userId: req.userId, isActive: true });
    const formatted = businesses.map(b => ({
      id: b.id,
      name: b.name,
      owner_name: b.ownerName,
      phone: b.phone,
      email: b.email,
      address: b.address,
      business_type: b.businessType,
      logo_path: b.logoPath,
      is_active: b.isActive
    }));
    res.json(formatted);
  } catch (err) {
    console.error('Error getting businesses:', err);
    res.status(500).json({ detail: 'Failed to fetch businesses' });
  }
});

router.post('/businesses', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const bId = data.id || Date.now();
    const updated = await Business.findOneAndUpdate(
      { userId: req.userId, id: bId },
      {
        userId: req.userId,
        id: bId,
        name: data.name || 'My Business',
        ownerName: data.owner_name || data.ownerName || 'Owner',
        phone: data.phone || '',
        email: data.email,
        address: data.address,
        businessType: data.business_type || data.businessType || 'General',
        logoPath: data.logo_path || data.logoPath,
        isActive: true
      },
      { upsert: true, new: true }
    );
    res.json({
      id: updated.id,
      name: updated.name,
      owner_name: updated.ownerName,
      phone: updated.phone,
      email: updated.email,
      address: updated.address,
      business_type: updated.businessType,
      logo_path: updated.logoPath
    });
  } catch (err) {
    console.error('Error creating business:', err);
    res.status(500).json({ detail: 'Failed to create business' });
  }
});

router.put('/businesses/:id', authenticateToken, async (req, res) => {
  try {
    const bId = parseInt(req.params.id);
    const data = req.body;
    const updated = await Business.findOneAndUpdate(
      { userId: req.userId, id: bId },
      {
        name: data.name,
        ownerName: data.owner_name || data.ownerName,
        phone: data.phone,
        email: data.email,
        address: data.address,
        businessType: data.business_type || data.businessType,
        logoPath: data.logo_path || data.logoPath
      },
      { new: true }
    );
    res.json(updated || {});
  } catch (err) {
    console.error('Error updating business:', err);
    res.status(500).json({ detail: 'Failed to update business' });
  }
});

// ----------------------------------------------------
// 2. CATEGORIES
// ----------------------------------------------------
router.get('/categories', authenticateToken, async (req, res) => {
  try {
    const businessId = parseInt(req.query.business_id);
    const query = { userId: req.userId };
    if (!isNaN(businessId)) query.businessId = businessId;

    const categories = await Category.find(query);
    const formatted = categories.map(c => ({
      id: c.id,
      name: c.name,
      color: c.color,
      icon: c.icon,
      description: c.description,
      business_id: c.businessId
    }));
    res.json(formatted);
  } catch (err) {
    console.error('Error getting categories:', err);
    res.status(500).json({ detail: 'Failed to fetch categories' });
  }
});

router.post('/categories', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const catId = data.id || Date.now();
    const updated = await Category.findOneAndUpdate(
      { userId: req.userId, businessId: data.business_id || data.businessId, id: catId },
      {
        userId: req.userId,
        businessId: data.business_id || data.businessId,
        id: catId,
        name: data.name,
        color: data.color || '#2196F3',
        icon: data.icon || 'category',
        description: data.description
      },
      { upsert: true, new: true }
    );
    res.json(updated);
  } catch (err) {
    console.error('Error saving category:', err);
    res.status(500).json({ detail: 'Failed to save category' });
  }
});

router.put('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const catId = parseInt(req.params.id);
    const data = req.body;
    const updated = await Category.findOneAndUpdate(
      { userId: req.userId, id: catId },
      {
        name: data.name,
        color: data.color,
        icon: data.icon,
        description: data.description
      },
      { new: true }
    );
    res.json(updated || {});
  } catch (err) {
    res.status(500).json({ detail: 'Failed to update category' });
  }
});

router.delete('/categories/:id', authenticateToken, async (req, res) => {
  try {
    const catId = parseInt(req.params.id);
    await Category.deleteOne({ userId: req.userId, id: catId });
    res.json({ status: 'deleted' });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to delete category' });
  }
});

// ----------------------------------------------------
// 3. PRODUCTS
// ----------------------------------------------------
router.get('/products', authenticateToken, async (req, res) => {
  try {
    const businessId = parseInt(req.query.business_id);
    const query = { userId: req.userId };
    if (!isNaN(businessId)) query.businessId = businessId;

    const products = await Product.find(query);
    const formatted = products.map(p => ({
      id: p.id,
      name: p.name,
      category_id: p.categoryId,
      business_id: p.businessId,
      purchase_price: p.purchasePrice,
      selling_price: p.sellingPrice,
      current_quantity: p.currentQuantity,
      minimum_stock: p.minimumStock,
      image_path: p.imagePath,
      sku: p.sku,
      is_active: p.isActive,
      attributes: p.attributes || {}
    }));
    res.json(formatted);
  } catch (err) {
    console.error('Error getting products:', err);
    res.status(500).json({ detail: 'Failed to fetch products' });
  }
});

router.post('/products', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const pId = data.id || Date.now();
    const updated = await Product.findOneAndUpdate(
      { userId: req.userId, businessId: data.business_id || data.businessId, id: pId },
      {
        userId: req.userId,
        businessId: data.business_id || data.businessId,
        id: pId,
        name: data.name,
        categoryId: data.category_id || data.categoryId,
        purchasePrice: data.purchase_price ?? data.purchasePrice ?? 0,
        sellingPrice: data.selling_price ?? data.sellingPrice ?? 0,
        currentQuantity: data.current_quantity ?? data.currentQuantity ?? 0,
        minimumStock: data.minimum_stock ?? data.minimumStock ?? 0,
        imagePath: data.image_path || data.imagePath,
        sku: data.sku,
        isActive: data.is_active ?? true,
        attributes: data.attributes || {}
      },
      { upsert: true, new: true }
    );
    res.json(updated);
  } catch (err) {
    console.error('Error saving product:', err);
    res.status(500).json({ detail: 'Failed to save product' });
  }
});

router.put('/products/:id', authenticateToken, async (req, res) => {
  try {
    const pId = parseInt(req.params.id);
    const data = req.body;
    const updateObj = {};
    if (data.name !== undefined) updateObj.name = data.name;
    if (data.current_quantity !== undefined || data.currentQuantity !== undefined) {
      updateObj.currentQuantity = data.current_quantity ?? data.currentQuantity;
    }
    if (data.selling_price !== undefined || data.sellingPrice !== undefined) {
      updateObj.sellingPrice = data.selling_price ?? data.sellingPrice;
    }
    if (data.purchase_price !== undefined || data.purchasePrice !== undefined) {
      updateObj.purchasePrice = data.purchase_price ?? data.purchasePrice;
    }

    const updated = await Product.findOneAndUpdate(
      { userId: req.userId, id: pId },
      updateObj,
      { new: true }
    );
    res.json(updated || {});
  } catch (err) {
    res.status(500).json({ detail: 'Failed to update product' });
  }
});

router.delete('/products/:id', authenticateToken, async (req, res) => {
  try {
    const pId = parseInt(req.params.id);
    await Product.deleteOne({ userId: req.userId, id: pId });
    res.json({ status: 'deleted' });
  } catch (err) {
    res.status(500).json({ detail: 'Failed to delete product' });
  }
});

// ----------------------------------------------------
// 4. TRANSACTIONS
// ----------------------------------------------------
router.get('/transactions', authenticateToken, async (req, res) => {
  try {
    const businessId = parseInt(req.query.business_id);
    const query = { userId: req.userId };
    if (!isNaN(businessId)) query.businessId = businessId;

    const txs = await Transaction.find(query).sort({ createdAt: -1 });
    const formatted = txs.map(t => ({
      id: t.id,
      product_id: t.productId,
      business_id: t.businessId,
      type: t.type,
      quantity: t.quantity,
      quantity_before: t.quantityBefore,
      quantity_after: t.quantityAfter,
      unit_price: t.unitPrice,
      total_amount: t.totalAmount,
      supplier: t.supplier,
      customer: t.customer,
      notes: t.notes,
      created_at: t.createdAt
    }));
    res.json(formatted);
  } catch (err) {
    console.error('Error getting transactions:', err);
    res.status(500).json({ detail: 'Failed to fetch transactions' });
  }
});

router.post('/transactions', authenticateToken, async (req, res) => {
  try {
    const data = req.body;
    const tId = data.id || Date.now();
    const updated = await Transaction.findOneAndUpdate(
      { userId: req.userId, businessId: data.business_id || data.businessId, id: tId },
      {
        userId: req.userId,
        businessId: data.business_id || data.businessId,
        id: tId,
        productId: data.product_id || data.productId,
        type: data.type || 'SALE',
        quantity: data.quantity || 1,
        quantityBefore: data.quantity_before ?? data.quantityBefore ?? 0,
        quantityAfter: data.quantity_after ?? data.quantityAfter ?? 0,
        unitPrice: data.unit_price ?? data.unitPrice ?? 0,
        totalAmount: data.total_amount ?? data.totalAmount ?? 0,
        supplier: data.supplier,
        customer: data.customer,
        notes: data.notes
      },
      { upsert: true, new: true }
    );
    res.json(updated);
  } catch (err) {
    console.error('Error saving transaction:', err);
    res.status(500).json({ detail: 'Failed to save transaction' });
  }
});

// ----------------------------------------------------
// 5. SYNC QUEUE HANDLER
// ----------------------------------------------------
router.post('/sync', authenticateToken, async (req, res) => {
  try {
    const { entity_table, record_id, operation, payload } = req.body;
    console.log(`[SYNC] User: ${req.userId} | Entity: ${entity_table} | Op: ${operation} | ID: ${record_id}`);

    if (entity_table === 'Businesses') {
      if (operation === 'DELETE') {
        await Business.deleteOne({ userId: req.userId, id: record_id });
      } else {
        await Business.findOneAndUpdate(
          { userId: req.userId, id: record_id },
          {
            userId: req.userId,
            id: record_id,
            name: payload.name || 'My Business',
            ownerName: payload.owner_name || payload.ownerName || 'Owner',
            phone: payload.phone || '',
            email: payload.email,
            address: payload.address,
            businessType: payload.business_type || payload.businessType || payload.type || 'General',
            logoPath: payload.logo_path || payload.logoPath,
            isActive: true
          },
          { upsert: true, new: true }
        );
      }
    } else if (entity_table === 'Categories') {
      if (operation === 'DELETE') {
        await Category.deleteOne({ userId: req.userId, id: record_id });
      } else {
        await Category.findOneAndUpdate(
          { userId: req.userId, id: record_id },
          {
            userId: req.userId,
            businessId: payload.businessId || payload.business_id || 1,
            id: record_id,
            name: payload.name || 'Category',
            color: payload.color || '#2196F3',
            icon: payload.icon || 'category',
            description: payload.description
          },
          { upsert: true, new: true }
        );
      }
    } else if (entity_table === 'Products') {
      if (operation === 'DELETE') {
        await Product.deleteOne({ userId: req.userId, id: record_id });
      } else {
        const updateData = {
          userId: req.userId,
          id: record_id,
        };
        if (payload.name) updateData.name = payload.name;
        if (payload.businessId || payload.business_id) updateData.businessId = payload.businessId || payload.business_id;
        if (payload.categoryId || payload.category_id) updateData.categoryId = payload.categoryId || payload.category_id;
        if (payload.currentQuantity !== undefined) updateData.currentQuantity = payload.currentQuantity;
        if (payload.sellingPrice !== undefined) updateData.sellingPrice = payload.sellingPrice;
        if (payload.purchasePrice !== undefined) updateData.purchasePrice = payload.purchasePrice;
        if (payload.minimumStock !== undefined) updateData.minimumStock = payload.minimumStock;

        await Product.findOneAndUpdate(
          { userId: req.userId, id: record_id },
          updateData,
          { upsert: true, new: true }
        );
      }
    } else if (entity_table === 'Transactions') {
      if (operation === 'DELETE') {
        await Transaction.deleteOne({ userId: req.userId, id: record_id });
      } else {
        await Transaction.findOneAndUpdate(
          { userId: req.userId, id: record_id },
          {
            userId: req.userId,
            id: record_id,
            businessId: payload.businessId || payload.business_id || 1,
            productId: payload.productId || payload.product_id || 0,
            type: payload.type || 'SALE',
            quantity: payload.quantity || 1,
            quantityBefore: payload.quantityBefore ?? 0,
            quantityAfter: payload.quantityAfter ?? 0,
            unitPrice: payload.unitPrice ?? 0,
            totalAmount: payload.totalAmount ?? 0,
            supplier: payload.supplier,
            customer: payload.customer,
            notes: payload.notes
          },
          { upsert: true, new: true }
        );
      }
    }

    res.json({
      status: 'success',
      synced_records: 1
    });
  } catch (err) {
    console.error('Error handling sync item:', err);
    res.status(500).json({ detail: 'Failed to process sync item' });
  }
});

// App update check
router.get('/update/check', (req, res) => {
  const currentVersion = req.query.current_version || '1.0.0';
  const latestVersion = '1.2.0';
  
  const isUpdateAvailable = currentVersion !== latestVersion;

  res.json({
    latest_version: latestVersion,
    update_available: isUpdateAvailable,
    download_url: "https://github.com/krushna9506/stockflow/raw/main/releases/StockFlow_v1.2.0.apk",
    release_notes: "v1.2.0 Major Update:\n• Fixed Analytics Web grid & layout responsiveness\n• Instant real-time cloud data sync\n• Fixed Gmail OTP email dispatch\n• MongoDB user data persistence & session calibration fix",
    mandatory: false,
    force_update: false
  });
});

module.exports = router;
