const mongoose = require('mongoose')

const positionSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: true,
    uppercase: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  avgBuyPrice: {
    type: Number,
    required: true,
    min: 0
  },
  currentPrice: {
    type: Number,
    default: 0
  }
})

const portfolioSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  positions: [positionSchema],
  totalValue: {
    type: Number,
    default: 0
  },
  totalInvested: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
})

// Calculate total value and invested
portfolioSchema.methods.calculateTotals = function() {
  this.totalValue = this.positions.reduce((total, position) => {
    return total + (position.quantity * position.currentPrice)
  }, 0)
  
  this.totalInvested = this.positions.reduce((total, position) => {
    return total + (position.quantity * position.avgBuyPrice)
  }, 0)
  
  return this.save()
}

module.exports = mongoose.model('Portfolio', portfolioSchema)
