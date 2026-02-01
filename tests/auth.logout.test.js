import { describe, it, expect, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import app from '../src/index.js'
import db from '../src/db/database.js'

describe('POST /auth/logout', () => {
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

  // T056: Test for successful logout with valid refresh token
  it('should logout successfully with valid refresh token', async () => {
    const response = await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('message')
  })

  // T057: Test for refresh token invalidation after logout
  it('should invalidate refresh token after logout', async () => {
    // Logout
    await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: validRefreshToken
      })

    // Try to use the token for refresh
    const response = await request(app)
      .post('/auth/refresh')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.status).toBe(401)
    expect(response.body).toHaveProperty('error')
  })

  // T058: Test for idempotent logout (already logged out)
  it('should handle idempotent logout gracefully', async () => {
    // Logout once
    const firstResponse = await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: validRefreshToken
      })

    expect(firstResponse.status).toBe(200)

    // Logout again with same token
    const secondResponse = await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: validRefreshToken
      })

    expect(secondResponse.status).toBe(200)
    expect(secondResponse.body).toHaveProperty('message')
  })

  // T059: Test for graceful handling of invalid refresh token during logout
  it('should handle invalid refresh token gracefully during logout', async () => {
    const response = await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: 'invalid_token_does_not_exist'
      })

    expect(response.status).toBe(200)
    expect(response.body).toHaveProperty('message')
  })

  // T060: Test for Cache-Control: no-store header presence
  it('should include Cache-Control: no-store header in response', async () => {
    const response = await request(app)
      .post('/auth/logout')
      .send({
        refreshToken: validRefreshToken
      })

    expect(response.headers['cache-control']).toBe('no-store')
  })
})
