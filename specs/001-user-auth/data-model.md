# Data Model: User Authentication

**Feature**: User Authentication  
**Date**: February 1, 2026  
**Status**: Complete

## Overview

This document defines the data entities, relationships, and validation rules for the user authentication system. The data model supports stateless JWT authentication with server-side refresh token management and IP-based rate limiting.

## Entity Relationship Diagram

```
┌─────────────────┐         ┌──────────────────────┐
│     users       │◄───────┤  refresh_tokens      │
│─────────────────│ 1    * │──────────────────────│
│ id (PK)         │         │ token (PK)           │
│ email (UNIQUE)  │         │ user_id (FK)         │
│ password_hash   │         │ expires_at           │
│ created_at      │         │ created_at           │
└─────────────────┘         └──────────────────────┘

┌──────────────────────┐
│   rate_limits        │  (in-memory, not persisted)
│──────────────────────│
│ ip_address (key)     │
│ failed_count         │
│ window_start         │
└──────────────────────┘
```

## Entities

### 1. User Account

**Purpose**: Represents a registered user in the system with authentication credentials.

**Storage**: `users` table in SQLite database

**Fields**:

| Field          | Type      | Constraints                  | Description                                      |
|----------------|-----------|------------------------------|--------------------------------------------------|
| id             | INTEGER   | PRIMARY KEY, AUTOINCREMENT   | Unique identifier for the user                   |
| email          | TEXT      | NOT NULL, UNIQUE             | User's email address (used as login username)    |
| password_hash  | TEXT      | NOT NULL                     | bcrypt hash of user's password (cost factor 12)  |
| created_at     | INTEGER   | NOT NULL, DEFAULT (timestamp)| Unix timestamp of account creation               |

**Indexes**:
- `PRIMARY KEY (id)` - Clustered index on id
- `UNIQUE INDEX idx_users_email (email)` - Fast lookup for login and duplicate prevention

**Validation Rules**:
- **email**: 
  - MUST conform to RFC 5322 basic format (FR-002)
  - MUST be unique across all users (FR-004)
  - MUST NOT be empty or whitespace only
  - Recommended pattern: `/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/`
  
- **password_hash**:
  - MUST be bcrypt hash with cost factor 12 (constitution requirement)
  - Plain password requirements (validated before hashing):
    - Minimum 8 characters (FR-003)
    - At least one uppercase letter (FR-003)
    - At least one lowercase letter (FR-003)
    - At least one number (FR-003)
  - MUST NEVER be returned in API responses (constitution requirement)
  
- **created_at**:
  - MUST be set to current Unix timestamp at creation time
  - MUST NOT be modifiable after creation

**Relationships**:
- One user can have zero or more refresh tokens (1:N with refresh_tokens)
- Cascade behavior: When user is deleted, all associated refresh tokens SHOULD be deleted (not in scope for MVP, but design consideration)

**State Transitions**:
- **Created**: User registers with valid email and password → User account created with hashed password
- **Authenticated**: User provides correct credentials → Refresh and access tokens generated
- **Active Session**: User has valid refresh token in database
- **Logged Out**: User explicitly logs out → Associated refresh tokens deleted
- **Expired Session**: All refresh tokens expired (>7 days) → User must re-authenticate

**SQL Schema**:
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

CREATE UNIQUE INDEX idx_users_email ON users(email);
```

---

### 2. Refresh Token

**Purpose**: Represents a valid authentication session for a user. Enables obtaining new access tokens without re-login. Stored server-side for revocation capability.

**Storage**: `refresh_tokens` table in SQLite database

**Fields**:

| Field      | Type    | Constraints                    | Description                                         |
|------------|---------|--------------------------------|-----------------------------------------------------|
| token      | TEXT    | PRIMARY KEY                    | Unique cryptographically random token value         |
| user_id    | INTEGER | NOT NULL, FOREIGN KEY (users)  | ID of user who owns this token                      |
| expires_at | INTEGER | NOT NULL                       | Unix timestamp when token expires (7 days from creation) |
| created_at | INTEGER | NOT NULL, DEFAULT (timestamp)  | Unix timestamp when token was created               |

**Indexes**:
- `PRIMARY KEY (token)` - Fast lookup during refresh operations
- `INDEX idx_refresh_tokens_user_id (user_id)` - Fast lookup for user's active tokens (logout all)
- `INDEX idx_refresh_tokens_expires_at (expires_at)` - Fast cleanup of expired tokens

**Validation Rules**:
- **token**:
  - MUST be cryptographically random (e.g., 32+ bytes from crypto.randomBytes)
  - MUST be unique across all refresh tokens
  - SHOULD be at least 128 bits of entropy
  - Recommended: 64-character hex string (256 bits)
  
- **user_id**:
  - MUST reference existing user in users table (foreign key constraint)
  - MUST NOT be NULL
  
- **expires_at**:
  - MUST be exactly 7 days (604800 seconds) from created_at (FR-017)
  - Token is expired if `Date.now() >= expires_at` (inclusive expiration check)
  
- **created_at**:
  - MUST be set to current Unix timestamp at creation time
  - MUST NOT be modifiable after creation

**Relationships**:
- Many refresh tokens belong to one user (N:1 with users)
- Foreign key constraint: user_id references users(id)

**State Transitions**:
- **Created**: User logs in or registers → New refresh token generated with 7-day expiration
- **Active**: Token exists in database and `Date.now() < expires_at` → Can be used for refresh
- **Used (Rotated)**: Token used to obtain new access token → Immediately deleted and replaced with new token (FR-014)
- **Expired**: `Date.now() >= expires_at` → Cannot be used, should be cleaned up
- **Invalidated (Logout)**: User logs out → Token deleted from database (FR-019)
- **Revoked (Security)**: Suspicious activity detected → Token deleted from database

**Lifecycle**:
1. Login/Register → Create refresh token with expires_at = now + 7 days
2. User uses refresh token → Validate expires_at, delete old token, create new token
3. Logout → Delete refresh token
4. Expiration → Token becomes invalid at 7-day mark

**SQL Schema**:
```sql
CREATE TABLE refresh_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

**Cleanup Strategy**:
- Expired tokens can be periodically purged: `DELETE FROM refresh_tokens WHERE expires_at < strftime('%s', 'now')`
- Not critical for MVP (table won't grow significantly), but good practice

---

### 3. Access Token

**Purpose**: Short-lived authentication credential for accessing protected endpoints. Stateless - not stored in database.

**Storage**: None (JWT verified cryptographically, not persisted)

**Structure**: JSON Web Token (JWT) with the following payload:

| Field   | Type    | Description                                           |
|---------|---------|-------------------------------------------------------|
| userId  | number  | User's unique identifier (from users.id)              |
| type    | string  | Token type identifier: "access"                       |
| iat     | number  | Issued at timestamp (Unix seconds)                    |
| exp     | number  | Expiration timestamp (Unix seconds, iat + 900)        |

**Validation Rules**:
- **Lifetime**: MUST expire exactly 15 minutes (900 seconds) after issuance (FR-016)
- **Signature**: MUST be signed with JWT_SECRET using HS256 algorithm
- **Verification**: 
  - Signature MUST be valid (prevents tampering)
  - Expiration MUST be in future (`exp > Date.now()`)
  - Type MUST be "access" (prevents refresh token being used as access token)
  
**Format**: 
```
Header:  { "alg": "HS256", "typ": "JWT" }
Payload: { "userId": 123, "type": "access", "iat": 1738454400, "exp": 1738455300 }
Signature: HMACSHA256(base64UrlEncode(header) + "." + base64UrlEncode(payload), secret)
```

**Example**:
```javascript
// Generation
const accessToken = jwt.sign(
  { userId: user.id, type: 'access' },
  JWT_SECRET,
  { expiresIn: '15m' }
)

// Verification
const decoded = jwt.verify(token, JWT_SECRET)
if (decoded.type !== 'access') throw new Error('Invalid token type')
// decoded.userId available for use
```

**State Transitions**:
- **Issued**: User logs in, registers, or refreshes → New access token generated
- **Valid**: Current time < exp → Token can authenticate requests
- **Expired**: Current time >= exp → Token rejected with 401 (FR-022)
- **Revoked**: Cannot be revoked (stateless design trade-off). Rely on short 15-minute lifetime for security.

**Security Considerations**:
- MUST NOT be stored in localStorage or sessionStorage (constitution requirement)
- Client should store in memory or httpOnly cookie
- Cannot be revoked before expiration (accept this trade-off for performance)
- Short lifetime (15 minutes) limits exposure window if compromised

---

### 4. Rate Limit Record

**Purpose**: Tracks failed login attempts per IP address to prevent brute force attacks.

**Storage**: In-memory Map structure (NOT persisted to database)

**Structure**: `Map<string, RateLimitEntry>`

**RateLimitEntry Fields**:

| Field        | Type   | Description                                             |
|--------------|--------|---------------------------------------------------------|
| ipAddress    | string | Key in Map - IP address of the client                   |
| failedCount  | number | Count of failed login attempts in current window        |
| windowStart  | number | Unix timestamp when current 15-minute window started    |

**Validation Rules**:
- **windowStart**: 
  - If `Date.now() - windowStart > 900000` (15 minutes), reset counter and windowStart
  
- **failedCount**:
  - Increment on each failed login attempt (invalid credentials)
  - If failedCount >= 5 within window, reject with 429 status (FR-010, FR-011)
  - Reset to 0 when window expires
  - OPTIONAL: Reset to 0 on successful login (improves UX, not required)
  
- **ipAddress**:
  - Extract from request.ip or X-Forwarded-For header
  - IPv4 or IPv6 format

**State Transitions**:
- **No Entry**: First failed login from IP → Create entry with failedCount=1, windowStart=now
- **Within Window**: Subsequent failed login → Increment failedCount
- **Rate Limited**: failedCount >= 5 within window → Reject request with 429
- **Window Expired**: Now > windowStart + 15min → Reset failedCount=0, windowStart=now
- **Optional - Successful Login**: User logs in successfully → Remove entry or reset counter

**Lifecycle**:
1. Failed login → Increment counter for IP
2. Check if counter >= 5 within 15-minute window
3. If yes → Return 429 status
4. If no → Allow attempt to proceed (will fail due to invalid credentials, but not rate limited)
5. Periodically clean up expired entries to prevent memory leak

**Implementation**:
```javascript
const rateLimits = new Map() // Map<string, { failedCount: number, windowStart: number }>

function checkRateLimit(ip) {
  const now = Date.now()
  const entry = rateLimits.get(ip)
  
  if (!entry) {
    rateLimits.set(ip, { failedCount: 1, windowStart: now })
    return true // Allow
  }
  
  // Check if window expired
  if (now - entry.windowStart > 900000) { // 15 minutes
    entry.failedCount = 1
    entry.windowStart = now
    return true // Allow
  }
  
  // Within window
  entry.failedCount++
  if (entry.failedCount >= 5) {
    return false // Rate limited
  }
  
  return true // Allow
}

// Optional: Cleanup stale entries every hour
setInterval(() => {
  const now = Date.now()
  for (const [ip, entry] of rateLimits.entries()) {
    if (now - entry.windowStart > 900000) {
      rateLimits.delete(ip)
    }
  }
}, 3600000) // 1 hour
```

**Limitations (Accepted for MVP)**:
- Data lost on server restart (in-memory only)
- Not shared across multiple server instances (would need Redis for that)
- IP address can be spoofed (mitigated by HTTPS and infrastructure IP extraction)

---

## Data Integrity Rules

### Atomicity Requirements

**Token Rotation** (CRITICAL):
- Refresh token rotation MUST be atomic (constitution dependency)
- Use database transaction to ensure both old token deletion and new token creation succeed or both fail
- Prevents state where old token is deleted but new token creation fails (user would be logged out)

```javascript
const rotateToken = db.transaction((oldToken, userId) => {
  db.prepare('DELETE FROM refresh_tokens WHERE token = ?').run(oldToken)
  const newToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = Date.now() + 604800000 // 7 days in milliseconds
  db.prepare('INSERT INTO refresh_tokens (token, user_id, expires_at) VALUES (?, ?, ?)')
    .run(newToken, userId, expiresAt)
  return newToken
})

// Usage - both operations succeed or both fail
const newRefreshToken = rotateToken(oldToken, userId)
```

### Consistency Rules

1. **Email Uniqueness**: UNIQUE constraint on users.email prevents duplicate accounts (FR-004)
2. **Referential Integrity**: Foreign key constraint ensures refresh tokens always reference valid users
3. **Token Uniqueness**: PRIMARY KEY on refresh_tokens.token prevents duplicate tokens

### Data Retention

- **Active Refresh Tokens**: Retained until logout or 7-day expiration
- **Expired Refresh Tokens**: Can be purged (not required for MVP)
- **User Accounts**: Retained indefinitely (deletion out of scope)
- **Rate Limit Records**: Automatically expire after 15 minutes (in-memory)

---

## Migration Strategy

### Initial Schema Creation

```sql
-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Create refresh_tokens table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

**Execution**: Run in `src/db/database.js` during initialization

---

## Security Considerations

### Password Security
- Plain passwords MUST NEVER be stored (FR-005)
- bcrypt cost factor 12 ensures ~250-350ms hash time (constitution requirement)
- Salt is automatically included in bcrypt hash output

### Token Security
- Refresh tokens use cryptographically random generation (crypto.randomBytes)
- Access tokens use HMAC-SHA256 signature (jsonwebtoken library default for HS256)
- JWT secret MUST be stored in environment variable (never committed to code)

### SQL Injection Prevention
- All queries use prepared statements (better-sqlite3 parameterized queries)
- NEVER concatenate user input into SQL strings

### Information Disclosure Prevention
- Password hashes NEVER returned in responses (constitution requirement)
- Generic error messages for security-critical failures ("Invalid credentials" instead of "Password incorrect")
- No stack traces in 500 responses (constitution requirement)

---

## Conclusion

The data model supports all functional requirements with four entities:

1. **User Account**: Persistent user credentials (database)
2. **Refresh Token**: Server-side session management (database)
3. **Access Token**: Stateless request authentication (JWT, not persisted)
4. **Rate Limit Record**: Brute force prevention (in-memory)

All validation rules, state transitions, and security constraints are defined. Database schema can be implemented directly from the SQL provided. Ready for contract definition (Phase 1 continuation).
