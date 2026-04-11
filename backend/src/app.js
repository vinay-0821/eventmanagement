const express = require('express')
const cors = require('cors')
const db = require('./config/db')

const authRoutes = require('./routes/authRoutes')

const passport = require('./config/passport')
const session = require('express-session')

const eventRoutes = require('./routes/eventRoutes')
const systemEventRoutes = require('./routes/systemEventsRoutes')

const adminRoutes = require('./routes/adminRoutes')   // ← NEW

const app = express()

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)

app.use('/api/system-events', systemEventRoutes)

app.use('/api/admin', adminRoutes)   // ← NEW

app.use(
  session({
    secret: 'secret',
    resave: false,
    saveUninitialized: true
  })
)

app.use(passport.initialize())
app.use(passport.session())

app.use('/api/events', eventRoutes)

module.exports = app
