import { getCardView } from '../services/card.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

// controllers/studentCardController.js
import StudentCard from '../models/StudentCard.js';

export const getCard = asyncHandler(async (req, res) => {
  sendSuccess(res, await getCardView(req.user));
});



// GET /api/student-cards/:cardNumber/user
export const getUserByCardNumber = async (req, res) => {
  try {
    const cardNumber = String(req.params.cardNumber || '').trim();

    if (!/^[A-Za-z0-9-]{6,40}$/.test(cardNumber)) {
      return res.status(400).json({ message: 'Invalid card number format' });
    }

    const card = await StudentCard.findOne({ cardNumber })
      .populate({
        path: 'user',
        // select:false fields (password, tokens, OTP, face descriptor) are
        // already excluded by the schema
        select: '-__v',
      })
      // Rename these to match your Payment and Liveness models.
      // A whitelist is safer than returning the whole document.
      .populate({ path: 'payment', select: 'reference amount status paidAt' })
      .populate({ path: 'liveness', select: 'status verifiedAt' })
      .lean();

    if (!card || !card.user) {
      return res.status(404).json({ message: 'No student found for this card number' });
    }

    const { user, ...cardDetails } = card;

    const now = new Date();
    const cardActive =
      card.status === 'active' &&
      card.expiresAt > now &&
      user.status === 'active';

    // lean() skips the schema's toJSON transform, so add the computed field here
    user.fullName = `${user.firstName} ${user.lastName}`;

    res.json({
      success: true,
      cardActive,
      card: cardDetails,
      user,
    });
  } catch (err) {
    console.error('getUserByCardNumber error:', err);
    res.status(500).json({ message: err.message });
  }
};







// res.json({
//   success: true,
//   cardActive,
//   card: {
//     cardNumber: card.cardNumber,
//     status: card.status,
//     expiresAt: card.expiresAt,
//   },
//   holder: {
//     fullName: card.holder?.fullName,
//     institution: card.holder?.institution,
//     photo: user.profilePhoto?.url,
//   },
// });