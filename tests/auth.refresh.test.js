import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import app from '../src/index.js'
import db from '../src/db/database.js'

describe('POST /auth/refresh', () => {
  let validRefreshToken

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

    validRefreshToken = response.body.refreshToken
  })

  afterAll(() => {
    // Clean up database after all tests
    db.exec('DELETE FROM refresh_tokens')
    db.exec('DELETE FROM users')
  })

  // T041: Test for successful token refresh with valid refresh token
  it('should refresh tokens successfully with valid refresh token', async () => {
    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('accessToken')
    expect(response.body).toHaveProperty('refreshToken')
    expect(response.body.refreshToken).not.toBe(validRefreshToken) // New token should be different
  })

  // T042: Test for old refresh token invalidation after use
  it('should invalidate old refresh token after use', async () => {
    // Use the refresh token once
    await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    // Try to use the old token again
    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T043: Test for expired refresh token rejection
  it('should reject expired refresh token', async () => {
    // Manually insert an expired token
    const expiredToken = 'expired_token_12345'
    const userId = db.prepare('SELECT id FROM users WHERE email = ?').get('testuser@example.com').id
    const expiredAt = Math.floor(Date.now() / 1000) - 1000 // Expired 1000 seconds ago

    db.prepare(`
      INSERT INTO refresh_tokens (token, user_id, expires_at)
      VALUES (?, ?, ?)
    `).run(expiredToken, userId, expiredAt)

    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: expiredToken
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T044: Test for invalid/tampered refresh token rejection
  it('should reject invalid refresh token', async () => {
    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: 'invalid_token_that_does_not_exist'
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T045: Test for already-used refresh token rejection (covered by T042)
  it('should reject already-used refresh token', async () => {
    // Use the token
    const firstResponse = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(firstResponse.status).toBe(200)

    // Try to use the same token again
    const secondResponse = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(secondResponse.status).toBe(401)
    expect(secondResponse.body.error).toMatch(/invalid|expired/i)
  })

  // T046: Test for Cache-Control: no-store header presence
  it('should include Cache-Control: no-store header in response', async () => {
    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.headers['cache-control']).toBe('no-store')
  })
})
