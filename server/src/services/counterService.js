const Counter = require('../models/Counter');

const getNextSequence = async (name) => {
  const counter = await Counter.findOneAndUpdate(
    { name },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return counter.seq;
};

const generateOrderNumber = async (prefix) => {
  const year = new Date().getFullYear();
  const seq = await getNextSequence(`${prefix}-${year}`);
  return `${prefix}-${year}-${String(seq).padStart(5, '0')}`;
};

module.exports = { getNextSequence, generateOrderNumber };
