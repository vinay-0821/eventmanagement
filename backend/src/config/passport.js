const passport = require('passport')
const GoogleStrategy = require('passport-google-oauth20').Strategy
const db = require('./db')
const generateToken = require('../utils/generateToken')

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL
    },
    async (accessToken, refreshToken, params, profile, done) => {
      try {
        const email = profile.emails[0].value
        const googleId = profile.id
        const name = profile.displayName

        const [users] = await db.query(
          'SELECT * FROM users WHERE email = ?',
          [email]
        )

        let userId

        if (users.length === 0) {
          // Create new user
          const [result] = await db.query(
            `INSERT INTO users (name, email, google_id, password_hash)
             VALUES (?, ?, ?, ?)`,
            [name, email, googleId, 'OAUTH_USER']
          )

          userId = result.insertId
        } else {
          userId = users[0].id

          if (!users[0].google_id) {
            await db.query(
              'UPDATE users SET google_id = ? WHERE id = ?',
              [googleId, userId]
            )
          }
        }

        // Insert or update oauth tokens
        await db.query(
          `INSERT INTO oauth_tokens 
           (user_id, access_token, refresh_token, expiry_date)
           VALUES (?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             access_token = VALUES(access_token),
             refresh_token = VALUES(refresh_token),
             expiry_date = VALUES(expiry_date)`,
          [
            userId,
            accessToken,
            refreshToken || null,
            params.expires_in
              ? Date.now() + params.expires_in * 1000
              : null
          ]
        )

        const token = generateToken({ id: userId, email })

        done(null, { token })

      } catch (err) {
        done(err, null)
      }
    }
  )
)

module.exports = passport