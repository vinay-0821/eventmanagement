const express = require('express')
const router = express.Router()
const eventController = require('../controllers/eventController')
const authenticate = require('../middleware/authMiddleware')

// Get logged-in user's events
router.get('/', authenticate, eventController.getUserEvents)

// Create event
router.post('/', authenticate, eventController.createEvent)

router.put('/:id', authenticate, eventController.updateEvent)

router.delete('/:id', authenticate, eventController.deleteEvent)

// Add event to Google Calendar
router.post('/:id/add-to-calendar', authenticate, eventController.addToCalendar)

module.exports = router