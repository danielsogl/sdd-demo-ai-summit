import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/index.js'
import db from '../src/db/database.js'

describe('POST /auth/register', () => {
  beforeEach(() => {
    // Clean up database before each test
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')
  })

  afterAll(() => {
    // Clean up database after all tests
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')
  })

  // T014: Test for successful registration with valid email and password
  it('should register a new user with valid email and password', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({
        email: 'user@example.com',
        password: 'SecurePass123'
      })

    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty('accessToken')
    expect(response.body).toHaveProperty('refreshToken')
    expect(response.body).toHaveProperty('user')
    expect(response.body.user).toHaveProperty('id')
    expect(response.body.user).toHaveProperty('email', 'user@example.com')
    expect(response.body.user).toHaveProperty('createdAt')
    expect(response.body.user).not.toHaveProperty('password_hash')

    // Verify user exists in database
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get('user@example.com')
    expect(user).toBeDefined()
    expect(user.email).toBe('user@example.com')
  })

  // T015: Test for duplicate email rejection
  it('should reject registration with duplicate email', async () => {
    // Register first user
    await request(app)
      .post('/auth/register')
      .send({
        email: 'duplicate@example.com',
        password: 'SecurePass123'
      })

    // Try to register with same email
    const response = await request(app)
      .post('/auth/register')
      .send({
        email: 'duplicate@example.com',
        password: 'AnotherPass456'
      })

    expect(response.status).toBe(409)
    expect(response.body).toHaveProperty('error', 'Email already registered')
  })

  // T016: Test for invalid email format rejection
  it('should reject registration with invalid email format', async () => {
    const invalidEmails = [
      'notanemail',
      '@example.com',
      'user@',
      'user @example.com',
      ''
    ]

    for (const email of invalidEmails) {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email,
          password: 'SecurePass123'
        })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error')
      expect(response.body.error).toMatch(/invalid email/i)
    }
  })

  // T017: Test for weak password rejection
  it('should reject registration with weak password', async () => {
    const weakPasswords = [
      'short',                    // Too short
      'nouppercase123',          // No uppercase
      'NOLOWERCASE123',          // No lowercase
      'NoNumbers',               // No numbers
      'Seven7C'                  // Only 7 characters
    ]

    for (const password of weakPasswords) {
      const response = await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password
        })

      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error')
      expect(response.body.error).toMatch(/password/i)
      
      // Clean up between attempts
      db.exec('DELETE FROM users')
    }
  })

  // T018: Test for Cache-Control: no-store header presence
  it('should include Cache-Control: no-store header in response', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send({
        email: 'cache-test@example.com',
        password: 'SecurePass123'
      })

    expect(response.headers['cache-control']).toBe('no-store')
  })
})
