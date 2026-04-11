import { useEffect, useState, useCallback } from 'react'
import api from '../services/api'
import CreateEvent from '../components/CreateEvent'
import { Link } from 'react-router-dom'
import './Dashboard.css'

const BACKEND_URL = 'http://localhost:5001'

function GoogleConnectModal({ onClose }) {
  const handleConnect = () => {
    window.open(`${BACKEND_URL}/api/auth/google`, '_blank', 'width=600,height=700')
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-icon">🔗</div>
        <h3 className="modal-title">Connect Google Account</h3>
        <p className="modal-desc">
          To add events to Google Calendar, you need to connect your Google account first.
          Click below to sign in with Google and grant calendar access.
        </p>
        <div className="modal-actions">
          <button className="btn-google-connect" onClick={handleConnect}>
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" width={18} />
            Sign in with Google
          </button>
          <button className="btn-modal-cancel" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const [token, setToken] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const tokenFromUrl = params.get('token')
    if (tokenFromUrl) {
      localStorage.setItem('token', tokenFromUrl)
      window.history.replaceState({}, document.title, '/')
      return tokenFromUrl
    }
    return localStorage.getItem('token')
  })

  const [calendarLoading, setCalendarLoading] = useState(null)
  const [calendarSuccess, setCalendarSuccess] = useState(null)
  const [showGoogleModal, setShowGoogleModal] = useState(false)

  const [systemEvents, setSystemEvents] = useState([])
  const [myEvents, setMyEvents] = useState([])
  const [error, setError] = useState('')
  const [editingEvent, setEditingEvent] = useState(null)
  const [editForm, setEditForm] = useState({ title: '', description: '', start_time: '', end_time: '' })
  const [deleteConfirmId, setDeleteConfirmId] = useState(null)

  // Defined outside useEffect so it's accessible everywhere
  const loadEvents = useCallback(async () => {
    let isMounted = true
    try {
      const sysRes = await api.get('/system-events')
      if (isMounted) setSystemEvents(sysRes.data)

      if (token) {
        const myRes = await api.get('/events')
        if (isMounted) setMyEvents(myRes.data)
      } else {
        if (isMounted) setMyEvents([])
      }
    } catch (err) {
      if (isMounted) {
        setError(err.response?.data?.message || 'Failed to load events')
      }
    }
    return () => { isMounted = false }
  }, [token])

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const sysRes = await api.get('/system-events')
        if (!ignore) setSystemEvents(sysRes.data)

        if (token) {
          const myRes = await api.get('/events')
          if (!ignore) setMyEvents(myRes.data)
        } else {
          if (!ignore) setMyEvents([])
        }

      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load events')
        }
      }
    }

    load()

    return () => {
      ignore = true
    }

  }, [token])

  const handleLogout = () => {
    localStorage.removeItem('token')
    setToken(null)
  }

  const formatTime = (time) => {
    if (!time) return ''
    return new Date(time).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  const startEdit = (event) => {
    setEditingEvent(event.id)
    setEditForm({
      title: event.title,
      description: event.description || '',
      start_time: event.start_time?.slice(0, 16) || '',
      end_time: event.end_time?.slice(0, 16) || ''
    })
  }

  const cancelEdit = () => {
    setEditingEvent(null)
    setEditForm({ title: '', description: '', start_time: '', end_time: '' })
  }

  const handleEditSubmit = async (eventId) => {
    if (!editForm.title || !editForm.start_time || !editForm.end_time) return
    try {
      await api.put(`/events/${eventId}`, {
        title: editForm.title,
        description: editForm.description,
        start_time: editForm.start_time,
        end_time: editForm.end_time
      })
      setEditingEvent(null)
      loadEvents()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update event')
    }
  }

  const handleDelete = async (eventId) => {
    try {
      await api.delete(`/events/${eventId}`)
      setDeleteConfirmId(null)
      loadEvents()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete event')
    }
  }

  const handleAddToCalendar = async (eventId, type) => {
    setCalendarLoading(eventId)
    setCalendarSuccess(null)

    try {
      const res = await api.post(`/events/${eventId}/add-to-calendar`, {
        type   // 👈 PASS TYPE
      })

      setCalendarSuccess(eventId)

      if (res.data.calendarEventLink) {
        window.open(res.data.calendarEventLink, '_blank')
      }

    } catch (err) {
      const data = err.response?.data
      if (data?.google_not_connected) {
        setShowGoogleModal(true)
      } else {
        const msg = data?.message || 'Failed to add to calendar'
        setError(msg)
      }
    } finally {
      setCalendarLoading(null)
    }
  }

  return (
    <div className="dashboard-page">
      {showGoogleModal && <GoogleConnectModal onClose={() => setShowGoogleModal(false)} />}
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <span className="nav-logo">📅</span>
          <span className="nav-title">EventDashboard</span>
        </div>
        <div className="nav-actions">
          {token ? (
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
          ) : (
            <div className="nav-auth-links">
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/signup" className="nav-signup-btn">Sign Up</Link>
            </div>
          )}
        </div>
      </nav>

      <main className="dashboard-main">
        {error && <div className="dashboard-error">{error}</div>}

        <section className="events-section">
          <div className="section-header">
            <h2 className="section-title">
              <span className="section-icon">🌐</span> System Events
            </h2>
            <span className="event-count">{systemEvents.length} events</span>
          </div>

          {systemEvents.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">📭</span>
              <p>No system events available</p>
            </div>
          ) : (
            <div className="events-grid">
              {systemEvents.map(event => (
                <div className="event-card system-event" key={event.id}>
                  <div className="event-card-header">
                    <h4 className="event-title">{event.title}</h4>
                    <span className="event-badge system">System</span>
                  </div>
                  {event.description && (
                    <p className="event-description">{event.description}</p>
                  )}
                  <div className="event-time">
                    <span className="time-icon">🕐</span>
                    {formatTime(event.start_time)}
                    {event.end_time && <> → {formatTime(event.end_time)}</>}
                  </div>
                  {token && (
                    <div className="card-actions">
                      <button
                        className="calendar-btn"
                        onClick={() => handleAddToCalendar(event.id, 'SYSTEM')}
                        disabled={calendarLoading === event.id}
                      >
                        {calendarLoading === event.id ? '⏳ Adding...' : '📅 Add to Calendar'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {token && (
          <>
            <section className="events-section">
              <div className="section-header">
                <h2 className="section-title">
                  <span className="section-icon">📌</span> My Events
                </h2>
                <span className="event-count">{myEvents.length} events</span>
              </div>

              {myEvents.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">✨</span>
                  <p>No events created yet. Create your first one below!</p>
                </div>
              ) : (
                <div className="events-grid">
                  {myEvents.map(event => (
                    <div className="event-card my-event" key={event.id}>
                      {editingEvent === event.id ? (
                        <div className="edit-form">
                          <input
                            className="edit-input"
                            type="text"
                            placeholder="Title"
                            value={editForm.title}
                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          />
                          <input
                            className="edit-input"
                            type="text"
                            placeholder="Description"
                            value={editForm.description}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                          />
                          <div className="edit-time-row">
                            <input
                              className="edit-input"
                              type="datetime-local"
                              value={editForm.start_time}
                              onChange={(e) => setEditForm({ ...editForm, start_time: e.target.value })}
                            />
                            <input
                              className="edit-input"
                              type="datetime-local"
                              value={editForm.end_time}
                              onChange={(e) => setEditForm({ ...editForm, end_time: e.target.value })}
                            />
                          </div>
                          <div className="edit-actions">
                            <button className="save-btn" onClick={() => handleEditSubmit(event.id)}>✓ Save</button>
                            <button className="cancel-btn" onClick={cancelEdit}>✕ Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="event-card-header">
                            <h4 className="event-title">{event.title}</h4>
                            <span className="event-badge mine">Mine</span>
                          </div>
                          {event.description && (
                            <p className="event-description">{event.description}</p>
                          )}
                          <div className="event-time">
                            <span className="time-icon">🕐</span>
                            {formatTime(event.start_time)}
                            {event.end_time && <> → {formatTime(event.end_time)}</>}
                          </div>

                          {deleteConfirmId === event.id ? (
                            <div className="delete-confirm">
                              <p>Delete this event?</p>
                              <div className="delete-confirm-actions">
                                <button className="confirm-delete-btn" onClick={() => handleDelete(event.id)}>Yes, Delete</button>
                                <button className="cancel-btn" onClick={() => setDeleteConfirmId(null)}>Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <div className="card-actions">
                              <button className="edit-btn" onClick={() => startEdit(event)}>✏️ Edit</button>
                              <button className="delete-btn" onClick={() => setDeleteConfirmId(event.id)}>🗑️ Delete</button>
                              <button
                                className="calendar-btn"
                                onClick={() => handleAddToCalendar(event.id, 'USER')}
                                disabled={calendarLoading === event.id}
                              >
                                {calendarLoading === event.id
                                  ? '⏳ Adding...'
                                  : calendarSuccess === event.id
                                  ? '✅ Added!'
                                  : '📅 Add to Calendar'}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="create-section">
              <div className="section-header">
                <h2 className="section-title">
                  <span className="section-icon">➕</span> Create Event
                </h2>
              </div>
              <div className="create-event-wrapper">
                <CreateEvent onEventCreated={loadEvents} />
              </div>
            </section>
          </>
        )}

        {!token && (
          <div className="guest-cta">
            <span className="cta-icon">🔐</span>
            <h3>Want to create and manage your own events?</h3>
            <p>Sign in to unlock full access.</p>
            <div className="cta-buttons">
              <Link to="/login" className="cta-btn-outline">Login</Link>
              <Link to="/signup" className="cta-btn-fill">Sign Up Free</Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default Dashboard