const db = require('../config/db')

/* ============ DASHBOARD STATS ============ */
exports.getStats = async (req, res) => {
  try {
    const [[{ totalUsers }]] = await db.query('SELECT COUNT(*) AS totalUsers FROM users')
    const [[{ totalEvents }]] = await db.query('SELECT COUNT(*) AS totalEvents FROM events')
    const [[{ totalSystemEvents }]] = await db.query('SELECT COUNT(*) AS totalSystemEvents FROM system_events')
    const [[{ pendingEvents }]] = await db.query("SELECT COUNT(*) AS pendingEvents FROM events WHERE status = 'PENDING'")
    const [[{ syncedEvents }]] = await db.query("SELECT COUNT(*) AS syncedEvents FROM events WHERE status = 'SYNCED'")
    const [[{ failedEvents }]] = await db.query("SELECT COUNT(*) AS failedEvents FROM events WHERE status = 'FAILED'")
    const [[{ totalSyncLogs }]] = await db.query('SELECT COUNT(*) AS totalSyncLogs FROM sync_logs')
    const [[{ failedSyncs }]] = await db.query("SELECT COUNT(*) AS failedSyncs FROM sync_logs WHERE status = 'FAILED'")
    const [[{ totalAuditLogs }]] = await db.query('SELECT COUNT(*) AS totalAuditLogs FROM audit_logs')
    const [[{ adminUsers }]] = await db.query("SELECT COUNT(*) AS adminUsers FROM users WHERE role = 'ADMIN'")

    res.json({
      totalUsers,
      adminUsers,
      totalEvents,
      totalSystemEvents,
      pendingEvents,
      syncedEvents,
      failedEvents,
      totalSyncLogs,
      failedSyncs,
      totalAuditLogs
    })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ ALL USERS ============ */
exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT id, name, email, role, google_id, created_at FROM users ORDER BY created_at DESC`
    )
    res.json(users)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ UPDATE USER ROLE ============ */
exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params
    const { role } = req.body

    if (!['USER', 'ADMIN'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    // Prevent admin from demoting themselves
    if (parseInt(id) === req.user.id && role === 'USER') {
      return res.status(400).json({ message: 'Cannot demote yourself' })
    }

    await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id])
    res.json({ message: 'User role updated' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ DELETE USER ============ */
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params

    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete yourself' })
    }

    await db.query('DELETE FROM users WHERE id = ?', [id])
    res.json({ message: 'User deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ ALL EVENTS ============ */
exports.getAllEvents = async (req, res) => {
  try {
    const [events] = await db.query(
      `SELECT e.*, u.name AS user_name, u.email AS user_email 
       FROM events e 
       JOIN users u ON e.user_id = u.id 
       ORDER BY e.created_at DESC`
    )
    res.json(events)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ DELETE EVENT (ADMIN) ============ */
exports.deleteEvent = async (req, res) => {
  try {
    const { id } = req.params
    await db.query('DELETE FROM events WHERE id = ?', [id])
    res.json({ message: 'Event deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ SYSTEM EVENTS CRUD ============ */
exports.getSystemEvents = async (req, res) => {
  try {
    const [events] = await db.query('SELECT * FROM system_events ORDER BY start_time DESC')
    res.json(events)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.createSystemEvent = async (req, res) => {
  try {
    const { title, description, start_time, end_time, location } = req.body
    if (!title || !start_time || !end_time) {
      return res.status(400).json({ message: 'Missing required fields' })
    }
    const [result] = await db.query(
      'INSERT INTO system_events (title, description, start_time, end_time, location) VALUES (?, ?, ?, ?, ?)',
      [title, description, start_time, end_time, location || null]
    )
    res.status(201).json({ message: 'System event created', id: result.insertId })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.updateSystemEvent = async (req, res) => {
  try {
    const { id } = req.params
    const { title, description, start_time, end_time, location } = req.body
    await db.query(
      'UPDATE system_events SET title=?, description=?, start_time=?, end_time=?, location=? WHERE id=?',
      [title, description, start_time, end_time, location, id]
    )
    res.json({ message: 'System event updated' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.deleteSystemEvent = async (req, res) => {
  try {
    const { id } = req.params
    await db.query('DELETE FROM system_events WHERE id=?', [id])
    res.json({ message: 'System event deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ SYNC LOGS ============ */
exports.getSyncLogs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100
    const [logs] = await db.query(
      `SELECT sl.*, u.name AS user_name, e.title AS event_title 
       FROM sync_logs sl 
       JOIN users u ON sl.user_id = u.id 
       JOIN events e ON sl.event_id = e.id 
       ORDER BY sl.created_at DESC LIMIT ?`,
      [limit]
    )
    res.json(logs)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ AUDIT LOGS ============ */
exports.getAuditLogs = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100
    const [logs] = await db.query(
      `SELECT al.*, u.name AS user_name 
       FROM audit_logs al 
       LEFT JOIN users u ON al.user_id = u.id 
       ORDER BY al.created_at DESC LIMIT ?`,
      [limit]
    )
    res.json(logs)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ OAUTH TOKENS ============ */
exports.getOAuthTokens = async (req, res) => {
  try {
    const [tokens] = await db.query(
      `SELECT ot.id, ot.user_id, u.name, u.email,
              CASE WHEN ot.access_token IS NOT NULL THEN true ELSE false END AS has_access_token,
              CASE WHEN ot.refresh_token IS NOT NULL THEN true ELSE false END AS has_refresh_token,
              ot.expiry_date
       FROM oauth_tokens ot
       JOIN users u ON ot.user_id = u.id`
    )
    res.json(tokens)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

/* ============ RECENT ACTIVITY FEED ============ */
exports.getRecentActivity = async (req, res) => {
  try {
    const [events] = await db.query(
      `SELECT 'event_created' AS type, e.title AS description, u.name AS actor, e.created_at AS ts
       FROM events e JOIN users u ON e.user_id = u.id
       ORDER BY e.created_at DESC LIMIT 5`
    )
    const [auditLogs] = await db.query(
      `SELECT 'audit' AS type, al.action AS description, COALESCE(u.name, 'System') AS actor, al.created_at AS ts, al.status
       FROM audit_logs al LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC LIMIT 10`
    )
    const combined = [...events, ...auditLogs]
      .sort((a, b) => new Date(b.ts) - new Date(a.ts))
      .slice(0, 15)

    res.json(combined)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
