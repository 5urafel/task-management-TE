export const AUTH_COOKIE = 'access_token';
export const SESSION_SECONDS = 7 * 24 * 60 * 60; // 7 days (JWT and cookie)

export const OTP_TTL_MS = 5 * 60 * 1000; // codes expire after 5 minutes
export const MAX_OTP_ATTEMPTS = 5;
export const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between emails
