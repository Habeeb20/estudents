import { env } from '../config/env.js';

export const REFRESH_COOKIE = 'refresh_token';

const baseOptions = () => ({
  httpOnly: true,
  secure: env.isProd || env.cookie.sameSite === 'none',
  sameSite: env.cookie.sameSite,
  path: '/api/v1/auth',
});

export const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, {
    ...baseOptions(),
    maxAge: env.jwt.refreshDays * 24 * 60 * 60 * 1000,
  });

export const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, baseOptions());
