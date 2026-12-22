const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const { validatePageLimit, buildSort, sanitizeSearch, isValidObjectId } = require('../utils/validators');
const { generateToken } = require('../utils/token');

const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, search, role, isActive, sortBy } = req.query;
  const { page: p, limit: l } = validatePageLimit(page, limit);

  const query = {};

  if (search) {
    query.$or = [
      { name: { $regex: sanitizeSearch(search), $options: 'i' } },
      { email: { $regex: sanitizeSearch(search), $options: 'i' } }
    ];
  }

  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';

  const sort = buildSort(sortBy, ['name', 'email', 'role', 'createdAt', 'isActive']);

  const [users, total] = await Promise.all([
    User.find(query).sort(sort).skip((p - 1) * l).limit(l).lean(),
    User.countDocuments(query)
  ]);

  res.json({
    users,
    pagination: {
      page: p,
      limit: l,
      total,
      pages: Math.ceil(total / l)
    }
  });
});

const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!['manager', 'staff'].includes(role)) {
    throw new AppError('Invalid role. Can only create manager or staff accounts', 400);
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role,
    isActive: true
  });

  res.status(201).json({
    message: 'User created',
    user: user.toSafeJSON()
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, email, role, isActive } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (req.user._id.toString() === id && isActive === false) {
    throw new AppError('Cannot deactivate your own admin account', 400);
  }

  if (email) {
    const existing = await User.findOne({ email: email.toLowerCase(), _id: { $ne: id } });
    if (existing) {
      throw new AppError('Email already in use', 409);
    }
    user.email = email.toLowerCase();
  }

  if (name) user.name = name;
  if (role) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();

  res.json({ user: user.toSafeJSON() });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid user ID', 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (req.user._id.toString() === id) {
    throw new AppError('Cannot change your own account status', 400);
  }

  user.isActive = !user.isActive;
  await user.save();

  res.json({ user: user.toSafeJSON() });
});

module.exports = { getUsers, createUser, updateUser, toggleUserStatus };
