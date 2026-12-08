import { getCardView } from '../services/card.service.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getCard = asyncHandler(async (req, res) => {
  sendSuccess(res, await getCardView(req.user));
});
