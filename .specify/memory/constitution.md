<!--
  Sync Impact Report:
  - Version: [NEW] → 1.0.0 (MINOR bump - initial constitution)
  - Principles: 5 core principles defined for authentication API
  - Added: Security Standards, Development Workflow sections
  - Templates Status:
    ✅ plan-template.md - reviewed, constitution check aligns
    ✅ spec-template.md - reviewed, requirements structure aligns
    ✅ tasks-template.md - reviewed, task categorization aligns
  - No commands/ directory found - skipped
  - No README.md found in workspace - follow-up may be needed
-->

# SDD Demo Authentication API Constitution

## Core Principles

### I. Security-First (NON-NEGOTIABLE)

All authentication and authorization code MUST prioritize security over convenience:

- Password hashes MUST use bcrypt with cost factor 12
- Tokens MUST NEVER be stored in localStorage or sessionStorage
- Password hashes MUST NEVER be returned in any API response
- All `/auth` endpoints MUST return `Cache-Control: no-store` header
- Failed login attempts MUST be logged with IP address and timestamp
- Input validation MUST be performed on every endpoint without exception

**Rationale**: Authentication systems are high-value attack targets. Security
vulnerabilities can compromise entire systems, making defense-in-depth mandatory.

### II. Test Integrity (NON-NEGOTIABLE)

Testing discipline ensures reliability and maintainability:

- Tests MUST be written before implementation (TDD cycle)
- Failing tests MUST NEVER be removed or commented out
- Tests MUST be fixed by addressing root cause, not by weakening assertions
- All route handlers MUST be covered by integration tests using Vitest + supertest
- Test suites MUST run verbose (`npm test`) for clear failure diagnostics

**Rationale**: Authentication code failures can lock users out or expose data.
Comprehensive testing catches edge cases before production.

### III. Error Handling

All code MUST handle errors gracefully and consistently:

- Every route handler MUST wrap logic in try/catch blocks
- Unhandled errors MUST return 500 status with generic message (no stack traces)
- Security-relevant failures (auth, validation) MUST be logged with context
- Error responses MUST NOT leak implementation details to clients

**Rationale**: Consistent error handling prevents information disclosure and
ensures debugging capability while maintaining security posture.

### IV. Code Style Consistency

Uniform style reduces cognitive load and merge conflicts:

- ES modules MUST be used throughout (no CommonJS)
- Async/await MUST be used for all asynchronous operations (no callbacks)
- 2-space indentation MUST be maintained
- Single quotes MUST be used for strings
- Semicolons MUST be omitted
- File structure MUST follow documented layout (src/, tests/)

**Rationale**: Consistent style allows developers to focus on logic rather than
formatting debates, and simplifies automated tooling integration.

### V. Change Control

Critical changes require explicit approval:

- Schema migrations MUST be discussed before implementation
- Token expiry value changes MUST be approved before modification
- New npm dependencies MUST be justified and approved before installation
- Breaking changes MUST be documented with migration guidance

**Rationale**: Authentication systems require stability. Uncoordinated changes
to database schemas, security parameters, or dependencies can break production.

## Security Standards

All code in this project MUST adhere to authentication security best practices:

- **Password Storage**: bcrypt hash with cost factor 12, never plaintext or weak hashing
- **Token Management**: JWT with appropriate expiry, refresh token rotation, secure storage
- **Session Security**: httpOnly cookies or Authorization headers, never localStorage
- **API Security**: Rate limiting on auth endpoints, CORS configuration, input sanitization
- **Logging**: Failed attempts with IP/timestamp, but NEVER log passwords or tokens
- **Headers**: Cache-Control: no-store on all /auth responses

## Development Workflow

### Code Structure

```
src/
├── index.js                    # Express app setup and server start
├── db/database.js              # SQLite database initialization (better-sqlite3)
├── routes/auth.js              # Auth endpoints (/register, /login, /refresh, /logout, /me)
├── services/
│   ├── userService.js          # User CRUD operations
│   └── tokenService.js         # JWT generation and validation
└── middleware/authenticate.js  # JWT authentication middleware

tests/
├── auth.register.test.js       # /register endpoint tests
├── auth.login.test.js          # /login endpoint tests
├── auth.refresh.test.js        # /refresh endpoint tests
├── auth.logout.test.js         # /logout endpoint tests
└── auth.me.test.js             # /me endpoint tests
```

### Commands

- **Start Server**: `npm start` — runs the Express server
- **Run Tests**: `npm test` — executes all tests with verbose output (Vitest + supertest)

### Technology Stack

- **Runtime**: Node.js 22
- **Framework**: Express 5
- **Database**: better-sqlite3 (SQLite)
- **Testing**: Vitest + supertest
- **Authentication**: jsonwebtoken (JWT)
- **Password Hashing**: bcrypt

### Always Required

- Hash passwords with bcrypt cost factor 12
- Return Cache-Control: no-store on all /auth responses
- Log failed login attempts with IP and timestamp
- Wrap route handlers in try/catch, return 500 on unhandled errors

### Ask Before Implementing

- Schema migrations
- Changes to token expiry values
- Adding new npm dependencies

### Never Permitted

- Store tokens in localStorage or sessionStorage
- Return password hashes in any API response
- Skip input validation on any endpoint
- Remove or comment out a failing test

## Governance

This constitution supersedes all other coding practices and guidelines for this
project. All code reviews, pull requests, and implementations MUST verify
compliance with these principles.

### Amendment Process

1. Proposed changes MUST be documented with rationale
2. Changes MUST be approved by project maintainer
3. Version bump follows semantic versioning (MAJOR for breaking principle
   changes, MINOR for new principles, PATCH for clarifications)
4. Dependent templates and documentation MUST be updated in same commit

### Compliance

All features, pull requests, and implementations MUST pass a constitution check:

- Security-First: Does code follow all security requirements?
- Test Integrity: Are tests written first? Do they pass?
- Error Handling: Are all errors caught and logged appropriately?
- Code Style: Does code follow ES module, async/await, formatting rules?
- Change Control: Were required approvals obtained?

Complexity that violates principles MUST be justified in writing before
proceeding. Unjustified violations MUST be rejected.

**Version**: 1.0.0 | **Ratified**: 2026-02-01 | **Last Amended**: 2026-02-01
