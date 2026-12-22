const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema(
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
    movementType: {
      type: String,
      enum: [
        'PURCHASE_RECEIPT',
        'ORDER_RESERVATION',
        'ORDER_RELEASE',
        'ORDER_FULFILLMENT',
        'ADJUSTMENT_IN',
        'ADJUSTMENT_OUT'
      ],
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    referenceType: {
      type: String,
      enum: ['PurchaseOrder', 'SalesOrder', 'ManualAdjustment'],
      required: true
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

stockMovementSchema.index({ warehouse: 1, createdAt: -1 });
stockMovementSchema.index({ product: 1, createdAt: -1 });
stockMovementSchema.index({ movementType: 1 });
stockMovementSchema.index({ referenceType: 1, referenceId: 1 });
stockMovementSchema.index({ performedBy: 1, createdAt: -1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
