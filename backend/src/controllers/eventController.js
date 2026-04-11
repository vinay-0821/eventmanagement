const db = require('../config/db')
const { createCalendarEvent } = require('../services/googleCalendarServices')
const auditLog = require('../utils/auditLogger')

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

    await auditLog({ userId, action: 'EVENT_CREATE', tableName: 'events', recordId: result.insertId, req, status: 'SUCCESS', message: `Created event: "${title}"` })

    res.status(201).json({
      message: 'Event created successfully',
      eventId: result.insertId
    })

  } catch (err) {
    await auditLog({ userId: req.user?.id, action: 'EVENT_CREATE', tableName: 'events', req, status: 'FAILED', message: err.message })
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

    const [existing] = await db.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [eventId, userId]
    )

    if (existing.length === 0) {
      await auditLog({ userId, action: 'EVENT_UPDATE', tableName: 'events', recordId: eventId, req, status: 'FAILED', message: 'Unauthorized or event not found' })
      return res.status(403).json({ message: 'Unauthorized or event not found' })
    }

    await db.query(
      `UPDATE events 
       SET title = ?, description = ?, start_time = ?, end_time = ?, status = 'PENDING'
       WHERE id = ?`,
      [title, description, start_time, end_time, eventId]
    )

    await auditLog({ userId, action: 'EVENT_UPDATE', tableName: 'events', recordId: eventId, req, status: 'SUCCESS', message: `Updated event: "${title}"` })

    res.json({ message: 'Event updated successfully' })

  } catch (err) {
    await auditLog({ userId: req.user?.id, action: 'EVENT_UPDATE', tableName: 'events', recordId: req.params.id, req, status: 'FAILED', message: err.message })
    res.status(500).json({ message: err.message })
  }
}

exports.deleteEvent = async (req, res) => {
  try {
    const userId = req.user.id
    const eventId = req.params.id

    const [existing] = await db.query(
      'SELECT * FROM events WHERE id = ? AND user_id = ?',
      [eventId, userId]
    )

    if (existing.length === 0) {
      await auditLog({ userId, action: 'EVENT_DELETE', tableName: 'events', recordId: eventId, req, status: 'FAILED', message: 'Unauthorized or event not found' })
      return res.status(403).json({ message: 'Unauthorized or event not found' })
    }

    const eventTitle = existing[0].title

    await db.query('DELETE FROM events WHERE id = ?', [eventId])

    await auditLog({ userId, action: 'EVENT_DELETE', tableName: 'events', recordId: eventId, req, status: 'SUCCESS', message: `Deleted event: "${eventTitle}"` })

    res.json({ message: 'Event deleted successfully' })

  } catch (err) {
    await auditLog({ userId: req.user?.id, action: 'EVENT_DELETE', tableName: 'events', recordId: req.params.id, req, status: 'FAILED', message: err.message })
    res.status(500).json({ message: err.message })
  }
}

exports.addToCalendar = async (req, res) => {
  try {
    const userId = req.user.id
    const eventId = req.params.id
    const { type } = req.body

    let event

    if (type === 'SYSTEM') {
      const [rows] = await db.query(
        'SELECT * FROM system_events WHERE id = ?',
        [eventId]
      )

      if (rows.length === 0) {
        await auditLog({ userId, action: 'CALENDAR_ADD', tableName: 'system_events', recordId: eventId, req, status: 'FAILED', message: 'System event not found' })
        return res.status(404).json({ message: 'System event not found' })
      }

      event = rows[0]

    } else {
      const [rows] = await db.query(
        'SELECT * FROM events WHERE id = ? AND user_id = ?',
        [eventId, userId]
      )

      if (rows.length === 0) {
        await auditLog({ userId, action: 'CALENDAR_ADD', tableName: 'events', recordId: eventId, req, status: 'FAILED', message: 'Event not found' })
        return res.status(404).json({ message: 'Event not found' })
      }

      event = rows[0]
    }

    const tableName = type === 'SYSTEM' ? 'system_events' : 'events'

    const calendarEvent = await createCalendarEvent(userId, {
      title: event.title,
      description: event.description || '',
      start_time: new Date(event.start_time).toISOString(),
      end_time: new Date(event.end_time).toISOString()
    }, type === 'USER' ? parseInt(eventId) : null)

    await auditLog({ userId, action: 'CALENDAR_ADD', tableName, recordId: eventId, req, status: 'SUCCESS', message: `Added event to Google Calendar: "${event.title}"` })

    res.json({
      message: 'Event added to Google Calendar',
      calendarEventId: calendarEvent.id,
      calendarEventLink: calendarEvent.htmlLink
    })

  } catch (err) {
    if (err.message === 'Google account not connected' || err.code === 'GOOGLE_NOT_CONNECTED') {
      await auditLog({ userId: req.user?.id, action: 'CALENDAR_ADD', tableName: req.body?.type === 'SYSTEM' ? 'system_events' : 'events', recordId: req.params.id, req, status: 'FAILED', message: 'Google account not connected' })
      return res.status(403).json({
        message: 'Please sign in with Google to add events to your calendar',
        google_not_connected: true
      })
    }
    await auditLog({ userId: req.user?.id, action: 'CALENDAR_ADD', tableName: req.body?.type === 'SYSTEM' ? 'system_events' : 'events', recordId: req.params.id, req, status: 'FAILED', message: err.message })
    res.status(500).json({ message: err.message })
  }
}