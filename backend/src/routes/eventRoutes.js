const express = require('express')
const router = express.Router()
const eventController = require('../controllers/eventController')
const authenticate = require('../middleware/authMiddleware')

// Get logged-in user's events
router.get('/', authenticate, eventController.getUserEvents)

// Create event
router.post('/', authenticate, eventController.createEvent)

module.exports = router