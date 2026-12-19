/**
 * Maps raw Supabase/auth errors to professional, user-facing messages.
 * Raw provider messages ("Invalid API key", "User already registered",
 * GoTrue internals) should never reach the UI.
 */

type TranslateFn = (id: string, fallback?: string) => string;

export function toUserFacingError(error: unknown, t: TranslateFn): string {
  const err = error as { message?: string; code?: string; status?: number } | null;
  const msg = (err?.message ?? String(error ?? '')).toLowerCase();
  const status = err?.status;

  if (
    status === 0 ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed')
  ) {
    return t('auth_err_network', 'Cannot reach the server. Check your connection and try again.');
  }

  if (status === 429 || msg.includes('rate limit') || msg.includes('security purposes')) {
    return t('auth_err_rate_limit', 'Too many attempts. Please wait a moment and try again.');
  }

  if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
    return t('auth_err_invalid_credentials', 'Incorrect email or password.');
  }

  if (
    (msg.includes('already') && (msg.includes('registered') || msg.includes('exists'))) ||
    msg.includes('user already')
  ) {
    return t(
      'auth_err_email_exists',
      'An account with this email already exists. Try logging in instead.'
    );
  }

  if (
    msg.includes('password') &&
    (msg.includes('at least') || msg.includes('characters') || msg.includes('weak') || msg.includes('should be'))
  ) {
    return t('auth_err_weak_password', 'Password must be at least 6 characters.');
  }

  if (
    msg.includes('email') &&
    (msg.includes('invalid') || msg.includes('validate') || msg.includes('format') || msg.includes('address'))
  ) {
    return t('auth_err_invalid_email', 'Please enter a valid email address.');
  }

  if (msg.includes('email not confirmed') || msg.includes('not confirmed')) {
    return t('auth_err_email_not_confirmed', 'Please confirm your email address before logging in.');
  }

  // Everything else (including provider internals like "Invalid API key")
  // gets a generic professional message.
  return t('auth_err_generic', 'Something went wrong. Please try again.');
}
