import { useState } from 'react'
import api from '../services/api'
import './CreateEvent.css'

function CreateEvent({ onEventCreated }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!title || !startTime || !endTime) {
      return setError('Title, start time and end time are required')
    }

    if (new Date(endTime) <= new Date(startTime)) {
      return setError('End time must be after start time')
    }

    try {
      await api.post('/events', {
        title,
        description,
        location,
        start_time: startTime,
        end_time: endTime
      })

      setTitle('')
      setDescription('')
      setLocation('')
      setStartTime('')
      setEndTime('')
      setSuccess('Event created successfully!')

      setTimeout(() => setSuccess(''), 3000)

      if (onEventCreated) onEventCreated()

    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create event')
    }
  }

  return (
    <form className="create-event-form" onSubmit={handleSubmit}>
      {error && <p className="ce-error">{error}</p>}
      {success && <p className="ce-success">{success}</p>}

      <div className="ce-row">
        <div className="ce-field">
          <label>Title <span className="required">*</span></label>
          <input
            type="text"
            placeholder="Event title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="ce-field">
          <label>Description</label>
          <input
            type="text"
            placeholder="Optional description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>

      <div className="ce-row">
        <div className="ce-field">
          <label>Location</label>
          <input
            type="text"
            placeholder="e.g. Room 101, Zoom, Central Park"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div className="ce-field">
          {/* empty column to keep grid balanced */}
        </div>
      </div>

      <div className="ce-row">
        <div className="ce-field">
          <label>Start Time <span className="required">*</span></label>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
        </div>

        <div className="ce-field">
          <label>End Time <span className="required">*</span></label>
          <input
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
        </div>
      </div>

      <button type="submit" className="ce-submit-btn">
        ➕ Create Event
      </button>
    </form>
  )
}

export default CreateEvent