const { google } = require('googleapis')
const db = require('../config/db')

async function writeSyncLog({ userId, eventId, action, status, message }) {
  try {
    await db.query(
      `INSERT INTO sync_logs (user_id, event_id, action, status, message) VALUES (?, ?, ?, ?, ?)`,
      [userId, eventId, action, status, message]
    )
  } catch (e) {
    console.error('Failed to write sync log:', e.message)
  }
}

async function createCalendarEvent(userId, eventData, eventId) {
  const [tokens] = await db.query(
    'SELECT * FROM oauth_tokens WHERE user_id = ?',
    [userId]
  )

  if (tokens.length === 0) {
    const err = new Error('Google account not connected')
    err.code = 'GOOGLE_NOT_CONNECTED'
    throw err
  }

  const tokenData = tokens[0]

  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  )

  oauth2Client.setCredentials({
    access_token: tokenData.access_token,
    refresh_token: tokenData.refresh_token
  })

  const calendar = google.calendar({
    version: 'v3',
    auth: oauth2Client
  })

  const event = {
    summary: eventData.title,
    description: eventData.description,
    start: {
      dateTime: eventData.start_time,
      timeZone: 'Asia/Kolkata'
    },
    end: {
      dateTime: eventData.end_time,
      timeZone: 'Asia/Kolkata'
    }
  }

  try {
    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event
    })

    // Write sync log - SUCCESS
    if (eventId) {
      await writeSyncLog({
        userId,
        eventId,
        action: 'CREATE',
        status: 'SUCCESS',
        message: `Event "${eventData.title}" synced to Google Calendar. Calendar ID: ${response.data.id}`
      })

      // Update event status to SYNCED
      await db.query(
        `UPDATE events SET status = 'SYNCED', google_event_id = ? WHERE id = ?`,
        [response.data.id, eventId]
      )
    }

    return response.data
  } catch (err) {
    // Write sync log - FAILED
    if (eventId) {
      await writeSyncLog({
        userId,
        eventId,
        action: 'CREATE',
        status: 'FAILED',
        message: err.message
      })

      // Update event status to FAILED
      await db.query(
        `UPDATE events SET status = 'FAILED' WHERE id = ?`,
        [eventId]
      )
    }
    throw err
  }
}

module.exports = { createCalendarEvent }