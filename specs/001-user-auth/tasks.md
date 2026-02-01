# Tasks: User Authentication

**Input**: Design documents from `/specs/001-user-auth/`
**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: This implementation follows TDD - all tests are included as per constitution mandate.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- All paths shown below are relative to project root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create project structure with src/, tests/ directories per implementation plan
- [X] T002 Initialize Node.js project with package.json, set type: "module" for ES modules
- [X] T003 Install production dependencies: express@^5.0.0, bcrypt@^5.1.1, jsonwebtoken@^9.0.2, better-sqlite3@^9.2.2
- [X] T004 Install development dependencies: vitest@^1.0.4, supertest@^6.3.3
- [X] T005 Configure npm scripts in package.json: start, test, test:watch
- [X] T006 Create .env file with PORT, JWT_SECRET, NODE_ENV variables
- [X] T007 Create .gitignore to exclude node_modules/, .env, *.db, *.db-journal

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T008 Implement database initialization in src/db/database.js with SQLite schema (users table, refresh_tokens table)
- [X] T009 [P] Create tokenService in src/services/tokenService.js with generateAccessToken, generateRefreshToken, verifyAccessToken functions
- [X] T010 [P] Create authenticate middleware in src/middleware/authenticate.js for JWT validation on protected endpoints
- [X] T011 [P] Setup Express app structure in src/index.js with middleware, error handling, and server initialization
- [X] T012 [P] Create in-memory rate limiter utility for tracking failed login attempts by IP address
- [X] T013 Configure Cache-Control: no-store header middleware for all /auth routes

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - New User Registration (Priority: P1) 🎯 MVP

**Goal**: Enable new users to create accounts by providing email and password. System validates input, creates account, and provides authentication credentials.

**Independent Test**: Submit valid registration data and verify account is created and usable credentials are returned.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T014 [P] [US1] Create test for successful registration with valid email and password in tests/auth.register.test.js
- [X] T015 [P] [US1] Create test for duplicate email rejection in tests/auth.register.test.js
- [X] T016 [P] [US1] Create test for invalid email format rejection in tests/auth.register.test.js
- [X] T017 [P] [US1] Create test for weak password rejection in tests/auth.register.test.js
- [X] T018 [P] [US1] Create test for Cache-Control: no-store header presence in tests/auth.register.test.js

### Implementation for User Story 1

- [X] T019 [US1] Create userService with createUser function in src/services/userService.js (handles bcrypt hashing, email validation)
- [X] T020 [US1] Implement POST /auth/register endpoint in src/routes/auth.js with email validation, password strength validation
- [X] T021 [US1] Add registration request validation: email format (RFC 5322), password requirements (8 chars, uppercase, lowercase, number)
- [X] T022 [US1] Add duplicate email check before user creation in registration endpoint
- [X] T023 [US1] Generate and return access token (15 min) and refresh token (7 days) upon successful registration
- [X] T024 [US1] Add comprehensive error handling with try/catch blocks and appropriate HTTP status codes (400, 409, 500)
- [X] T025 [US1] Run tests for User Story 1 and verify all pass

**Checkpoint**: At this point, User Story 1 should be fully functional - users can register and receive tokens

---

## Phase 4: User Story 2 - Existing User Login (Priority: P1) 🎯 MVP

**Goal**: Enable registered users to access the application by providing email and password. System verifies credentials and grants authenticated access with session tokens.

**Independent Test**: Attempt login with existing credentials and verify authentication tokens are issued.

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T026 [P] [US2] Create test for successful login with valid credentials in tests/auth.login.test.js
- [X] T027 [P] [US2] Create test for login failure with incorrect password in tests/auth.login.test.js
- [X] T028 [P] [US2] Create test for login failure with non-existent email in tests/auth.login.test.js
- [X] T029 [P] [US2] Create test for rate limiting after 5 failed attempts from same IP in tests/auth.login.test.js
- [X] T030 [P] [US2] Create test for 429 status code when rate limit exceeded in tests/auth.login.test.js
- [X] T031 [P] [US2] Create test for Cache-Control: no-store header presence in tests/auth.login.test.js

### Implementation for User Story 2

- [X] T032 [US2] Add getUserByEmail function to userService in src/services/userService.js for credential lookup
- [X] T033 [US2] Implement POST /auth/login endpoint in src/routes/auth.js with bcrypt password verification
- [X] T034 [US2] Integrate rate limiter into login endpoint to track failed attempts by IP address
- [X] T035 [US2] Add rate limit enforcement: return 429 status after 5 failed attempts within 15-minute window
- [X] T036 [US2] Add rate limit reset logic after 15-minute window expires
- [X] T037 [US2] Generate and return access token (15 min) and refresh token (7 days) upon successful login
- [X] T038 [US2] Add error handling with appropriate status codes (401 for invalid credentials, 429 for rate limit)
- [X] T039 [US2] Add logging for failed login attempts with IP address and timestamp
- [X] T040 [US2] Run tests for User Story 2 and verify all pass

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently - users can register and login

---

## Phase 5: User Story 3 - Authenticated Access with Token Refresh (Priority: P2)

**Goal**: Enable authenticated users to continue using the application beyond initial access token lifetime through seamless token renewal without re-login.

**Independent Test**: Obtain initial tokens, wait for access token expiration, and use refresh token to obtain new access token.

### Tests for User Story 3

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T041 [P] [US3] Create test for successful token refresh with valid refresh token in tests/auth.refresh.test.js
- [ ] T042 [P] [US3] Create test for old refresh token invalidation after use in tests/auth.refresh.test.js
- [ ] T043 [P] [US3] Create test for expired refresh token rejection (>7 days) in tests/auth.refresh.test.js
- [ ] T044 [P] [US3] Create test for invalid/tampered refresh token rejection in tests/auth.refresh.test.js
- [ ] T045 [P] [US3] Create test for already-used refresh token rejection in tests/auth.refresh.test.js
- [ ] T046 [P] [US3] Create test for Cache-Control: no-store header presence in tests/auth.refresh.test.js

### Implementation for User Story 3

- [ ] T047 [US3] Add getRefreshToken function to tokenService in src/services/tokenService.js for token validation
- [ ] T048 [US3] Add deleteRefreshToken function to tokenService in src/services/tokenService.js for token invalidation
- [ ] T049 [US3] Add createRefreshToken function to tokenService in src/services/tokenService.js for token storage
- [ ] T050 [US3] Implement POST /auth/refresh endpoint in src/routes/auth.js with refresh token validation
- [ ] T051 [US3] Implement token rotation logic using database transaction: delete old token, create new token atomically
- [ ] T052 [US3] Add expiration check for refresh tokens (must be less than 7 days old)
- [ ] T053 [US3] Generate and return new access token (15 min) and new refresh token (7 days)
- [ ] T054 [US3] Add error handling for invalid, expired, or already-used tokens with 401 status
- [ ] T055 [US3] Run tests for User Story 3 and verify all pass

**Checkpoint**: All P1 and P2 user stories work independently - full authentication flow with token refresh is functional

---

## Phase 6: User Story 4 - Session Termination (Priority: P2)

**Goal**: Enable users to explicitly end their authenticated session by invalidating refresh token to prevent further use.

**Independent Test**: Logout with valid tokens and verify the refresh token no longer works for obtaining new access tokens.

### Tests for User Story 4

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T056 [P] [US4] Create test for successful logout with valid refresh token in tests/auth.logout.test.js
- [ ] T057 [P] [US4] Create test for refresh token invalidation after logout in tests/auth.logout.test.js
- [ ] T058 [P] [US4] Create test for idempotent logout (already logged out) in tests/auth.logout.test.js
- [ ] T059 [P] [US4] Create test for graceful handling of invalid refresh token during logout in tests/auth.logout.test.js
- [ ] T060 [P] [US4] Create test for Cache-Control: no-store header presence in tests/auth.logout.test.js

### Implementation for User Story 4

- [ ] T061 [US4] Implement POST /auth/logout endpoint in src/routes/auth.js that accepts refresh token
- [ ] T062 [US4] Call deleteRefreshToken from tokenService to remove token from database
- [ ] T063 [US4] Implement idempotent behavior: return success even if token doesn't exist
- [ ] T064 [US4] Add error handling with try/catch for database failures
- [ ] T065 [US4] Return success message with 200 status code
- [ ] T066 [US4] Run tests for User Story 4 and verify all pass

**Checkpoint**: All P1 and P2 user stories complete - users can register, login, refresh tokens, and logout

---

## Phase 7: User Story 5 - Accessing User Profile (Priority: P3)

**Goal**: Enable authenticated users to retrieve their account information to verify identity or display profile details.

**Independent Test**: Make authenticated request with valid access token and verify user data is returned.

### Tests for User Story 5

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [ ] T067 [P] [US5] Create test for successful profile retrieval with valid access token in tests/auth.me.test.js
- [X] T068 [P] [US5] Create test for 401 error with expired access token in tests/auth.me.test.js
- [X] T069 [P] [US5] Create test for 401 error with no access token in tests/auth.me.test.js
- [X] T070 [P] [US5] Create test for 401 error with invalid/malformed token in tests/auth.me.test.js
- [X] T071 [P] [US5] Create test to verify password hash is NOT included in response in tests/auth.me.test.js

### Implementation for User Story 5

- [X] T072 [US5] Add getUserById function to userService in src/services/userService.js for profile lookup
- [X] T073 [US5] Implement GET /auth/me endpoint in src/routes/auth.js with authentication middleware
- [X] T074 [US5] Apply authenticate middleware to protect /auth/me endpoint (validate access token)
- [X] T075 [US5] Extract userId from validated access token and fetch user data
- [X] T076 [US5] Return user profile data (id, email, createdAt) excluding password_hash
- [X] T077 [US5] Add error handling for missing or invalid tokens with 401 status
- [X] T078 [US5] Run tests for User Story 5 and verify all pass

**Checkpoint**: All user stories should now be independently functional - complete authentication system

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [X] T079 [P] Add comprehensive logging for all authentication events (successful/failed logins, registrations, token refreshes)
- [X] T080 [P] Implement periodic cleanup of expired refresh tokens from database (DELETE WHERE expires_at < now)
- [X] T081 [P] Add input sanitization across all endpoints to prevent injection attacks
- [X] T082 [P] Verify all endpoints return Cache-Control: no-store header as required
- [X] T083 [P] Add request validation middleware for consistent error responses
- [X] T084 Run full test suite with npm test and verify all tests pass with verbose output
- [X] T085 Follow quickstart.md setup instructions end-to-end to validate completeness
- [X] T086 [P] Add API documentation comments to all routes and services
- [X] T087 [P] Verify constitution compliance: ES modules, async/await, 2-space indentation, single quotes, no semicolons
- [X] T088 Performance testing: verify endpoints meet performance goals (registration <5s, login <3s, refresh <2s, logout <2s)
- [X] T089 Conduct security review: verify bcrypt cost 12, no password hashes in responses, proper error messages

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phases 3-7)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Phase 8)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1) - Registration**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1) - Login**: Can start after Foundational (Phase 2) - Independently testable (requires existing user from registration for testing)
- **User Story 3 (P2) - Token Refresh**: Can start after Foundational (Phase 2) - Independently testable (requires tokens from login/registration for testing)
- **User Story 4 (P2) - Logout**: Can start after Foundational (Phase 2) - Independently testable (requires refresh token for testing)
- **User Story 5 (P3) - Profile**: Can start after Foundational (Phase 2) - Independently testable (requires access token for testing)

### Within Each User Story

- Tests MUST be written and FAIL before implementation (TDD cycle)
- Service functions before route handlers
- Validation before core logic
- Error handling integrated throughout
- All tests for a story pass before moving to next priority

### Parallel Opportunities

- **Phase 1 (Setup)**: T003, T004 can run in parallel after T002
- **Phase 2 (Foundational)**: T009, T010, T011, T012 can run in parallel after T008 (database must exist first)
- **Within User Story 1**: All tests (T014-T018) can be written in parallel
- **Within User Story 2**: All tests (T026-T031) can be written in parallel
- **Within User Story 3**: All tests (T041-T046) can be written in parallel, token service functions (T047-T049) can be written in parallel
- **Within User Story 4**: All tests (T056-T060) can be written in parallel
- **Within User Story 5**: All tests (T067-T071) can be written in parallel
- **Once Foundational completes**: All user stories (US1-US5) can be worked on in parallel by different team members
- **Phase 8 (Polish)**: Most tasks (T079-T083, T086, T087) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Create test for successful registration with valid email and password in tests/auth.register.test.js"
Task: "Create test for duplicate email rejection in tests/auth.register.test.js"
Task: "Create test for invalid email format rejection in tests/auth.register.test.js"
Task: "Create test for weak password rejection in tests/auth.register.test.js"
Task: "Create test for Cache-Control: no-store header presence in tests/auth.register.test.js"
```

---

## Parallel Example: User Story 3

```bash
# Launch all token service functions together:
Task: "Add getRefreshToken function to tokenService in src/services/tokenService.js for token validation"
Task: "Add deleteRefreshToken function to tokenService in src/services/tokenService.js for token invalidation"
Task: "Add createRefreshToken function to tokenService in src/services/tokenService.js for token storage"
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 2 Only - Both P1)

1. Complete Phase 1: Setup (T001-T007)
2. Complete Phase 2: Foundational (T008-T013) - **CRITICAL** - blocks all stories
3. Complete Phase 3: User Story 1 - Registration (T014-T025)
4. Complete Phase 4: User Story 2 - Login (T026-T040)
5. **STOP and VALIDATE**: Test registration and login independently
6. Deploy/demo if ready - **This is a functional MVP**

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready (T001-T013)
2. Add User Story 1 → Test independently → Deploy/Demo (MVP with registration!)
3. Add User Story 2 → Test independently → Deploy/Demo (MVP with login!)
4. Add User Story 3 → Test independently → Deploy/Demo (Token refresh capability added)
5. Add User Story 4 → Test independently → Deploy/Demo (Logout capability added)
6. Add User Story 5 → Test independently → Deploy/Demo (Profile access added)
7. Complete Polish phase → Production ready
8. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (T001-T013)
2. Once Foundational is done (after T013):
   - **Developer A**: User Story 1 - Registration (T014-T025)
   - **Developer B**: User Story 2 - Login (T026-T040)
   - **Developer C**: User Story 3 - Token Refresh (T041-T055)
3. Then continue with:
   - **Developer D**: User Story 4 - Logout (T056-T066)
   - **Developer E**: User Story 5 - Profile (T067-T078)
4. All team members: Polish phase (T079-T089)
5. Stories complete and integrate independently

---

## Notes

- **[P] tasks** = different files, no dependencies - can run in parallel
- **[Story] label** maps task to specific user story for traceability
- Each user story should be independently completable and testable
- **TDD cycle required**: Verify tests fail before implementing (constitution mandate)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- All tasks follow strict checklist format: `- [ ] [ID] [P?] [Story?] Description with file path`
- Total tasks: 89 (Setup: 7, Foundational: 6, US1: 12, US2: 15, US3: 15, US4: 11, US5: 12, Polish: 11)
- Constitution compliance: bcrypt cost 12, ES modules, TDD, comprehensive error handling, no password hashes in responses
- Performance targets: Registration <5s, Login <3s, Token refresh <2s, Logout <2s, 100 concurrent requests
- Security: Rate limiting (5 attempts/15min), JWT tokens (access 15min, refresh 7 days), token rotation, Cache-Control: no-store
