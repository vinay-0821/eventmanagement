const jwt = require('jsonwebtoken')

function authenticateAdmin(req, res, next) {
  const authHeader = req.headers.authorization

  if (!authHeader) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const token = authHeader.split(' ')[1]

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    
    if (decoded.role !== 'ADMIN') {
      return res.status(403).json({ message: 'Forbidden: Admin access required' })
    }

    req.user = decoded
    next()
  } catch (err) {
    res.status(403).json({ message: 'Invalid token' })
  }
}

module.exports = authenticateAdmin
