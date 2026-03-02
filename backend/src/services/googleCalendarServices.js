const { google } = require('googleapis')
const db = require('../config/db')

async function createCalendarEvent(userId, eventData) {
  const [tokens] = await db.query(
    'SELECT * FROM oauth_tokens WHERE user_id = ?',
    [userId]
  )

  if (tokens.length === 0) {
    throw new Error('Google account not connected')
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

  const response = await calendar.events.insert({
    calendarId: 'primary',
    resource: event
  })

  return response.data
}

module.exports = { createCalendarEvent }