import { useEffect, useState } from 'react'
import api from '../services/api'
import CreateEvent from '../components/CreateEvent'
import { Link } from 'react-router-dom'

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
        // Fetch system events (public)
        const sysRes = await api.get('/system-events')
        setSystemEvents(sysRes.data)

        // Fetch user events only if logged in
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

  return (
    <div>
      <h1>Event Dashboard</h1>

      {token ? (
        <button onClick={handleLogout}>Logout</button>
      ) : (
        <div>
          <Link to="/login">Login</Link>
          <br />
          <Link to="/signup">Sign Up</Link>
        </div>
      )}

      {error && <p>{error}</p>}

      <h2>System Events</h2>
      {systemEvents.length === 0 && <p>No system events available</p>}
      {systemEvents.map(event => (
        <div key={event.id}>
          <h4>{event.title}</h4>
          <p>{event.description}</p>
          <p>{event.start_time} - {event.end_time}</p>
        </div>
      ))}

      {token && (
        <>
          <h2>My Events</h2>
          {myEvents.length === 0 && <p>No events created yet</p>}
          {myEvents.map(event => (
            <div key={event.id}>
              <h4>{event.title}</h4>
              <p>{event.description}</p>
              <p>{event.start_time} - {event.end_time}</p>
            </div>
          ))}

          <h2>Create Event</h2>
          <CreateEvent onEventCreated={() => window.location.reload()} />
        </>
      )}
    </div>
  )
}

export default Dashboard