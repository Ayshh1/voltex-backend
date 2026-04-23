const axios = require('axios')

const priceStream = (io) => {
  // Mock data for fallback
  const mockPrices = {
    BTC: { price: 43250.00, change: 125.50, changePercent: 0.29 },
    ETH: { price: 2280.75, change: -45.25, changePercent: -1.95 },
    SOL: { price: 98.45, change: 3.67, changePercent: 3.87 },
    NVDA: { price: 450.25, change: 5.67, changePercent: 1.27 },
    AAPL: { price: 178.32, change: -2.15, changePercent: -1.19 },
    MSFT: { price: 378.91, change: 3.45, changePercent: 0.92 }
  }

  // Rate limiting for socket updates
  let cachedPrices = null
  let lastFetchTime = 0
  const CACHE_DURATION = 30000 // 30 seconds
  let useRealData = true

  io.on('connection', (socket) => {
    console.log('Client connected to price stream')

    // Send initial prices
    socket.emit('price:initial', mockPrices)

    // Start price updates every 2 seconds
    const priceInterval = setInterval(async () => {
      const currentTime = Date.now()
      
      // Only fetch real data every 30 seconds and if we haven't been rate limited
      if (useRealData && (!cachedPrices || (currentTime - lastFetchTime) > CACHE_DURATION)) {
        try {
          lastFetchTime = currentTime
          console.log('Fetching real prices for socket stream...')
          
          // Get real crypto prices from our own API (which has rate limiting)
          const cryptoResponse = await axios.get(
            '/api/market/prices',
            { timeout: 5000 }
          )

          cachedPrices = cryptoResponse.data
          console.log('Socket: Using fresh crypto prices')
          
        } catch (error) {
          console.log('Socket: Using cached or mock prices due to error:', error.message)
          useRealData = false // Temporarily disable real data on errors
        }
      }

      // Use cached prices or fallback to mock
      const currentPrices = cachedPrices || mockPrices
      
      // Add variation to stock prices
      const prices = { ...currentPrices }
      const stocks = ['NVDA', 'AAPL', 'MSFT']
      stocks.forEach(symbol => {
        const mock = mockPrices[symbol]
        const randomChange = (Math.random() - 0.5) * 5
        const newPrice = mock.price + randomChange
        const newChange = mock.change + randomChange
        const newChangePercent = (newChange / mock.price) * 100
        
        prices[symbol] = {
          price: parseFloat(newPrice.toFixed(2)),
          change: parseFloat(newChange.toFixed(2)),
          changePercent: parseFloat(newChangePercent.toFixed(2))
        }
      })

      socket.emit('price:update', prices)
    }, 2000)

    socket.on('disconnect', () => {
      console.log('Client disconnected from price stream')
      clearInterval(priceInterval)
    })
  })
}

module.exports = priceStream
