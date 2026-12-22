const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 255,
      validate: {
        validator: function (v) {
          return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: 'Invalid email format'
      }
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30
    },
    address: {
      type: String,
      trim: true,
      maxlength: 255
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

supplierSchema.index({ name: 1 });
supplierSchema.index({ isActive: 1 });
supplierSchema.index({ email: 1 });
supplierSchema.index({ city: 1 });

module.exports = mongoose.model('Supplier', supplierSchema);
