import express from 'express'
import bcrypt from 'bcrypt'
import db from '../db/database.js'
import { authenticate } from '../middleware/authenticate.js'
import { createUser, getUserByEmail, getUserById } from '../services/userService.js'
import { generateAccessToken, generateRefreshToken, getRefreshToken, deleteRefreshToken } from '../services/tokenService.js'
import { trackFailedAttempt, isRateLimited, resetRateLimit } from '../services/rateLimiter.js'

const router = express.Router()

// POST /auth/register - User Story 1
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate request body presence (but allow validation service to check format)
    if (password === undefined || password === null) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Create user (includes validation and duplicate check)
    const user = await createUser(email, password)

    // Generate tokens
    const accessToken = generateAccessToken(user.id)
    const refreshToken = generateRefreshToken(user.id)

    // Return success response
    return res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.createdAt
      }
    })
  } catch (error) {
    console.error('[AUTH REGISTER]', error)

    // Handle duplicate email
    if (error.code === 'DUPLICATE_EMAIL') {
      return res.status(409).json({ error: 'Email already registered' })
    }

    // Handle validation errors
    if (error.message.includes('email') || error.message.includes('password') || error.message.includes('Password')) {
      return res.status(400).json({ error: error.message })
    }

    // Generic error
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /auth/login - User Story 2
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    // Validate request body
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    // Get client IP address for rate limiting
    const ipAddress = req.ip || req.connection.remoteAddress || 'unknown'

    // Check if IP is rate limited
    if (isRateLimited(ipAddress)) {
      console.log('[AUTH LOGIN] Rate limit exceeded for IP:', ipAddress)
      return res.status(429).json({ error: 'Rate limit exceeded. Too many failed login attempts. Please try again later.' })
    }

    // Get user by email
    const user = getUserByEmail(email)

    // Check if user exists
    if (!user) {
      // Track failed attempt
      const rateLimited = trackFailedAttempt(ipAddress)
      console.log('[AUTH LOGIN] Login failed - user not found:', email, 'IP:', ipAddress)
      
      if (rateLimited) {
        return res.status(429).json({ error: 'Rate limit exceeded. Too many failed login attempts. Please try again later.' })
      }
      
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash)

    if (!isPasswordValid) {
      // Track failed attempt
      const rateLimited = trackFailedAttempt(ipAddress)
      console.log('[AUTH LOGIN] Login failed - invalid password:', email, 'IP:', ipAddress)
      
      if (rateLimited) {
        return res.status(429).json({ error: 'Rate limit exceeded. Too many failed login attempts. Please try again later.' })
      }
      
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Reset rate limit on successful login
    resetRateLimit(ipAddress)

    // Generate tokens
    const accessToken = generateAccessToken(user.id)
    const refreshToken = generateRefreshToken(user.id)

    // Return success response
    return res.status(200).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        createdAt: user.created_at
      }
    })
  } catch (error) {
    console.error('[AUTH LOGIN]', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /auth/refresh - User Story 3
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body

    // Validate request body
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' })
    }

    // Get refresh token from database
    const tokenRecord = getRefreshToken(refreshToken)

    // Check if token exists
    if (!tokenRecord) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' })
    }

    // Check if token is expired
    const now = Math.floor(Date.now() / 1000)
    if (now >= tokenRecord.expires_at) {
      // Delete expired token
      deleteRefreshToken(refreshToken)
      return res.status(401).json({ error: 'Invalid or expired refresh token' })
    }

    // Token is valid - perform rotation using transaction
    const transaction = db.transaction(() => {
      // Delete old token
      deleteRefreshToken(refreshToken)
      
      // Generate new tokens
      const newAccessToken = generateAccessToken(tokenRecord.user_id)
      const newRefreshToken = generateRefreshToken(tokenRecord.user_id)
      
      return { newAccessToken, newRefreshToken }
    })

    const { newAccessToken, newRefreshToken } = transaction()

    // Return success response
    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    })
  } catch (error) {
    console.error('[AUTH REFRESH]', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /auth/logout - User Story 4
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken } = req.body

    // Validate request body
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' })
    }

    // Delete refresh token (idempotent - no error if token doesn't exist)
    deleteRefreshToken(refreshToken)

    // Return success response
    return res.status(200).json({
      message: 'Logged out successfully'
    })
  } catch (error) {
    console.error('[AUTH LOGOUT]', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

// GET /auth/me - User Story 5
router.get('/me', authenticate, async (req, res) => {
  try {
    // req.userId is set by authenticate middleware
    const user = getUserById(req.userId)

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Return user profile (without password hash)
    return res.status(200).json({
      id: user.id,
      email: user.email,
      createdAt: user.created_at
    })
  } catch (error) {
    console.error('[AUTH ME]', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
