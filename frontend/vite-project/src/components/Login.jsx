import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import './Login.css'

const INITIAL_VALUES = {
  email: '',
  password: '',
}

function validateField(field, value) {
  const trimmed = typeof value === 'string' ? value.trim() : value

  if (field === 'email') {
    if (!trimmed) return 'Email is required.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return 'Enter a valid email address (e.g., you@example.com).'
    }
    return ''
  }

  if (field === 'password') {
    if (!value) return 'Password is required.'
    return ''
  }

  return ''
}

function decodeJwtPayload(token) {
  const base64Url = token.split('.')[1]
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(base64))
}

function Login() {
  const [formData, setFormData] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')

  const inputRefs = useRef({})
  const navigate = useNavigate()

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))

    if (errorBanner) {
      setErrorBanner('')
    }

    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorBanner('')

    const fields = Object.keys(INITIAL_VALUES)
    const nextErrors = {}
    const nextTouched = {}

    for (const field of fields) {
      nextTouched[field] = true
      const err = validateField(field, formData[field])
      if (err) nextErrors[field] = err
    }

    setTouched(nextTouched)
    setErrors(nextErrors)

    const firstInvalid = fields.find((field) => nextErrors[field])
    if (firstInvalid) {
      inputRefs.current[firstInvalid]?.focus()
      return
    }

    setIsSubmitting(true)
    try {
      const res = await axios.post('https://nutrify-2zs1.onrender.com/api/users/login', {
        email: formData.email.trim(),
        password: formData.password,
      })

      if (res.data?.token) {
        const decoded = decodeJwtPayload(res.data.token)
        const userInfo = {
          id: decoded.id,
          email: decoded.email,
          role: decoded.role,
        }

        localStorage.setItem('nutrify_token', res.data.token)
        localStorage.setItem('nutrify_user', JSON.stringify(userInfo))
        navigate('/')
        return
      }

      const serverMsg =
        res.data?.message ||
        (typeof res.data === 'string' ? res.data : '') ||
        'Login failed. Please check your credentials.'
      setErrorBanner(serverMsg)
    } catch (err) {
      const backendMessage =
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : '') ||
        'Unable to login. Please try again.'
      setErrorBanner(backendMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="login-section" aria-labelledby="login-heading">
      <div className="login-grid">
        <div className="login-intro">
          <div>
            <span className="login-kicker">MEMBER ACCESS</span>
            <h1 id="login-heading" className="login-heading">
              SIGN IN TO NUTRIFY
            </h1>
            <p className="login-copy">
              Access your personal nutrition profile, search food macros, and review your daily
              meal history by date.
            </p>
          </div>

          <ul className="login-spec-list">
            <li>
              <span className="login-spec-key">SESSION TOKEN</span>
              <span className="login-spec-val">JWT Verified</span>
            </li>
            <li>
              <span className="login-spec-key">PROFILE DATA</span>
              <span className="login-spec-val">Email, ID &amp; Role</span>
            </li>
            <li>
              <span className="login-spec-key">TRACKER ACCESS</span>
              <span className="login-spec-val">Foods &amp; Daily Track</span>
            </li>
          </ul>
        </div>

        <form
          className="login-form"
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="login-heading"
        >
          {errorBanner && (
            <div className="login-status is-error" role="alert" aria-live="polite">
              <span className="login-status-tag">ERROR</span>
              <span>{errorBanner}</span>
            </div>
          )}

          <div className="login-field">
            <div className="login-label-row">
              <label htmlFor="login-email">
                Email Address <span aria-hidden="true">*</span>
              </label>
              <span id="login-email-hint" className="login-hint">
                you@example.com
              </span>
            </div>
            <input
              ref={(el) => {
                inputRefs.current.email = el
              }}
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              required
              value={formData.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? 'login-email-hint login-email-error' : 'login-email-hint'
              }
              placeholder="you@example.com"
            />
            {errors.email && (
              <p id="login-email-error" className="login-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="login-field">
            <div className="login-label-row">
              <label htmlFor="login-password">
                Password <span aria-hidden="true">*</span>
              </label>
              <span id="login-password-hint" className="login-hint">
                Account password
              </span>
            </div>
            <div className="login-password-wrap">
              <input
                ref={(el) => {
                  inputRefs.current.password = el
                }}
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password
                    ? 'login-password-hint login-password-error'
                    : 'login-password-hint'
                }
                placeholder="Enter your password"
              />
              <button
                type="button"
                className="login-password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="login-error">
                {errors.password}
              </p>
            )}
          </div>

          <button type="submit" className="login-submit" disabled={isSubmitting}>
            {isSubmitting ? 'SIGNING IN...' : 'LOGIN'}
          </button>

          <p className="login-hint" style={{ margin: 0 }}>
            New to Nutrify?{' '}
            <Link to="/register" className="login-alt-link">
              Register →
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

export default Login
