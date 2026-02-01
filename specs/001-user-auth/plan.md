# Implementation Plan: User Authentication

**Branch**: `001-user-auth` | **Date**: February 1, 2026 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-user-auth/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

This plan implements stateless JWT authentication for an Express 5 API. Users register with email and password, then authenticate via short-lived access tokens (15 minutes) and long-lived refresh tokens (7 days). Refresh tokens are stored server-side in SQLite and rotated on each use for security. The system includes rate limiting on failed login attempts (5 per IP per 15 minutes), bcrypt password hashing with cost factor 12, and comprehensive error handling following the project constitution. All authentication responses include Cache-Control: no-store headers. Implementation follows TDD using Vitest and supertest for integration testing.

## Technical Context

**Language/Version**: Node.js 22  
**Primary Dependencies**: Express 5, jsonwebtoken (JWT), bcrypt, better-sqlite3  
**Storage**: better-sqlite3 (SQLite) with atomic transaction support for token rotation  
**Testing**: Vitest + supertest (integration tests for all route handlers)  
**Target Platform**: Backend API server  
**Project Type**: Single (backend Express API)  
**Performance Goals**: 
  - Registration: <5 seconds under normal load (SC-001)
  - Login: <3 seconds under normal load (SC-002)
  - Token refresh: <2 seconds (SC-005)
  - Logout: <2 seconds (SC-007)
  - Support 100 concurrent authentication requests (SC-008)
**Constraints**: 
  - Bcrypt cost factor: 12 (constitution mandated)
  - Access token lifetime: 15 minutes (FR-016)
  - Refresh token lifetime: 7 days (FR-017)
  - Rate limit: Max 5 failed logins per IP within 15 minutes (FR-010)
  - All /auth endpoints must return Cache-Control: no-store (FR-024, constitution)
  - TDD cycle required (constitution: Test Integrity)
**Scale/Scope**: 
  - 5 authentication endpoints (/register, /login, /refresh, /logout, /me)
  - 4 key entities (User Account, Refresh Token, Access Token, Rate Limit Record)
  - Support for concurrent sessions across multiple devices
  - Rate limiting per IP address

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### I. Security-First ✓ COMPLIANT

- ✓ Password hashes using bcrypt with cost factor 12 (FR-005, constitution)
- ✓ Tokens will be returned in response body (not localStorage/sessionStorage)
- ✓ Password hashes will NOT be returned in any API response (no FR requires this)
- ✓ All /auth endpoints will return Cache-Control: no-store header (FR-024)
- ✓ Failed login attempts will be logged with IP address and timestamp (FR-010)
- ✓ Input validation on every endpoint (FR-002, FR-003, FR-012, FR-021)

**Result**: PASS - All security requirements from constitution are addressed by functional requirements.

### II. Test Integrity ✓ COMPLIANT

- ✓ TDD cycle will be followed (constitution mandate)
- ✓ All route handlers will be covered by integration tests using Vitest + supertest (constitution)
- ✓ Test suites will run verbose with `npm test` (constitution)
- ✓ No tests removed or commented out policy

**Result**: PASS - Testing discipline is mandated and tooling is specified.

### III. Error Handling ✓ COMPLIANT

- ✓ Every route handler will wrap logic in try/catch blocks (constitution)
- ✓ Unhandled errors will return 500 status with generic message (constitution)
- ✓ Security-relevant failures will be logged with context (FR-010, constitution)
- ✓ Error responses will not leak implementation details (FR-009, FR-022)

**Result**: PASS - Error handling patterns are specified in constitution.

### IV. Code Style Consistency ✓ COMPLIANT

- ✓ ES modules throughout (constitution)
- ✓ Async/await for all asynchronous operations (constitution)
- ✓ 2-space indentation (constitution)
- ✓ Single quotes for strings (constitution)
- ✓ Semicolons omitted (constitution)
- ✓ File structure follows documented layout (constitution: src/, tests/)

**Result**: PASS - Code style is fully specified in constitution.

### V. Change Control ✓ COMPLIANT

- ✓ Schema design will be reviewed (Phase 1: data-model.md)
- ✓ Token expiry values are specified in requirements (FR-016, FR-017) - no changes
- ✓ npm dependencies are listed in constitution (no new unplanned dependencies)
- ✓ No breaking changes (new feature implementation)

**Result**: PASS - All dependencies and parameters are pre-defined.

### Overall Gate Status: ✅ PASS

No constitution violations. Feature can proceed to Phase 0 research.

## Project Structure

### Documentation (this feature)

```text
specs/001-user-auth/
├── spec.md              # Feature specification (user stories, requirements, success criteria)
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output: Technology decisions and best practices
├── data-model.md        # Phase 1 output: Entity definitions and database schema
├── quickstart.md        # Phase 1 output: Setup and development guide
├── contracts/           # Phase 1 output: API contracts
│   └── openapi.yaml     # OpenAPI 3.0 specification for all endpoints
├── checklists/          # Requirements tracking
│   └── requirements.md  # Functional requirements checklist
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
src/
├── index.js                    # Express app setup and server start
├── db/
│   └── database.js             # SQLite database initialization (better-sqlite3)
├── routes/
│   └── auth.js                 # Auth endpoints (/register, /login, /refresh, /logout, /me)
├── services/
│   ├── userService.js          # User CRUD operations
│   └── tokenService.js         # JWT generation and validation
└── middleware/
    └── authenticate.js         # JWT authentication middleware

tests/
├── auth.register.test.js       # /register endpoint tests
├── auth.login.test.js          # /login endpoint tests
├── auth.refresh.test.js        # /refresh endpoint tests
├── auth.logout.test.js         # /logout endpoint tests
└── auth.me.test.js             # /me endpoint tests
```

**Structure Decision**: Single project structure (Option 1) selected. This is a backend-only Express API with no frontend components. The structure follows the constitution's documented layout with src/ for source code and tests/ for integration tests. Services layer handles business logic (user management, token operations), routes layer handles HTTP endpoints, middleware layer handles authentication, and db layer handles database initialization.

---

## Next Steps

Phase 0 (Research) and Phase 1 (Design & Contracts) are complete. The following artifacts have been generated:

**Phase 0 Outputs**:
- ✅ [research.md](research.md) - Technology decisions, best practices, security considerations

**Phase 1 Outputs**:
- ✅ [data-model.md](data-model.md) - Entity definitions, database schema, validation rules
- ✅ [contracts/openapi.yaml](contracts/openapi.yaml) - OpenAPI 3.0 specification for all endpoints
- ✅ [quickstart.md](quickstart.md) - Setup instructions, development workflow, testing guide
- ✅ Agent context updated (.github/agents/copilot-instructions.md)

**Ready for Phase 2**: Run `/speckit.tasks` command to generate [tasks.md](tasks.md) with implementation tasks.
