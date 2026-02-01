# Quickstart: User Authentication API

**Feature**: User Authentication  
**Date**: February 1, 2026  
**Status**: Complete

## Overview

This guide provides step-by-step instructions to set up, develop, and run the User Authentication API. The API implements stateless JWT authentication with refresh token rotation for an Express 5 backend.

## Prerequisites

- **Node.js**: Version 22.x or higher
- **npm**: Version 10.x or higher (comes with Node.js 22)
- **Git**: For version control
- **Text Editor**: VS Code recommended
- **Terminal**: bash, zsh, or similar

Verify prerequisites:
```bash
node --version  # Should show v22.x.x
npm --version   # Should show 10.x.x
```

## Project Setup

### 1. Initialize Project

```bash
# Navigate to project root
cd /path/to/sdd-demo

# Initialize Node.js project (if not already done)
npm init -y

# Update package.json type to ES modules
npm pkg set type="module"
```

### 2. Install Dependencies

```bash
# Production dependencies
npm install express@^5.0.0 \
            bcrypt@^5.1.1 \
            jsonwebtoken@^9.0.2 \
            better-sqlite3@^9.2.2

# Development dependencies
npm install --save-dev vitest@^1.0.4 \
                       supertest@^6.3.3
```

### 3. Configure Scripts

Add the following scripts to `package.json`:

```json
{
  "scripts": {
    "start": "node src/index.js",
    "test": "vitest run --reporter=verbose",
    "test:watch": "vitest"
  }
}
```

### 4. Create Project Structure

```bash
# Create source directories
mkdir -p src/db src/routes src/services src/middleware

# Create test directory
mkdir -p tests

# Create environment file
touch .env

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
.env
*.db
*.db-journal
.DS_Store
EOF
```

### 5. Configure Environment Variables

Create `.env` file with the following variables:

```bash
# .env
PORT=3000
JWT_SECRET=your-256-bit-secret-key-here-generate-with-crypto
NODE_ENV=development
```

**Generate a secure JWT secret**:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copy the output and paste it as your `JWT_SECRET` value.

## Project Structure

```
sdd-demo/
├── src/
│   ├── index.js                    # Express app setup and server start
│   ├── db/
│   │   └── database.js             # SQLite database initialization
│   ├── routes/
│   │   └── auth.js                 # Auth endpoints (/register, /login, /refresh, /logout, /me)
│   ├── services/
│   │   ├── userService.js          # User CRUD operations
│   │   └── tokenService.js         # JWT generation and validation
│   └── middleware/
│       └── authenticate.js         # JWT authentication middleware
├── tests/
│   ├── auth.register.test.js       # /register endpoint tests
│   ├── auth.login.test.js          # /login endpoint tests
│   ├── auth.refresh.test.js        # /refresh endpoint tests
│   ├── auth.logout.test.js         # /logout endpoint tests
│   └── auth.me.test.js             # /me endpoint tests
├── specs/
│   └── 001-user-auth/              # Feature documentation
│       ├── spec.md
│       ├── plan.md
│       ├── research.md
│       ├── data-model.md
│       ├── quickstart.md           # This file
│       └── contracts/
│           └── openapi.yaml
├── package.json
├── .env
├── .gitignore
└── README.md
```

## Development Workflow

### Test-Driven Development (TDD) Cycle

The constitution mandates TDD. Follow this cycle for each endpoint:

1. **Write Test** (RED phase):
   ```bash
   # Create test file
   touch tests/auth.register.test.js
   
   # Write test cases for expected behavior
   # Run tests - they should fail
   npm test
   ```

2. **Implement Feature** (GREEN phase):
   ```bash
   # Create implementation files
   touch src/routes/auth.js src/services/userService.js
   
   # Write minimum code to pass tests
   # Run tests - they should pass
   npm test
   ```

3. **Refactor** (REFACTOR phase):
   ```bash
   # Improve code quality without changing behavior
   # Run tests - they should still pass
   npm test
   ```

### Running the API

**Start the server**:
```bash
npm start
```

Expected output:
```
Server listening on port 3000
Database initialized
```

The API will be available at `http://localhost:3000`.

### Running Tests

**Run all tests once (verbose)**:
```bash
npm test
```

**Run tests in watch mode**:
```bash
npm run test:watch
```

Expected test output:
```
✓ tests/auth.register.test.js (4)
✓ tests/auth.login.test.js (4)
✓ tests/auth.refresh.test.js (4)
✓ tests/auth.logout.test.js (3)
✓ tests/auth.me.test.js (3)

Test Files  5 passed (5)
     Tests  18 passed (18)
```

## API Endpoints

### Base URL
```
http://localhost:3000
```

### Endpoints

#### 1. Register
```bash
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (201)**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "createdAt": 1738454400
  }
}
```

#### 2. Login
```bash
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (200)**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "createdAt": 1738454400
  }
}
```

#### 3. Refresh Token
```bash
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4"
}
```

**Response (200)**:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "m5l4k3j2i1h0g9f8e7d6c5b4a3z2y1x0"
}
```

#### 4. Logout
```bash
POST /auth/logout
Content-Type: application/json

{
  "refreshToken": "m5l4k3j2i1h0g9f8e7d6c5b4a3z2y1x0"
}
```

**Response (200)**:
```json
{
  "message": "Logout successful"
}
```

#### 5. Get Profile
```bash
GET /auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200)**:
```json
{
  "id": 1,
  "email": "user@example.com",
  "createdAt": 1738454400
}
```

## Testing with cURL

### Register a new user
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123"
  }'
```

### Login
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "SecurePass123"
  }'
```

### Get Profile (replace TOKEN with actual access token)
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer TOKEN"
```

### Refresh Token (replace TOKEN with actual refresh token)
```bash
curl -X POST http://localhost:3000/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "TOKEN"
  }'
```

### Logout (replace TOKEN with actual refresh token)
```bash
curl -X POST http://localhost:3000/auth/logout \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "TOKEN"
  }'
```

## Common Development Tasks

### Reset Database
```bash
# Stop server (Ctrl+C)
# Delete database file
rm *.db

# Restart server - database will be recreated
npm start
```

### Check Database Contents
```bash
# Install sqlite3 CLI (if not already installed)
# macOS
brew install sqlite3

# View users table
sqlite3 auth.db "SELECT id, email, created_at FROM users;"

# View refresh tokens table
sqlite3 auth.db "SELECT token, user_id, expires_at FROM refresh_tokens;"
```

### Debugging

**Enable verbose logging**:
```javascript
// In src/index.js, add:
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body)
  next()
})
```

**Test specific file**:
```bash
npx vitest run tests/auth.register.test.js
```

**Run tests with coverage**:
```bash
npx vitest run --coverage
```

## Troubleshooting

### Port Already in Use
```bash
# Error: EADDRINUSE: address already in use :::3000
# Find and kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port in .env
PORT=3001
```

### JWT Secret Not Set Warning
```bash
# Warning: Using generated JWT_SECRET. Set JWT_SECRET env var for production.
# Solution: Set JWT_SECRET in .env file (see step 5 above)
```

### bcrypt Compilation Errors
```bash
# Error during bcrypt installation
# Rebuild native modules
npm rebuild bcrypt --build-from-source
```

### SQLite Database Locked
```bash
# Error: database is locked
# Ensure no other processes are accessing the database
# Restart the server
```

### Rate Limit Testing
```bash
# To test rate limiting, make 6 failed login attempts rapidly
for i in {1..6}; do
  curl -X POST http://localhost:3000/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"WrongPassword"}' \
    && echo ""
done
```

Expected: First 5 attempts return 401, 6th returns 429.

## Constitution Compliance Checklist

Before committing code, verify:

- ✅ **Security-First**:
  - bcrypt cost factor 12 used for password hashing
  - Cache-Control: no-store header on all /auth responses
  - Password hashes never returned in responses
  - Input validation on all endpoints
  - Failed login attempts logged with IP

- ✅ **Test Integrity**:
  - Tests written before implementation (TDD cycle)
  - All route handlers covered by integration tests
  - Tests run with verbose output (`npm test`)
  - No tests removed or commented out

- ✅ **Error Handling**:
  - All route handlers wrapped in try/catch
  - 500 errors return generic message (no stack traces)
  - Security failures logged with context
  - Error responses don't leak implementation details

- ✅ **Code Style**:
  - ES modules used (import/export, not require)
  - Async/await used (no callbacks)
  - 2-space indentation
  - Single quotes for strings
  - Semicolons omitted

- ✅ **Change Control**:
  - Schema migrations reviewed
  - No changes to token expiry values without approval
  - No new dependencies without justification

## Next Steps

After completing the authentication API implementation:

1. **Run Full Test Suite**: Ensure all 18+ tests pass
2. **Manual Testing**: Test all endpoints with cURL or Postman
3. **Security Review**: Verify constitution compliance checklist
4. **Documentation**: Update README.md with API documentation
5. **Deployment**: Prepare for production deployment (set production JWT_SECRET, configure HTTPS)

## Additional Resources

- **Feature Spec**: [specs/001-user-auth/spec.md](../spec.md)
- **Implementation Plan**: [specs/001-user-auth/plan.md](../plan.md)
- **Data Model**: [specs/001-user-auth/data-model.md](../data-model.md)
- **API Contracts**: [specs/001-user-auth/contracts/openapi.yaml](../contracts/openapi.yaml)
- **Research**: [specs/001-user-auth/research.md](../research.md)
- **Constitution**: [.specify/memory/constitution.md](../../.specify/memory/constitution.md)

## Support

For questions or issues:
1. Check constitution for coding standards
2. Review feature spec for requirements
3. Check research.md for technical decisions and rationale
4. Consult data-model.md for entity definitions

---

**Last Updated**: February 1, 2026  
**Version**: 1.0.0
