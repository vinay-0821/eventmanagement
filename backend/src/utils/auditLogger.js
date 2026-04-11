const db = require('../config/db')

/**
 * Insert a row into audit_logs.
 * @param {object} params
 * @param {number|null} params.userId
 * @param {string}      params.action      e.g. 'USER_LOGIN', 'EVENT_CREATE'
 * @param {string|null} params.tableName   e.g. 'events', 'users'
 * @param {number|null} params.recordId    primary key of the affected row
 * @param {object}      params.req         Express request (for IP / user-agent)
 * @param {'SUCCESS'|'FAILED'} params.status
 * @param {string|null} params.message     optional detail / error message
 */
async function auditLog({ userId = null, action, tableName = null, recordId = null, req = {}, status = 'SUCCESS', message = null }) {
  try {
    const ip = req.ip || req.headers?.['x-forwarded-for'] || null
    const userAgent = req.headers?.['user-agent'] || null

    await db.query(
      `INSERT INTO audit_logs (user_id, action, table_name, record_id, ip_address, user_agent, status, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, action, tableName, recordId, ip, userAgent, status, message]
    )
  } catch (err) {
    // Never let audit logging crash the main request
    console.error('[AuditLog Error]', err.message)
  }
}

module.exports = auditLog
