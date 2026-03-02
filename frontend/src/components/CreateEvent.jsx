import { useState } from 'react'
import api from '../services/api'

function CreateEvent({ onEventCreated }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title || !startTime || !endTime) {
      return setError('All required fields must be filled')
    }

    try {
      await api.post('/events', {
        title,
        description,
        start_time: startTime,
        end_time: endTime
      })

      setTitle('')
      setDescription('')
      setStartTime('')
      setEndTime('')

      if (onEventCreated) {
        onEventCreated()
      }

    } catch (err) {
      setError('Failed to create event',err)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <p>{error}</p>}

      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />

      <input
        type="text"
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />

      <input
        type="datetime-local"
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
      />

      <input
        type="datetime-local"
        value={endTime}
        onChange={(e) => setEndTime(e.target.value)}
      />

      <button type="submit">Create Event</button>
    </form>
  )
}

export default CreateEvent