const express = require('express')
const jwt = require('jsonwebtoken')
const User = require('../models/User')
const authGuard = require('../middleware/authGuard')

const router = express.Router()

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' })
    }

    // Create new user
    const user = new User({ name, email, passwordHash: password })
    await user.save()

    // Create JWT token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    // Create initial portfolio
    const Portfolio = require('../models/Portfolio')
    const portfolio = new Portfolio({ userId: user._id, positions: [] })
    await portfolio.save()

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    })
  } catch (error) {
    console.error('Registration error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Login
router.post('/login', async (req, res) => {
  try {
    console.log('Login attempt:', req.body.email)
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      console.log('Missing email or password')
      return res.status(400).json({ message: 'Email and password are required' })
    }

    // Find user
    console.log('Finding user:', email)
    const user = await User.findOne({ email })
    if (!user) {
      console.log('User not found:', email)
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    console.log('User found, checking password')
    // Check password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      console.log('Password mismatch for:', email)
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    console.log('Password matched, creating token')

    // Create JWT token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    )

    console.log('Token created, sending response')
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    })
    console.log('Login response sent for:', email)
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get current user
router.get('/me', authGuard, async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email
    }
  })
})

module.exports = router
