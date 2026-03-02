const db = require('../config/db')

/* ================= GET USER EVENTS ================= */
exports.getUserEvents = async (req, res) => {
  try {
    const userId = req.user.id

    const [events] = await db.query(
      'SELECT * FROM events WHERE user_id = ? ORDER BY start_time ASC',
      [userId]
    )

    res.json(events)

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ================= CREATE EVENT ================= */
exports.createEvent = async (req, res) => {
  try {
    const userId = req.user.id
    const { title, description, start_time, end_time, location } = req.body

    if (!title || !start_time || !end_time) {
      return res.status(400).json({ message: 'Missing required fields' })
    }

    const [result] = await db.query(
      `INSERT INTO events 
       (user_id, title, description, start_time, end_time, location)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, title, description, start_time, end_time, location || null]
    )

    res.status(201).json({
      message: 'Event created successfully',
      eventId: result.insertId
    })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}