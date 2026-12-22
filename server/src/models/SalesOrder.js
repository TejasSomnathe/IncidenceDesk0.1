const mongoose = require('mongoose');

const salesOrderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);

const salesOrderSchema = new mongoose.Schema(
  {
    salesOrderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 255,
      validate: {
        validator: function (v) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: 'Invalid email format'
      }
    },
    customerPhone: {
      type: String,
      trim: true,
      maxlength: 30
    },
    warehouse: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true
    },
    items: {
      type: [salesOrderItemSchema],
      validate: {
        validator: function (arr) {
          return arr && arr.length > 0;
        },
        message: 'At least one item is required'
      }
    },
    subtotal: {
      type: Number,
      default: 0,
      min: 0
    },
    status: {
      type: String,
      enum: ['DRAFT', 'CONFIRMED', 'FULFILLED', 'CANCELLED'],
      default: 'DRAFT'
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    confirmedAt: {
      type: Date
    },
    fulfilledAt: {
      type: Date
    },
    cancelledAt: {
      type: Date
    }
  },
  { timestamps: true }
);

salesOrderSchema.index({ salesOrderNumber: 1 });
salesOrderSchema.index({ warehouse: 1 });
salesOrderSchema.index({ status: 1 });
salesOrderSchema.index({ createdBy: 1 });
salesOrderSchema.index({ createdAt: -1 });
salesOrderSchema.index({ customerName: 'text', customerEmail: 'text' });

module.exports = mongoose.model('SalesOrder', salesOrderSchema);
