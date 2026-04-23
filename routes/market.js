const express = require('express')
const axios = require('axios')
const router = express.Router()

// Mock stock prices
const mockStocks = {
  NVDA: { price: 450.25, change: 5.67, changePercent: 1.27 },
  AAPL: { price: 178.32, change: -2.15, changePercent: -1.19 },
  MSFT: { price: 378.91, change: 3.45, changePercent: 0.92 }
}

// Rate limiting and caching
let cachedPrices = null
let lastFetchTime = 0
const CACHE_DURATION = 30000 // 30 seconds cache
const MIN_REQUEST_INTERVAL = 60000 // 1 minute between requests
let lastRequestTime = 0

// Mock crypto data for fallback
const mockCrypto = {
  BTC: { price: 43250.00, change: 125.50, changePercent: 0.29 },
  ETH: { price: 2280.75, change: -45.25, changePercent: -1.95 },
  SOL: { price: 98.45, change: 3.67, changePercent: 3.87 }
}

// Get crypto prices from CoinGecko with rate limiting and caching
router.get('/prices', async (req, res) => {
  const currentTime = Date.now()
  
  // Return cached data if still valid
  if (cachedPrices && (currentTime - lastFetchTime) < CACHE_DURATION) {
    console.log('Returning cached crypto prices')
    return res.json(cachedPrices)
  }
  
  // Check if we should wait before making another request
  if ((currentTime - lastRequestTime) < MIN_REQUEST_INTERVAL) {
    console.log('Rate limiting - using cached data or fallback')
    if (cachedPrices) {
      return res.json(cachedPrices)
    } else {
      return res.json(mockCrypto)
    }
  }
  
  try {
    lastRequestTime = currentTime
    console.log('Fetching fresh crypto prices from CoinGecko...')
    
    const response = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd&include_24hr_change=true',
      {
        timeout: 10000,
        headers: {
          'User-Agent': 'VORTEX-App/1.0'
        }
      }
    )
    
    const prices = {
      BTC: {
        price: response.data.bitcoin.usd,
        change: response.data.bitcoin.usd_24h_change || 0,
        changePercent: response.data.bitcoin.usd_24h_change || 0
      },
      ETH: {
        price: response.data.ethereum.usd,
        change: response.data.ethereum.usd_24h_change || 0,
        changePercent: response.data.ethereum.usd_24h_change || 0
      },
      SOL: {
        price: response.data.solana.usd,
        change: response.data.solana.usd_24h_change || 0,
        changePercent: response.data.solana.usd_24h_change || 0
      }
    }
    
    // Cache the successful response
    cachedPrices = prices
    lastFetchTime = currentTime
    
    console.log('Successfully fetched and cached crypto prices')
    res.json(prices)
    
  } catch (error) {
    console.error('Crypto price fetch error:', error.message)
    
    // Handle specific error cases
    if (error.response?.status === 429) {
      console.log('Rate limited by CoinGecko, using cached data or fallback')
      if (cachedPrices) {
        return res.json(cachedPrices)
      }
    } else if (error.code === 'ECONNABORTED') {
      console.log('Request timeout, using fallback data')
    }
    
    // Fallback to mock data
    console.log('Using mock crypto data as fallback')
    res.json(mockCrypto)
  }
})

// Get stock prices
router.get('/stocks', (req, res) => {
  // Add some random variation to mock prices
  const stocks = {}
  
  Object.keys(mockStocks).forEach(symbol => {
    const mock = mockStocks[symbol]
    const randomChange = (Math.random() - 0.5) * 2
    const newPrice = mock.price + randomChange
    const newChange = mock.change + randomChange
    const newChangePercent = (newChange / mock.price) * 100
    
    stocks[symbol] = {
      price: parseFloat(newPrice.toFixed(2)),
      change: parseFloat(newChange.toFixed(2)),
      changePercent: parseFloat(newChangePercent.toFixed(2))
    }
  })

  res.json(stocks)
})

// Get all market data
router.get('/all', async (req, res) => {
  try {
    // Get crypto prices
    const cryptoResponse = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vsd=usd&include_24hr_change=true'
    )
    
    const crypto = {
      BTC: {
        price: cryptoResponse.data.bitcoin.usd,
        change: cryptoResponse.data.bitcoin.usd_24h_change,
        changePercent: cryptoResponse.data.bitcoin.usd_24h_change
      },
      ETH: {
        price: cryptoResponse.data.ethereum.usd,
        change: cryptoResponse.data.ethereum.usd_24h_change,
        changePercent: cryptoResponse.data.ethereum.usd_24h_change
      },
      SOL: {
        price: cryptoResponse.data.solana.usd,
        change: cryptoResponse.data.solana.usd_24h_change,
        changePercent: cryptoResponse.data.solana.usd_24h_change
      }
    }

    // Get stock prices with variation
    const stocks = {}
    Object.keys(mockStocks).forEach(symbol => {
      const mock = mockStocks[symbol]
      const randomChange = (Math.random() - 0.5) * 2
      const newPrice = mock.price + randomChange
      const newChange = mock.change + randomChange
      const newChangePercent = (newChange / mock.price) * 100
      
      stocks[symbol] = {
        price: parseFloat(newPrice.toFixed(2)),
        change: parseFloat(newChange.toFixed(2)),
        changePercent: parseFloat(newChangePercent.toFixed(2))
      }
    })

    res.json({ ...crypto, ...stocks })
  } catch (error) {
    console.error('Market data fetch error:', error)
    res.status(500).json({ message: 'Failed to fetch market data' })
  }
})

module.exports = router
