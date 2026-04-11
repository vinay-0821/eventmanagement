const db = require('../config/db')
const { createCalendarEvent } = require('../services/googleCalendarServices')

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

exports.updateEvent = async (req, res) => {
  try {
    const userId = req.user.id
    const eventId = req.params.id
    const { title, description, start_time, end_time } = req.body

    if (!title || !start_time || !end_time) {
      return res.status(400).json({ message: 'Missing required fields' })
    }

    // Check event belongs to user
    const [existing] = await db.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [eventId, userId]
    )

    if (existing.length === 0) {
      return res.status(403).json({ message: 'Unauthorized or event not found' })
    }

    await db.query(
      `UPDATE events 
       SET title = ?, description = ?, start_time = ?, end_time = ?, status = 'PENDING'
       WHERE id = ?`,
      [title, description, start_time, end_time, eventId]
    )

    res.json({ message: 'Event updated successfully' })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.deleteEvent = async (req, res) => {
  try {
    const userId = req.user.id
    const eventId = req.params.id

    // Check event belongs to user
    const [existing] = await db.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [eventId, userId]
    )

    if (existing.length === 0) {
      return res.status(403).json({ message: 'Unauthorized or event not found' })
    }

    await db.query(
      'DELETE FROM events WHERE id = ?',
      [eventId]
    )

    res.json({ message: 'Event deleted successfully' })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.addToCalendar = async (req, res) => {
  try {
    const userId = req.user.id
    const eventId = req.params.id
    const { type } = req.body   // 👈 IMPORTANT

    let event

    if (type === 'SYSTEM') {
      // 🔥 Fetch from system_events
      const [rows] = await db.query(
        'SELECT * FROM system_events WHERE id = ?',
        [eventId]
      )

      if (rows.length === 0) {
        return res.status(404).json({ message: 'System event not found' })
      }

      event = rows[0]

    } else {
      // ✅ EXISTING USER LOGIC (unchanged)
      const [rows] = await db.query(
        'SELECT * FROM events WHERE id = ? AND user_id = ?',
        [eventId, userId]
      )

      if (rows.length === 0) {
        return res.status(404).json({ message: 'Event not found' })
      }

      event = rows[0]
    }

    const calendarEvent = await createCalendarEvent(userId, {
      title: event.title,
      description: event.description || '',
      start_time: new Date(event.start_time).toISOString(),
      end_time: new Date(event.end_time).toISOString()
    })

    res.json({
      message: 'Event added to Google Calendar',
      calendarEventId: calendarEvent.id,
      calendarEventLink: calendarEvent.htmlLink
    })

  } catch (err) {
    if (err.message === 'Google account not connected') {
      return res.status(403).json({
        message: 'Please sign in with Google to add events to your calendar'
      })
    }
    res.status(500).json({ message: err.message })
  }
}