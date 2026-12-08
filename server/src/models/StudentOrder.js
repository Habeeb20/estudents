import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    estoresOrderId: String,
    name: String,
    image: String,
    sellerName: String,
    originalPrice: Number,
    discountPercent: Number,
    price: Number, // discounted unit price
    quantity: Number,
    subtotal: Number,
  },
  { _id: false },
);

// One entry per seller order created on Estores
const sellerOrderSchema = new mongoose.Schema(
  {
    estoresOrderId: { type: String, required: true },
    orderNumber: String,
    sellerId: String,
    sellerName: String,
    status: String,
    paymentStatus: String,
    deliveryCode: String,
    totalAmount: Number,
  },
  { _id: false },
);

const studentOrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentCard: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentCard', required: true },
    cardNumber: String, // card used for the discount, frozen at purchase time
    reference: { type: String, required: true, unique: true }, // Paystack reference shared with Estores

    items: [itemSchema],
    sellerOrders: [sellerOrderSchema],

    delivery: {
      fullName: String,
      phone: String,
      email: String,
      address: String,
      city: String,
      state: String,
      note: String,
    },

    pricing: {
      originalTotal: Number,
      discount: Number,
      total: Number,
    },
    currency: { type: String, default: 'NGN' },

    paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
    status: {
      type: String,
      enum: ['awaiting_payment', 'placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'awaiting_payment',
    },
    needsRefund: { type: Boolean, default: false },
    paidAt: Date,
    lastSyncedAt: Date,
  },
  { timestamps: true },
);

studentOrderSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('StudentOrder', studentOrderSchema);