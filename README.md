# User Authentication API

A secure, production-ready JWT-based authentication system built with Express and SQLite.

## Features

- **User Registration** - Email/password registration with validation
- **User Login** - Credential verification with rate limiting
- **Token Refresh** - Secure token rotation for extended sessions
- **User Logout** - Token invalidation
- **Protected Routes** - JWT-based authentication middleware
- **Security** - bcrypt password hashing (cost 12), rate limiting, Cache-Control headers
- **Testing** - Comprehensive test suite with 26 passing tests

## Tech Stack

- **Runtime**: Node.js v25.5.0
- **Framework**: Express v5.2.1
- **Database**: SQLite (better-sqlite3 v12.6.2)
- **Authentication**: JWT (jsonwebtoken v9.0.3)
- **Password Hashing**: bcrypt v6.0.0
- **Testing**: Vitest v4.0.18 + Supertest v7.2.2
- **Code Style**: ES modules, async/await, 2-space indentation

## Quick Start

### Prerequisites

- Node.js v22+ (tested on v25.5.0)
- npm v10+

### Installation

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env to set JWT_SECRET (or it will be auto-generated)
```

### Running the Server

```bash
# Development mode
npm start

# Server runs on http://localhost:3000
```

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch
```

## API Endpoints

### POST /auth/register

Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Validation:**
- Email must be valid format
- Password must be 8+ characters with uppercase, lowercase, and number

### POST /auth/login

Authenticate with existing credentials.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Rate Limiting:** 5 failed attempts per IP within 15 minutes triggers 429 status.

### POST /auth/refresh

Rotate tokens for extended session.

**Request:**
```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Response (200):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "g7h8i9j0k1l2..."
}
```

**Security:** Old refresh token is invalidated atomically.

### POST /auth/logout

Invalidate refresh token.

**Request:**
```json
{
  "refreshToken": "a1b2c3d4e5f6..."
}
```

**Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

**Idempotency:** Always returns 200, even with invalid tokens.

### GET /auth/me

Get current user profile (protected route).

**Request Headers:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "created_at": "2024-01-15T10:30:00.000Z"
}
```

**Security:** Password hash is never included in responses.

## Security Features

- **Password Hashing**: bcrypt with cost factor 12
- **JWT Tokens**: HS256 algorithm, 15-minute access token expiry
- **Refresh Tokens**: 7-day expiry, stored in database, atomic rotation
- **Rate Limiting**: IP-based failed login tracking (5 attempts per 15 minutes)
- **Cache-Control**: `no-store` headers on all authentication endpoints
- **Input Validation**: Email format and password strength requirements
- **Error Messages**: Generic messages to prevent user enumeration

## Database Schema

### users Table
```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX idx_users_email ON users(email);
```

### refresh_tokens Table
```sql
CREATE TABLE refresh_tokens (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
```

## Project Structure

```
.
├── src/
│   ├── db/
│   │   └── database.js          # Database initialization and schema
│   ├── middleware/
│   │   └── authenticate.js      # JWT authentication middleware
│   ├── routes/
│   │   └── auth.js              # Authentication endpoints
│   ├── services/
│   │   ├── rateLimiter.js       # Rate limiting logic
│   │   ├── tokenService.js      # JWT and refresh token management
│   │   └── userService.js       # User CRUD and validation
│   └── index.js                 # Express app setup
├── tests/
│   ├── auth.register.test.js    # Registration endpoint tests (5 tests)
│   ├── auth.login.test.js       # Login endpoint tests (5 tests)
│   ├── auth.refresh.test.js     # Token refresh tests (6 tests)
│   ├── auth.logout.test.js      # Logout endpoint tests (5 tests)
│   └── auth.me.test.js          # Profile endpoint tests (5 tests)
├── .env                         # Environment configuration (not in git)
├── .gitignore                   # Git ignore patterns
├── package.json                 # Dependencies and scripts
├── vitest.config.js             # Test configuration
└── README.md                    # This file
```

## Environment Variables

```bash
# Server configuration
PORT=3000
NODE_ENV=development

# JWT secret (generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
JWT_SECRET=your-256-bit-secret-key-here
```

## Testing Strategy

- **Test Isolation**: In-memory databases for each test run
- **TDD Approach**: Tests written before implementation
- **Coverage**: 26 tests covering all endpoints and edge cases
- **Performance**: Full test suite runs in ~3 seconds

### Test Categories

- **Registration Tests** (5): Successful registration, duplicate email, invalid email, weak password, header verification
- **Login Tests** (5): Successful login, incorrect password, non-existent user, rate limiting, header verification
- **Refresh Tests** (6): Successful refresh, token rotation, expired token, invalid token, reuse prevention, header verification
- **Logout Tests** (5): Successful logout, token invalidation, idempotency, invalid token handling, header verification
- **Profile Tests** (5): Successful retrieval, expired token, missing token, invalid token, password hash exclusion

## Performance

- **Registration**: < 5 seconds (bcrypt hashing)
- **Login**: < 3 seconds (bcrypt verification)
- **Token Refresh**: < 2 seconds (database operations)
- **Logout**: < 2 seconds (database operations)
- **Concurrent Requests**: Supports 100+ concurrent connections

## Development Guidelines

### Code Style

- ES modules (import/export)
- async/await for asynchronous operations
- 2-space indentation
- Single quotes for strings
- No semicolons
- Comprehensive error handling

### Adding New Features

1. Write tests first (TDD)
2. Implement feature
3. Run `npm test` to verify
4. Ensure constitution compliance
5. Update documentation

## Troubleshooting

### Database Locked Error

If you encounter "database is locked" errors in tests, ensure `NODE_ENV=test` is set in your test configuration. This enables in-memory databases for test isolation.

### bcrypt Installation Issues

On Apple Silicon Macs or newer Node.js versions, ensure you're using bcrypt 6.0.0+ which has prebuilt binaries. If installation fails, try:

```bash
npm install --build-from-source bcrypt
```

### Rate Limiting in Development

Rate limiting is stored in memory and resets when the server restarts. For persistent rate limiting in production, consider Redis-backed storage.

## License

MIT

## Contributors

Built following SpecKit methodology with TDD and constitution compliance.
