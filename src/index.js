import 'dotenv/config'
import express from 'express'
import './db/database.js' // Initialize database
import authRoutes from './routes/auth.js'

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(express.json())

// Cache-Control header middleware for all /auth routes
app.use('/auth', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

// Routes
app.use('/auth', authRoutes)

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[ERROR]', err)
  res.status(500).json({ error: 'Internal server error' })
})

// Start server
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`)
})

export default app
