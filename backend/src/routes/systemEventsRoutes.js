const express = require('express')
const router = express.Router()
const db = require('../config/db')

router.get('/', async (req, res) => {
  try {
    const [events] = await db.query(
      'SELECT * FROM system_events ORDER BY start_time ASC'
    )
    res.json(events)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router