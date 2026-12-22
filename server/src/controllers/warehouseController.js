const asyncHandler = require('../utils/asyncHandler');
const Warehouse = require('../models/Warehouse');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');

const getWarehouses = asyncHandler(async (req, res) => {
  const { page, limit, search, isActive, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: sanitizeSearch(search), $options: 'i' } },
      { code: { $regex: sanitizeSearch(search), $options: 'i' } },
      { city: { $regex: sanitizeSearch(search), $options: 'i' } }
    ];
  }

  if (isActive !== undefined) query.isActive = isActive === 'true';

  const sort = buildSort(sortBy, ['name', 'code', 'city', 'state', 'createdAt', 'isActive']);

  const [warehouses, total] = await Promise.all([
    Warehouse.find(query).sort(sort).skip((p - 1) * l).limit(l).lean(),
    Warehouse.countDocuments(query)
  ]);

  res.json({
    warehouses,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createWarehouse = asyncHandler(async (req, res) => {
  const { name, code, address, city, state } = req.body;

  const warehouse = await Warehouse.create({
    name,
    code: code.toUpperCase(),
    address,
    city,
    state
  });

  res.status(201).json({ warehouse });
});

const getWarehouse = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid warehouse ID', 400);
  }

  const warehouse = await Warehouse.findById(id);
  if (!warehouse) {
    throw new AppError('Warehouse not found', 404);
  }

  res.json({ warehouse });
});

const updateWarehouse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, code, address, city, state, isActive } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid warehouse ID', 400);
  }

  const warehouse = await Warehouse.findById(id);
  if (!warehouse) {
    throw new AppError('Warehouse not found', 404);
  }

  if (code) {
    const existing = await Warehouse.findOne({ code: code.toUpperCase(), _id: { $ne: id } });
    if (existing) {
      throw new AppError('Warehouse code already exists', 409);
    }
    warehouse.code = code.toUpperCase();
  }

  if (name) warehouse.name = name;
  if (address) warehouse.address = address;
  if (city) warehouse.city = city;
  if (state) warehouse.state = state;
  if (isActive !== undefined) warehouse.isActive = isActive;

  await warehouse.save();

  res.json({ warehouse });
});

module.exports = { getWarehouses, createWarehouse, getWarehouse, updateWarehouse };
