// In-memory rate limiter for tracking failed login attempts by IP
const rateLimitStore = new Map()

const RATE_LIMIT_WINDOW = 15 * 60 * 1000 // 15 minutes in milliseconds
const MAX_FAILED_ATTEMPTS = 5

// Track failed login attempt
export function trackFailedAttempt(ipAddress) {
  const now = Date.now()
  const record = rateLimitStore.get(ipAddress)

  if (!record) {
    // First failed attempt
    rateLimitStore.set(ipAddress, {
      count: 1,
      windowStart: now
    })
    return false // Not rate limited
  }

  // Check if window has expired
  if (now - record.windowStart > RATE_LIMIT_WINDOW) {
    // Reset window
    rateLimitStore.set(ipAddress, {
      count: 1,
      windowStart: now
    })
    return false // Not rate limited
  }

  // Increment count within current window
  record.count += 1
  rateLimitStore.set(ipAddress, record)

  // Check if limit exceeded
  return record.count > MAX_FAILED_ATTEMPTS
}

// Check if IP is rate limited
export function isRateLimited(ipAddress) {
  const now = Date.now()
  const record = rateLimitStore.get(ipAddress)

  if (!record) {
    return false
  }

  // Check if window has expired
  if (now - record.windowStart > RATE_LIMIT_WINDOW) {
    // Clean up expired record
    rateLimitStore.delete(ipAddress)
    return false
  }

  return record.count > MAX_FAILED_ATTEMPTS
}

// Reset rate limit for IP (e.g., on successful login)
export function resetRateLimit(ipAddress) {
  rateLimitStore.delete(ipAddress)
}

// Cleanup stale entries (optional, can be called periodically)
export function cleanupRateLimitStore() {
  const now = Date.now()
  
  for (const [ipAddress, record] of rateLimitStore.entries()) {
    if (now - record.windowStart > RATE_LIMIT_WINDOW) {
      rateLimitStore.delete(ipAddress)
    }
  }
}

// Run cleanup every hour
setInterval(cleanupRateLimitStore, 60 * 60 * 1000)
