const db = require('../config/db')
const bcrypt = require('bcrypt')
const generateToken = require('../utils/generateToken')
const auditLog = require('../utils/auditLogger')

/* ===================== REGISTER ===================== */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body

    const [existing] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    )

    if (existing.length > 0) {
      await auditLog({ action: 'USER_REGISTER', tableName: 'users', req, status: 'FAILED', message: `Email already exists: ${email}` })
      return res.status(400).json({ message: 'User already exists' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, hashedPassword]
    )

    await auditLog({ userId: result.insertId, action: 'USER_REGISTER', tableName: 'users', recordId: result.insertId, req, status: 'SUCCESS', message: `New user registered: ${email}` })

    res.status(201).json({ message: 'User registered successfully' })

  } catch (err) {
    await auditLog({ action: 'USER_REGISTER', tableName: 'users', req, status: 'FAILED', message: err.message })
    res.status(500).json({ message: err.message })
  }
}

/* ===================== LOGIN ===================== */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body

    const [users] = await db.query(
      'SELECT * FROM users WHERE email = ?',
      [email]
    )

    if (users.length === 0) {
      await auditLog({ action: 'USER_LOGIN', tableName: 'users', req, status: 'FAILED', message: `No account found for: ${email}` })
      return res.status(400).json({ message: 'Invalid credentials' })
    }

    const user = users[0]
    const isMatch = await bcrypt.compare(password, user.password_hash)

    if (!isMatch) {
      await auditLog({ userId: user.id, action: 'USER_LOGIN', tableName: 'users', recordId: user.id, req, status: 'FAILED', message: 'Wrong password' })
      return res.status(400).json({ message: 'Invalid credentials' })
    }

    const token = generateToken(user)

    await auditLog({ userId: user.id, action: 'USER_LOGIN', tableName: 'users', recordId: user.id, req, status: 'SUCCESS', message: `Login successful` })

    res.json({ token })

  } catch (err) {
    await auditLog({ action: 'USER_LOGIN', tableName: 'users', req, status: 'FAILED', message: err.message })
    res.status(500).json({ message: err.message })
  }
}
