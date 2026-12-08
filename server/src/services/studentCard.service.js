import StudentCard from '../models/StudentCard.js';

const MESSAGES = {
  NO_CARD: 'Student deals are for students with an active student card. Get your student card first, then come back to shop.',
  CARD_INACTIVE: 'Your student card isn’t active yet. Complete your face verification to activate it.',
  CARD_SUSPENDED: 'Your student card is suspended, so student prices are unavailable. Please contact support.',
  CARD_EXPIRED: 'Your student card has expired. Renew it to keep enjoying student prices.',
};

/** A student can shop only with a card that is active and not expired. */
export async function getCardEligibility(userId) {
  const card = await StudentCard.findOne({ user: userId });

  let code = null;
  if (!card) code = 'NO_CARD';
  else if (card.status === 'awaiting_liveness') code = 'CARD_INACTIVE';
  else if (card.status !== 'active') code = 'CARD_SUSPENDED';
  else if (card.expiresAt <= new Date()) code = 'CARD_EXPIRED';

  if (code) return { eligible: false, code, message: MESSAGES[code], card: card ?? null };
  return { eligible: true, code: null, message: '', card };
}