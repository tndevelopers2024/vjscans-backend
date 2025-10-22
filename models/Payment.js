const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quotation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quotation'
  },
  gateway: {
    type: String,
    enum: ['razorpay', 'paypal', 'purchase_order', 'admin_manual'],
    required: true
  },
  orderId: String,
  paymentId: String,
  signature: String, // Razorpay signature (optional)
  amount: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  hoursPurchased: {
    type: Number,
    required: true
  },

  // Generic status (Razorpay, PayPal, PO)
  status: {
    type: String,
    enum: ['success', 'failed', 'pending', 'payment_received'],
    default: 'pending'
  },

  // Admin manual-specific status
  adminStatus: {
    type: String,
    enum: ['not_yet_received', 'received'],
    default: 'not_yet_received'
  },

  paymentDate: {
    type: Date,
    default: Date.now
  },

  // 👇 Purchase order support
  purchaseOrderFile: String,
  fileType: String,
  fileSize: Number,

  // 👇 New: Admin audit fields
  adminUpdates: [
    {
      admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // which admin changed
      status: {
        type: String,
        enum: ['not_yet_received', 'partial_payment_received', 'received'],
      },
      amount: Number, // optional, for partial payments
      note: String, // optional admin note
      updatedAt: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model('Payment', paymentSchema);
