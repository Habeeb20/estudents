// import mongoose from 'mongoose';

// const itemSchema = new mongoose.Schema(
//   {
//     productId: { type: String, required: true },
//     estoresOrderId: String,
//     name: String,
//     image: String,
//     sellerName: String,
//     originalPrice: Number,
//     discountPercent: Number,
//     price: Number, // discounted unit price
//     quantity: Number,
//     subtotal: Number,
//   },
//   { _id: false },
// );

// // One entry per seller order created on Estores
// const sellerOrderSchema = new mongoose.Schema(
//   {
//     estoresOrderId: { type: String, required: true },
//     orderNumber: String,
//     sellerId: String,
//     sellerName: String,
//     status: String,
//     paymentStatus: String,
//     deliveryCode: String,
//     totalAmount: Number,
//   },
//   { _id: false },
// );

// const studentOrderSchema = new mongoose.Schema(
//   {
//     user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
//     studentCard: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentCard', required: true },
//     cardNumber: String, // card used for the discount, frozen at purchase time
//     reference: { type: String, required: true, unique: true }, // Paystack reference shared with Estores

//     items: [itemSchema],
//     sellerOrders: [sellerOrderSchema],

//     delivery: {
//       fullName: String,
//       phone: String,
//       email: String,
//       address: String,
//       city: String,
//       state: String,
//       note: String,
//     },

//     pricing: {
//       originalTotal: Number,
//       discount: Number,
//       total: Number,
//     },
//     currency: { type: String, default: 'NGN' },

//     paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
//     status: {
//       type: String,
//       enum: ['awaiting_payment', 'placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
//       default: 'awaiting_payment',
//     },
//     needsRefund: { type: Boolean, default: false },
//     paidAt: Date,
//     lastSyncedAt: Date,
//   },
//   { timestamps: true },
// );

// studentOrderSchema.index({ user: 1, createdAt: -1 });

// export default mongoose.model('StudentOrder', studentOrderSchema);






























// estudent/models/StudentOrder.js
import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    sellerId: String,
    estoresOrderId: String,
    name: String,
    image: String,
    sellerName: String,
    originalPrice: Number,
    discountPercent: Number,
    price: Number, // discounted unit price
    quantity: Number,
    subtotal: Number,
    platformFee: Number,
    sellerAmount: Number,
  },
  { _id: false },
);

// Mirror of one Estores Order document
const sellerOrderSchema = new mongoose.Schema(
  {
    estoresOrderId: { type: String, required: true },
    orderNumber: String,
    sellerId: String,
    sellerName: String,
    source: String,
    status: String,
    paymentStatus: String,
    paymentMethod: String,
    fulfillmentType: String,
    paystackReference: String,
    paystackSplitUsed: Boolean,
    deliveryCode: String, // legacy top-level copy
    pickupCode: String,

    pickup: {
      pickedUpBy: String,
      agentName: String,
      agentPhone: String,
      code: String, // pickup code (student sees it; hidden from sellers/admin APIs)
      isCodeVerified: { type: Boolean, default: false },
    },
    delivery: {
      address: String,
      city: String,
      state: String,
      recipientName: String,
      recipientPhone: String,
      deliveryCode: String,
      isCodeVerified: { type: Boolean, default: false },
      agreedDeliveryFee: Number,
      assignedRider: { name: String, phone: String },
    },

    transportFee: { type: Number, default: 0 },
    transportFeeDetails: mongoose.Schema.Types.Mixed,
    totalAmount: Number,
    totalPlatformFee: Number,
    totalSellerAmount: Number,

    acceptedAt: Date,
    estimatedPrepMinutes: Number,
    sellerNote: String,
    cancelledAt: Date,
    cancelledByRole: String,
    cancellationReason: String,
    refundStatus: String,

    estoresCreatedAt: Date,
    estoresUpdatedAt: Date,
  },
  { _id: false },
);

const studentOrderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    studentCard: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentCard', required: true },
    cardNumber: String,
    reference: { type: String, required: true, unique: true }, // Paystack reference shared with Estores

    items: [itemSchema],
    sellerOrders: [sellerOrderSchema],

    fulfillmentType: { type: String, enum: ['pickup', 'delivery'] },
    // Top-level convenience copies (first/only Estores order). Source of truth is sellerOrders[].
    pickupCode: String,
    deliveryCode: String,
    transportFee: { type: Number, default: 0 },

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
      itemsTotal: Number,
      transportFee: Number,
      total: Number,
    },
    currency: { type: String, default: 'NGN' },

    paymentMethod: { type: String, default: 'online' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    status: {
      type: String,
      enum: ['awaiting_payment', 'placed', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'awaiting_payment',
    },
    needsRefund: { type: Boolean, default: false },
    paidAt: Date,
    lastSyncedAt: Date,
  },
  { timestamps: true },
);

studentOrderSchema.index({ user: 1, createdAt: -1 });
studentOrderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('StudentOrder', studentOrderSchema);