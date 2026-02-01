import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import db from '../db/database.js'

const JWT_SECRET = process.env.JWT_SECRET

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required')
}

// Generate access token (15 minutes)
export function generateAccessToken(userId) {
  return jwt.sign(
    {
      userId,
      type: 'access'
    },
    JWT_SECRET,
    { expiresIn: '15m' }
  )
}

// Generate refresh token (7 days) and store in database
export function generateRefreshToken(userId) {
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60 // 7 days in seconds

  const stmt = db.prepare(`
    INSERT INTO refresh_tokens (token, user_id, expires_at)
    VALUES (?, ?, ?)
  `)

  stmt.run(token, userId, expiresAt)

  return token
}

// Verify access token
export function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    
    // Ensure it's an access token
    if (decoded.type !== 'access') {
      return null
    }
    
    return decoded
  } catch (error) {
    return null
  }
}

// Get refresh token from database
export function getRefreshToken(token) {
  const stmt = db.prepare(`
    SELECT token, user_id, expires_at, created_at
    FROM refresh_tokens
    WHERE token = ?
  `)

  return stmt.get(token)
}

// Delete refresh token (for logout and rotation)
export function deleteRefreshToken(token) {
  const stmt = db.prepare(`
    DELETE FROM refresh_tokens
    WHERE token = ?
  `)

  stmt.run(token)
}

// Create refresh token (for rotation)
export function createRefreshToken(userId) {
  return generateRefreshToken(userId)
}
