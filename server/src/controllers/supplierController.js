const asyncHandler = require('../utils/asyncHandler');
const Supplier = require('../models/Supplier');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');

const getSuppliers = asyncHandler(async (req, res) => {
  const { page, limit, search, isActive, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: sanitizeSearch(search), $options: 'i' } },
      { email: { $regex: sanitizeSearch(search), $options: 'i' } },
      { city: { $regex: sanitizeSearch(search), $options: 'i' } }
    ];
  }

  if (isActive !== undefined) query.isActive = isActive === 'true';

  const sort = buildSort(sortBy, ['name', 'email', 'city', 'createdAt', 'isActive']);

  const [suppliers, total] = await Promise.all([
    Supplier.find(query).sort(sort).skip((p - 1) * l).limit(l).lean(),
    Supplier.countDocuments(query)
  ]);

  res.json({
    suppliers,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createSupplier = asyncHandler(async (req, res) => {
  const { name, email, phone, address, city } = req.body;

  const supplier = await Supplier.create({
    name,
    email: email?.toLowerCase(),
    phone,
    address,
    city
  });

  res.status(201).json({ supplier });
});

const getSupplier = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid supplier ID', 400);
  }

  const supplier = await Supplier.findById(id);
  if (!supplier) {
    throw new AppError('Supplier not found', 404);
  }

  res.json({ supplier });
});

const updateSupplier = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, address, city, isActive } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid supplier ID', 400);
  }

  const supplier = await Supplier.findById(id);
  if (!supplier) {
    throw new AppError('Supplier not found', 404);
  }

  if (email !== undefined) {
    if (email) {
      const existing = await Supplier.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
      if (existing) {
        throw new AppError('Email already in use', 409);
      }
    }
    supplier.email = email?.toLowerCase() || undefined;
  }

  if (name) supplier.name = name;
  if (phone !== undefined) supplier.phone = phone;
  if (address !== undefined) supplier.address = address;
  if (city !== undefined) supplier.city = city;
  if (isActive !== undefined) supplier.isActive = isActive;

  await supplier.save();

  res.json({ supplier });
});

module.exports = { getSuppliers, createSupplier, getSupplier, updateSupplier };
