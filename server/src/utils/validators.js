const mongoose = require('mongoose');

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const sanitizeSearch = (search) => {
  if (!search) return '';
  return search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const validatePageLimit = (page, limit, maxLimit = 100) => {
  const p = Math.max(1, parseInt(page) || 1);
  const l = Math.min(maxLimit, Math.max(1, parseInt(limit) || 20));
  return { page: p, limit: l };
};

const buildSort = (sortBy, allowedFields, defaultSort = { createdAt: -1 }) => {
  if (!sortBy) return defaultSort;
  const [field, order] = sortBy.split(':');
  if (allowedFields.includes(field)) {
    return { [field]: order === 'asc' ? 1 : -1 };
  }
  return defaultSort;
};

const allowlistUpdate = (body, allowedFields) => {
  const updates = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }
  return updates;
};

module.exports = {
  isValidObjectId,
  sanitizeSearch,
  validatePageLimit,
  buildSort,
  allowlistUpdate
};
