require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const http = require('http')
const { Server } = require('socket.io')

const authRoutes = require('./routes/auth')
const portfolioRoutes = require('./routes/portfolio')
const marketRoutes = require('./routes/market')
const priceStream = require('./socket/priceStream')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: "https://voltex-frontend.vercel.app",
    methods: ["GET", "POST"]
  }
})

// Middleware
app.use(cors())
app.use(express.json())

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/portfolio', portfolioRoutes)
app.use('/api/market', marketRoutes)

// Socket.io for live price updates
priceStream(io)

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err))

const PORT = process.env.PORT || 5000
server.listen(PORT, () => {
  console.log(`VORTEX server running on port ${PORT}`)
})
