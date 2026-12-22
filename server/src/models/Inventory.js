const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema(
  {
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantityOnHand: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },
    quantityReserved: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

inventorySchema.index({ warehouse: 1, product: 1 }, { unique: true });
inventorySchema.index({ warehouse: 1 });
inventorySchema.index({ product: 1 });

inventorySchema.virtual('availableQuantity').get(function () {
  return this.quantityOnHand - this.quantityReserved;
});

inventorySchema.set('toJSON', { virtuals: true });
inventorySchema.set('toObject', { virtuals: true });

inventorySchema.pre('save', function (next) {
  if (this.quantityReserved > this.quantityOnHand) {
    next(new Error('Reserved quantity cannot exceed quantity on hand'));
  }
  next();
});

module.exports = mongoose.model('Inventory', inventorySchema);
