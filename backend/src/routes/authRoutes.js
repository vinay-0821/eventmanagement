const express = require('express')
const router = express.Router()
const authController = require('../controllers/authController')
const passport = require('../config/passport')

router.post('/register', authController.register)
router.post('/login', authController.login)

// Google OAuth
router.get(
  '/google',
  passport.authenticate('google', {
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/calendar'
    ],
    accessType: 'offline',
    prompt: 'consent'
  })
)

router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: '/api/auth/google/failure'
  }),
  (req, res) => {
    const token = req.user.token
    res.redirect(`http://localhost:5173/?token=${token}`)
  }
)

router.get('/google/failure', (req, res) => {
  res.status(400).json({ message: 'Google authentication failed' })
})

module.exports = router