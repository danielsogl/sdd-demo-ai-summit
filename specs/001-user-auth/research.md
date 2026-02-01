# Research: User Authentication

**Feature**: User Authentication  
**Date**: February 1, 2026  
**Status**: Complete

## Overview

This document consolidates research for implementing stateless JWT authentication with refresh token rotation in an Express 5 API using Node.js 22. All technical unknowns from the planning phase have been resolved through best practices analysis.

## Technology Decisions

### 1. JWT Token Strategy

**Decision**: Short-lived access tokens (15 minutes) + long-lived refresh tokens (7 days) with rotation

**Rationale**:
- **Access Token (15 min)**: Short expiry minimizes exposure window if token is compromised. Stateless validation (no DB lookup) enables high performance for frequent API calls.
- **Refresh Token (7 days)**: Stored server-side for revocation capability. Rotation on each use prevents replay attacks and provides detection mechanism for stolen tokens.
- **Separation of concerns**: Access tokens handle authentication for protected endpoints (stateless, fast). Refresh tokens handle session management (stateful, secure).

**Alternatives considered**:
- **Single long-lived JWT**: Rejected because tokens cannot be revoked without adding server-side state, defeating JWT's stateless benefit. Security risk if token is compromised.
- **Session-based auth with cookies**: Rejected because requirements specify "stateless auth" and JWT explicitly. Would require session store and doesn't scale horizontally as easily.
- **Opaque tokens**: Rejected because every request would require database lookup, reducing performance compared to JWT signature validation.

**Implementation approach**:
- Use `jsonwebtoken` library with HS256 algorithm (symmetric signing, sufficient for single-service API)
- Access token payload: `{ userId, exp, iat, type: 'access' }`
- Refresh token: Generate crypto-random string, store in database with user_id and expiry
- Token rotation: Atomic transaction that invalidates old refresh token and creates new one

### 2. Password Hashing

**Decision**: bcrypt with cost factor 12

**Rationale**:
- **bcrypt designed for passwords**: Intentionally slow algorithm with adaptive cost factor. Resistant to GPU-based brute force attacks.
- **Cost factor 12**: Constitution mandates this value. Provides ~250-350ms hashing time (2^12 iterations), balancing security with user experience. Modern GPUs can still compute millions of MD5 hashes per second, but bcrypt remains expensive.
- **Built-in salt**: bcrypt automatically generates and stores salt in the hash output, preventing rainbow table attacks.

**Alternatives considered**:
- **argon2**: Rejected despite being newer and memory-hard. Constitution specifies bcrypt, and argon2 requires native dependencies that complicate deployment.
- **PBKDF2**: Rejected because more vulnerable to GPU attacks compared to bcrypt. PBKDF2 is HMAC-based and parallelizes efficiently on GPUs.
- **scrypt**: Rejected for same reasons as argon2 - constitution specifies bcrypt, and scrypt has less mature Node.js ecosystem.

**Implementation approach**:
- Use `bcrypt` npm package (well-maintained, 20M+ weekly downloads)
- Hash on registration: `await bcrypt.hash(plainPassword, 12)`
- Verify on login: `await bcrypt.compare(plainPassword, storedHash)`
- Never log, return, or expose hashes outside of internal verification

### 3. Database Choice

**Decision**: better-sqlite3 (synchronous SQLite driver)

**Rationale**:
- **Constitution-specified**: Constitution explicitly lists better-sqlite3 as the database technology.
- **Atomic transactions**: SQLite supports ACID transactions required for safe refresh token rotation (constitution dependency). Can wrap invalidation + creation in single transaction.
- **Embedded database**: No separate database server required. Simplifies development and deployment for authentication API.
- **Performance**: better-sqlite3 is synchronous and faster than async alternatives for read-heavy workloads (token validation lookups).

**Alternatives considered**:
- **PostgreSQL**: Rejected because constitution specifies SQLite. Would require separate database server and connection pooling complexity.
- **node-sqlite3 (async)**: Rejected in favor of better-sqlite3 (synchronous). Constitution specifies better-sqlite3, and synchronous API is simpler for this use case.

**Implementation approach**:
- Initialize database with migrations in `src/db/database.js`
- Use prepared statements for all queries (prevent SQL injection)
- Wrap token rotation in transactions: `db.transaction(() => { invalidateOldToken(); createNewToken(); })()`
- Schema: `users` table (id, email unique, password_hash, created_at), `refresh_tokens` table (token unique, user_id fk, expires_at, created_at)

### 4. Rate Limiting Strategy

**Decision**: In-memory IP-based rate limiting with 15-minute sliding window

**Rationale**:
- **In-memory store**: For MVP, a Map structure tracking failed attempts by IP is sufficient. Resets on server restart are acceptable for authentication feature.
- **IP-based tracking**: Requirements specify rate limiting by IP address (FR-010). Simple to implement and effective against distributed brute force from single source.
- **15-minute window**: Requirement-specified window (FR-010). Provides balance between security and user experience (user won't be locked out for extended period).

**Alternatives considered**:
- **express-rate-limit middleware**: Rejected because requirements specify custom 5-attempt limit specifically for failed logins, not all requests. General rate limiting middleware would apply too broadly.
- **Redis-backed rate limiting**: Rejected for MVP. Adds infrastructure dependency. In-memory is sufficient for single-server deployment specified in constitution.
- **Progressive delays**: Rejected because requirements specify hard cutoff at 5 attempts, not progressive backoff.

**Implementation approach**:
- Maintain `Map<string, { count: number, windowStart: number }>`
- On failed login: Increment count for IP, return 429 if count >= 5 within 15 minutes
- Clean up stale entries periodically to prevent memory leak
- Reset counter on successful login (debatable - spec doesn't specify, but improves UX)

### 5. Email Validation

**Decision**: Regex pattern matching RFC 5322 basic format

**Rationale**:
- **Requirements specify RFC 5322**: FR-002 mandates email format conformance to this standard
- **Practical approach**: Full RFC 5322 compliance is complex (supports comments, quoted strings, etc.). Use practical regex that catches 99% of real emails while rejecting obvious invalid formats.
- **No verification**: Requirements explicitly exclude email verification (out of scope section), so format validation is sufficient.

**Alternatives considered**:
- **email-validator library**: Rejected to minimize dependencies. Simple regex is sufficient for format validation without semantic verification.
- **DNS MX lookup**: Rejected because it's beyond format validation and requirements don't specify domain verification. Also adds latency and external dependency.

**Implementation approach**:
- Pattern: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` (basic but catches most invalid formats)
- Alternative stricter pattern if needed: `/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/`
- Validate on registration and login (though login could technically skip it, registration must enforce)

### 6. Testing Strategy

**Decision**: Vitest + supertest for integration testing all route handlers

**Rationale**:
- **Constitution-mandated**: Constitution specifies Vitest + supertest as the testing stack
- **Integration tests**: Requirements focus on API behavior, not internal unit logic. Integration tests via HTTP requests validate the full stack (routing → middleware → services → database).
- **TDD cycle**: Constitution mandates Test Integrity principle - write tests before implementation.

**Alternatives considered**:
- **Jest**: Rejected because constitution specifies Vitest. Vitest is faster and has better ESM support.
- **Mocha/Chai**: Rejected for same reason - constitution specifies Vitest.
- **Unit tests instead of integration**: Rejected because authentication flows are integration-heavy. Mocking database and middleware reduces test value.

**Implementation approach**:
- One test file per endpoint: `auth.register.test.js`, `auth.login.test.js`, `auth.refresh.test.js`, `auth.logout.test.js`, `auth.me.test.js`
- Test structure: Setup database → Make HTTP request via supertest → Assert response status and body → Verify database state
- Run with verbose output: `npm test` (constitution requirement)
- Coverage target: 100% of route handlers (constitution: "all route handlers MUST be covered")

### 7. Error Handling Patterns

**Decision**: Centralized error handling with try/catch in all route handlers + Express error middleware

**Rationale**:
- **Constitution requirement**: Error Handling principle mandates try/catch in every route handler
- **Consistent error responses**: All errors follow same format for client predictability
- **Security**: Generic 500 messages prevent information disclosure (constitution: "no stack traces")
- **Logging**: Failed auth attempts logged with IP/timestamp as constitution requires

**Alternatives considered**:
- **Express-async-errors library**: Rejected because explicit try/catch is clearer and constitution specifically requires it in each handler
- **Domain-based error handling**: Rejected as over-engineered for authentication API scope

**Implementation approach**:
```javascript
// In each route handler
try {
  // Handler logic
} catch (error) {
  console.error('[AUTH]', error) // Log with context
  res.status(500).json({ error: 'Internal server error' }) // Generic message
}

// Security errors return specific status
if (invalidCredentials) {
  return res.status(401).json({ error: 'Invalid credentials' })
}
```

### 8. Response Header Security

**Decision**: Cache-Control: no-store on all /auth endpoints

**Rationale**:
- **Constitution requirement**: Section I (Security-First) and FR-024 mandate this header
- **Prevents caching**: Authentication responses contain sensitive data (tokens). Browser or proxy caching could expose tokens in shared environments.
- **HTTP specification**: no-store directive prevents any caching, including browser back-button cache

**Implementation approach**:
- Add middleware to all /auth routes: `res.setHeader('Cache-Control', 'no-store')`
- Or implement in each route handler before sending response
- Verify in tests that header is present in every /auth response

## Security Best Practices

### JWT Secret Management

**Decision**: Environment variable for JWT signing secret

**Rationale**:
- Secret must never be committed to version control
- Should be generated as cryptographically secure random string (256+ bits)
- Rotation requires invalidating all issued tokens (acceptable during development, managed carefully in production)

**Implementation**: 
```javascript
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(64).toString('hex')
if (!process.env.JWT_SECRET) {
  console.warn('WARNING: Using generated JWT_SECRET. Set JWT_SECRET env var for production.')
}
```

### SQL Injection Prevention

**Decision**: Prepared statements for all database queries

**Rationale**:
- better-sqlite3 supports prepared statements that automatically escape parameters
- Never concatenate user input into SQL strings
- Even with SQLite (which has limited multi-statement support), prepared statements are mandatory defense

**Implementation**:
```javascript
const stmt = db.prepare('SELECT * FROM users WHERE email = ?')
const user = stmt.get(email) // Safe from SQL injection
```

### Token Invalidation on Logout

**Decision**: Delete refresh token from database on logout

**Rationale**:
- Requirement FR-019: "System MUST invalidate refresh token in persistent storage upon logout"
- Access tokens cannot be invalidated (stateless), but their short 15-minute lifetime limits exposure
- Refresh token deletion prevents obtaining new access tokens, effectively ending session

**Implementation**:
```javascript
db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(refreshToken)
```

## Open Questions and Edge Cases

### Edge Case: Concurrent Token Refresh

**Scenario**: User has app open in two browser tabs. Access token expires. Both tabs simultaneously attempt to refresh.

**Research finding**: This is the "refresh token reuse detection" problem. 

**Recommended approach**: 
1. First request arrives, rotates token successfully
2. Second request arrives with now-invalidated token
3. Detect this as potential token theft (token used twice)
4. **Conservative**: Reject second request with 401, require re-login
5. **Lenient** (for better UX): Allow small grace period (5-10 seconds) where old token still works, but log the incident

**Decision for this implementation**: Conservative approach. Constitution prioritizes security over convenience. Second simultaneous refresh gets 401. User must handle refresh retry with exponential backoff in client.

### Edge Case: Rate Limit During Legitimate Forgot Password Scenario

**Scenario**: User genuinely forgets password, tries multiple times, gets rate-limited.

**Research finding**: This is inherent trade-off in rate limiting. Cannot distinguish between brute force attack and frustrated user.

**Recommended approach**: 
- Maintain rate limit (security takes precedence)
- Requirements explicitly exclude password reset (out of scope), so rate-limited users cannot reset
- In future with password reset: Rate limit applies to login, not reset flow. User should use reset instead of guessing.

**Decision**: Accept this limitation. Constitution prioritizes security. User must wait 15 minutes or try from different IP.

### Edge Case: Token Expiration at Exactly 7 Days

**Scenario**: Refresh token created at timestamp T. Request arrives at T + 7 days exactly (to the millisecond).

**Research finding**: Depends on comparison operator (< vs <=) in expiration check.

**Decision**: Use `expires_at > Date.now()` comparison. Token is valid if current time is before expiration. At exact expiration time, token is considered expired (inclusive upper bound). Aligns with requirement FR-017 "7 days" and common JWT practice.

## Dependencies and Versions

Final dependency list based on research:

```json
{
  "dependencies": {
    "express": "^5.0.0",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.2",
    "better-sqlite3": "^9.2.2"
  },
  "devDependencies": {
    "vitest": "^1.0.4",
    "supertest": "^6.3.3"
  }
}
```

All dependencies are constitution-approved (explicitly listed or required for specified testing approach).

## Conclusion

All technical unknowns have been resolved. The authentication feature can proceed to Phase 1 (Design & Contracts) with the following confirmed decisions:

- **Architecture**: Express 5 REST API with JWT access tokens + database-backed refresh tokens
- **Security**: bcrypt (cost 12), token rotation, rate limiting, prepared statements
- **Data**: SQLite with atomic transactions
- **Testing**: Vitest + supertest integration tests (TDD cycle)
- **Code Style**: ES modules, async/await, constitution formatting rules

No NEEDS CLARIFICATION items remain. All choices align with requirements and constitution.
