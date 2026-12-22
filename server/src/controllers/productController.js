const asyncHandler = require('../utils/asyncHandler');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');

const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, search, category, isActive, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: sanitizeSearch(search), $options: 'i' } },
      { sku: { $regex: sanitizeSearch(search), $options: 'i' } }
    ];
  }

  if (category) query.category = category;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const sort = buildSort(sortBy, ['name', 'sku', 'category', 'unitPrice', 'costPrice', 'reorderLevel', 'createdAt', 'isActive']);

  const [products, total] = await Promise.all([
    Product.find(query).sort(sort).skip((p - 1) * l).limit(l).lean(),
    Product.countDocuments(query)
  ]);

  res.json({
    products,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const { name, sku, description, category, unitPrice, costPrice, reorderLevel } = req.body;

  const product = await Product.create({
    name,
    sku: sku.toUpperCase(),
    description,
    category,
    unitPrice,
    costPrice,
    reorderLevel: reorderLevel || 0
  });

  res.status(201).json({ product });
});

const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid product ID', 400);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  res.json({ product });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, sku, description, category, unitPrice, costPrice, reorderLevel, isActive } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid product ID', 400);
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found', 404);
  }

  if (sku) {
    const existing = await Product.findOne({ skuKey: sku.toUpperCase(), _id: { $ne: id } });
    if (existing) {
      throw new AppError('SKU already exists', 409);
    }
    product.sku = sku.toUpperCase();
  }

  if (name) product.name = name;
  if (description !== undefined) product.description = description;
  if (category) product.category = category;
  if (unitPrice !== undefined) {
    if (unitPrice < 0) throw new AppError('Unit price cannot be negative', 400);
    product.unitPrice = unitPrice;
  }
  if (costPrice !== undefined) {
    if (costPrice < 0) throw new AppError('Cost price cannot be negative', 400);
    product.costPrice = costPrice;
  }
  if (reorderLevel !== undefined) {
    if (reorderLevel < 0) throw new AppError('Reorder level cannot be negative', 400);
    product.reorderLevel = reorderLevel;
  }
  if (isActive !== undefined) product.isActive = isActive;

  await product.save();

  res.json({ product });
});

module.exports = { getProducts, createProduct, getProduct, updateProduct };
