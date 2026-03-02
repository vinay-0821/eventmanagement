import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import api from '../services/api'

function Signup() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const handleSignup = async (e) => {
    e.preventDefault()
    setError('')

    if (name.trim().length < 2) {
      return setError('Name must be at least 2 characters')
    }

    if (!validateEmail(email)) {
      return setError('Invalid email format')
    }

    // OPTIONAL: Restrict only Gmail
    // if (!email.endsWith('@gmail.com')) {
    //   return setError('Only Gmail accounts allowed')
    // }

    if (password.length < 6) {
      return setError('Password must be at least 6 characters')
    }

    try {
      await api.post('/auth/register', { name, email, password })
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed')
    }
  }

  const handleGoogleSignup = () => {
    window.location.href = 'http://localhost:5000/api/auth/google'
  }

  return (
    <div>
      <h2>Sign Up</h2>

      {error && <p>{error}</p>}

      <form onSubmit={handleSignup}>
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
        >
          {showPassword ? 'Hide Password' : 'Show Password'}
        </button>

        <button type="submit">Create Account</button>
      </form>

      <button onClick={handleGoogleSignup}>
        Sign Up with Google
      </button>

      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </div>
  )
}

export default Signup