const express = require('express')
const Portfolio = require('../models/Portfolio')
const Transaction = require('../models/Transaction')
const authGuard = require('../middleware/authGuard')

const router = express.Router()

// Get user portfolio
router.get('/', authGuard, async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ userId: req.user._id })
      .populate('userId', 'name email')
    
    if (!portfolio) {
      return res.status(404).json({ message: 'Portfolio not found' })
    }

    res.json(portfolio)
  } catch (error) {
    console.error('Portfolio fetch error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get portfolio summary
router.get('/summary', authGuard, async (req, res) => {
  try {
    const portfolio = await Portfolio.findOne({ userId: req.user._id })
    
    if (!portfolio) {
      return res.json({
        totalValue: 0,
        totalInvested: 0,
        totalChange: 0,
        totalChangePercent: 0,
        positionCount: 0
      })
    }

    await portfolio.calculateTotals()
    
    const totalChange = portfolio.totalValue - portfolio.totalInvested
    const totalChangePercent = portfolio.totalInvested > 0 
      ? (totalChange / portfolio.totalInvested) * 100 
      : 0

    res.json({
      totalValue: portfolio.totalValue,
      totalInvested: portfolio.totalInvested,
      totalChange,
      totalChangePercent,
      positionCount: portfolio.positions.length
    })
  } catch (error) {
    console.error('Portfolio summary error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Add position
router.post('/position', authGuard, async (req, res) => {
  try {
    const { symbol, quantity, price } = req.body

    if (!symbol || !quantity || !price) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    const portfolio = await Portfolio.findOne({ userId: req.user._id })
    if (!portfolio) {
      return res.status(404).json({ message: 'Portfolio not found' })
    }

    // Check if position already exists
    const existingPosition = portfolio.positions.find(p => p.symbol === symbol.toUpperCase())
    
    if (existingPosition) {
      // Update existing position
      const totalQuantity = existingPosition.quantity + quantity
      const totalCost = (existingPosition.quantity * existingPosition.avgBuyPrice) + (quantity * price)
      existingPosition.quantity = totalQuantity
      existingPosition.avgBuyPrice = totalCost / totalQuantity
      existingPosition.currentPrice = price
    } else {
      // Add new position
      portfolio.positions.push({
        symbol: symbol.toUpperCase(),
        quantity,
        avgBuyPrice: price,
        currentPrice: price
      })
    }

    // Record transaction
    const transaction = new Transaction({
      userId: req.user._id,
      symbol: symbol.toUpperCase(),
      type: 'buy',
      quantity,
      price,
      total: quantity * price
    })
    await transaction.save()

    await portfolio.calculateTotals()
    res.json(portfolio)
  } catch (error) {
    console.error('Add position error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Remove position
router.delete('/position/:symbol', authGuard, async (req, res) => {
  try {
    const { symbol } = req.params
    const { quantity, price } = req.body

    const portfolio = await Portfolio.findOne({ userId: req.user._id })
    if (!portfolio) {
      return res.status(404).json({ message: 'Portfolio not found' })
    }

    const positionIndex = portfolio.positions.findIndex(p => p.symbol === symbol.toUpperCase())
    if (positionIndex === -1) {
      return res.status(404).json({ message: 'Position not found' })
    }

    const position = portfolio.positions[positionIndex]

    if (quantity >= position.quantity) {
      // Remove entire position
      portfolio.positions.splice(positionIndex, 1)
    } else {
      // Partial sell
      position.quantity -= quantity
    }

    // Record transaction
    const transaction = new Transaction({
      userId: req.user._id,
      symbol: symbol.toUpperCase(),
      type: 'sell',
      quantity,
      price,
      total: quantity * price
    })
    await transaction.save()

    await portfolio.calculateTotals()
    res.json(portfolio)
  } catch (error) {
    console.error('Remove position error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get transaction history
router.get('/transactions', authGuard, async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)

    res.json(transactions)
  } catch (error) {
    console.error('Transaction history error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

module.exports = router
