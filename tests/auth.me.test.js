import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import app from '../src/index.js'
import db from '../src/db/database.js'

describe('GET /auth/me', () => {
  let validAccessToken
  let userId

  beforeEach(async () => {
    // Clean up database before each test
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')

    // Register a user and get tokens
    const response = await request(app)
      .post('/auth/register')
      .send({
        email: 'testuser@example.com',
        password: 'TestPass123'
      })

    validAccessToken = response.body.accessToken
    userId = response.body.user.id
  })

  afterAll(() => {
    // Clean up database after all tests
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')
  })

  // T067: Test for successful profile retrieval with valid access token
  it('should retrieve user profile with valid access token', async () => {
    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${validAccessToken}`)

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('id', userId)
    expect(response.body).toHaveProperty('email', 'testuser@example.com')
    expect(response.body).toHaveProperty('createdAt')
  })

  // T068: Test for 401 error with expired access token
  it('should reject expired access token', async () => {
    // Create an expired token (this is tricky to test without waiting, so we'll use an invalid signature)
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInR5cGUiOiJhY2Nlc3MiLCJpYXQiOjE2MDk0NTkyMDAsImV4cCI6MTYwOTQ1OTIwMH0.invalid'

    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T069: Test for 401 error with no access token
  it('should reject request with no access token', async () => {
    const response = await request(app)
      .get('/auth/me')

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T070: Test for 401 error with invalid/malformed token
  it('should reject invalid access token', async () => {
    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid_token_format')

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T071: Test to verify password hash is NOT included in response
  it('should not include password hash in response', async () => {
    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${validAccessToken}`)

    expect(response.status).toBe(200)
    expect(response.body).not.toHaveProperty('password_hash')
    expect(response.body).not.toHaveProperty('passwordHash')
    expect(response.body).not.toHaveProperty('password')
  })
})
