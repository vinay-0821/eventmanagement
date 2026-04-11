const db = require('../config/db')
const bcrypt = require('bcrypt')
const generateToken = require('../utils/generateToken')

/* ===================== REGISTER ===================== */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Check if user exists
    const [existing] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    )

    if (existing.length > 0) {
      return res.status(400).json({ message: 'User already exists' })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Insert user
    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    )

    res.status(201).json({ message: 'User registered successfully' })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ===================== LOGIN ===================== */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body

    // Find user
    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    )

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' })
    }

    const user = users[0]

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password_hash)

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' })
    }

    // Generate JWT
    const token = generateToken(user)

    res.json({ token })

  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}