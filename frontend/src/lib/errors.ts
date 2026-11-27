import type { MessageKey } from './i18n'

/**
 * The API sends a `code` beside every error body (S5). Codes are the contract;
 * the prose is for humans and may be reworded without breaking the client.
 */
const BY_CODE: Record<string, MessageKey> = {
  unauthorized: 'errors.session',
  forbidden: 'errors.forbidden',
  not_found: 'errors.notFound',
  rate_limited: 'errors.rateLimit',
  invalid_value: 'errors.validation',
  empty_update: 'errors.validation',
  payload_too_large: 'errors.validation',
  ai_unavailable: 'errors.aiUnavailable',
  ai_empty: 'errors.ai',
  image_unavailable: 'ai.imageUnavailable',
  image_provider_error: 'ai.imageUnavailable',
  internal: 'errors.generic',
}

export function friendlyError(
  err: unknown,
  fallback: MessageKey = 'errors.generic'
): MessageKey {
  const raw =
    err instanceof Error ? err.message : typeof err === 'string' ? err : String(err ?? '')
  const msg = raw.toLowerCase()

  if (!raw.trim()) return fallback

  const coded = raw.match(/"code"\s*:\s*"([a-z_]+)"/)
  if (coded && BY_CODE[coded[1]]) return BY_CODE[coded[1]]

  if (msg.includes('missing bearer') || msg.includes('401') || msg.includes('unauthorized') || msg.includes('invalid or expired token')) {
    return 'errors.session'
  }
  if (msg.includes('403') || msg.includes('forbidden') || msg.includes('row-level security')) {
    return 'errors.forbidden'
  }
  if (msg.includes('404') || msg.includes('not found') || msg.includes('no rows')) {
    return 'errors.notFound'
  }
  if (msg.includes('429') || msg.includes('rate limit') || msg.includes('quota') || msg.includes('insufficient_quota') || msg.includes('ถี่เกินกำหนด')) {
    return 'errors.rateLimit'
  }
  if (msg.includes('failed to fetch') || msg.includes('fetch failed') || msg.includes('network') || msg.includes('econnrefused') || msg.includes('unable to connect') || msg.includes('typo in the url')) {
    return 'errors.network'
  }
  if (msg.includes('invalid login') || msg.includes('invalid credentials') || msg.includes('invalid_grant')) {
    return 'errors.invalidCredentials'
  }
  if (msg.includes('validation') || msg.includes('invalid ') || msg.includes('expected string')) {
    return 'errors.validation'
  }
  if (msg.includes('already registered') || msg.includes('already been registered') || msg.includes('user already')) {
    return 'errors.emailTaken'
  }
  if (msg.includes('email not confirmed')) {
    return 'errors.emailUnconfirmed'
  }
  if (msg.includes('password')) {
    return 'errors.weakPassword'
  }
  if (msg.includes('email')) {
    return 'errors.invalidEmail'
  }
  if (msg.includes('not available on the current ai plan') || msg.includes('image_unavailable')) {
    return 'ai.imageUnavailable'
  }
  if (msg.includes('ai_unavailable')) {
    return 'errors.aiUnavailable'
  }
  if (msg.includes('chat failed') || msg.includes('semantic search failed') || msg.includes('openai') || msg.includes('ai ')) {
    return 'errors.ai'
  }
  return fallback
}
