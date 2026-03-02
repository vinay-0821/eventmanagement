import { useEffect, useState } from 'react'
import api from '../services/api'
import CreateEvent from '../components/CreateEvent'
import { Link } from 'react-router-dom'
import './Dashboard.css'

function Dashboard() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tokenFromUrl = params.get('token')
    if (tokenFromUrl) {
      localStorage.setItem('token', tokenFromUrl)
      window.history.replaceState({}, document.title, '/')
    }
  }, [])

  const [systemEvents, setSystemEvents] = useState([])
  const [myEvents, setMyEvents] = useState([])
  const [error, setError] = useState('')

  const token = localStorage.getItem('token')

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const sysRes = await api.get('/system-events')
        setSystemEvents(sysRes.data)
        if (token) {
          const myRes = await api.get('/events')
          setMyEvents(myRes.data)
        }
      } catch (err) {
        console.log(err)
        setError(err.response?.data?.message || 'Failed to load events')
      }
    }
    loadEvents()
  }, [token])

  const handleLogout = () => {
    localStorage.removeItem('token')
    window.location.reload()
  }

  const formatTime = (time) => {
    if (!time) return ''
    return new Date(time).toLocaleString('en-US', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    })
  }

  return (
    <div className="dashboard-page">
      {/* Navbar */}
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <span className="nav-logo">📅</span>
          <span className="nav-title">EventSync</span>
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

      {/* Main Content */}
      <main className="dashboard-main">
        {error && <div className="dashboard-error">{error}</div>}

        {/* System Events */}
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
                    {event.end_time && <> &rarr; {formatTime(event.end_time)}</>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My Events + Create Event (logged in only) */}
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
                        {event.end_time && <> &rarr; {formatTime(event.end_time)}</>}
                      </div>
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
                <CreateEvent onEventCreated={() => window.location.reload()} />
              </div>
            </section>
          </>
        )}

        {/* CTA for guests */}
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