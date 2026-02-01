import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import app from '../src/index.js'
import db from '../src/db/database.js'

describe('POST /auth/login', () => {
  beforeEach(async () => {
    // Clean up database before each test
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')

    // Create a test user for login tests
    await request(app)
      .post('/auth/register')
      .send({
        email: 'testuser@example.com',
        password: 'TestPass123'
      })
  })

  afterAll(() => {
    // Clean up database after all tests
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')
  })

  // T026: Test for successful login with valid credentials
  it('should login successfully with valid credentials', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'TestPass123'
      })

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('accessToken')
    expect(response.body).toHaveProperty('refreshToken')
    expect(response.body).toHaveProperty('user')
    expect(response.body.user).toHaveProperty('id')
    expect(response.body.user).toHaveProperty('email', 'testuser@example.com')
    expect(response.body.user).not.toHaveProperty('password_hash')
  })

  // T027: Test for login failure with incorrect password
  it('should reject login with incorrect password', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'WrongPassword456'
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error', 'Invalid credentials')
  })

  // T028: Test for login failure with non-existent email
  it('should reject login with non-existent email', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'nonexistent@example.com',
        password: 'TestPass123'
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error', 'Invalid credentials')
  })

  // T029 & T030: Test for rate limiting after 5 failed attempts from same IP
  it('should rate limit after 5 failed login attempts', async () => {
    // Make 5 failed attempts
    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/auth/login')
        .send({
          email: 'testuser@example.com',
          password: 'WrongPassword'
        })
    }

    // 6th attempt should be rate limited
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'WrongPassword'
      })

    expect(response.status).toBe(429)
    expect(response.body).toHaveProperty('error')
    expect(response.body.error).toMatch(/rate limit/i)
  })

  // T031: Test for Cache-Control: no-store header presence
  it('should include Cache-Control: no-store header in response', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: 'testuser@example.com',
        password: 'TestPass123'
      })

    expect(response.headers['cache-control']).toBe('no-store')
  })

  // Additional test: successful login after rate limit window expires would require waiting 15 min
  // Not practical for unit tests, but rate limit reset is tested implicitly
})
