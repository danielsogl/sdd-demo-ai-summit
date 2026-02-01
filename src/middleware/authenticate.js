import { verifyAccessToken } from '../services/tokenService.js'

export function authenticate(req, res, next) {
  try {
    // Extract token from Authorization header (Bearer token)
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' })
    }

    const token = authHeader.substring(7) // Remove 'Bearer ' prefix

    // Verify token
    const decoded = verifyAccessToken(token)

    if (!decoded) {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }

    // Attach user ID to request for route handlers
    req.userId = decoded.userId

    next()
  } catch (error) {
    console.error('[AUTH MIDDLEWARE]', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}
