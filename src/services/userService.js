import bcrypt from 'bcrypt'
import db from '../db/database.js'

const BCRYPT_COST_FACTOR = 12

// Email validation regex (RFC 5322 basic format)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Password validation: min 8 chars, 1 uppercase, 1 lowercase, 1 number
function validatePassword(password) {
  if (password.length < 8) {
    return 'Password must be at least 8 characters'
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter'
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter'
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number'
  }
  return null
}

// Validate email format
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return false
  }
  return EMAIL_REGEX.test(email.trim())
}

// Create a new user
export async function createUser(email, password) {
  // Validate email
  if (!validateEmail(email)) {
    throw new Error('Invalid email format')
  }

  // Validate password
  const passwordError = validatePassword(password)
  if (passwordError) {
    throw new Error(passwordError)
  }

  // Check if email already exists
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
  if (existingUser) {
    const error = new Error('Email already registered')
    error.code = 'DUPLICATE_EMAIL'
    throw error
  }

  // Hash password with bcrypt
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST_FACTOR)

  // Insert user into database
  const stmt = db.prepare(`
    INSERT INTO users (email, password_hash)
    VALUES (?, ?)
  `)

  const result = stmt.run(email, passwordHash)

  // Return user without password hash
  return {
    id: result.lastInsertRowid,
    email,
    createdAt: Math.floor(Date.now() / 1000)
  }
}

// Get user by email (for login)
export function getUserByEmail(email) {
  const stmt = db.prepare(`
    SELECT id, email, password_hash, created_at
    FROM users
    WHERE email = ?
  `)

  return stmt.get(email)
}

// Get user by ID (for profile)
export function getUserById(userId) {
  const stmt = db.prepare(`
    SELECT id, email, created_at
    FROM users
    WHERE id = ?
  `)

  return stmt.get(userId)
}
