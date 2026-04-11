const express = require('express')
const router = express.Router()
const adminController = require('../controllers/adminController')
const authenticateAdmin = require('../middleware/adminMiddleware')

// All routes require admin auth
router.use(authenticateAdmin)

// Stats
router.get('/stats', adminController.getStats)

// Recent activity
router.get('/activity', adminController.getRecentActivity)

// Users
router.get('/users', adminController.getAllUsers)
router.put('/users/:id/role', adminController.updateUserRole)
router.delete('/users/:id', adminController.deleteUser)

// User Events
router.get('/events', adminController.getAllEvents)
router.delete('/events/:id', adminController.deleteEvent)

// System Events
router.get('/system-events', adminController.getSystemEvents)
router.post('/system-events', adminController.createSystemEvent)
router.put('/system-events/:id', adminController.updateSystemEvent)
router.delete('/system-events/:id', adminController.deleteSystemEvent)

// Audit Logs
router.get('/audit-logs', adminController.getAuditLogs)

// Sync Logs
router.get('/sync-logs', adminController.getSyncLogs)

// OAuth Tokens
router.get('/oauth-tokens', adminController.getOAuthTokens)

module.exports = router
