import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import './Register.css'

const INITIAL_VALUES = {
  name: '',
  age: '',
  email: '',
  password: '',
  height: '',
  weight: '',
}

function validateField(field, value) {
  const trimmed = typeof value === 'string' ? value.trim() : value

  switch (field) {
    case 'name':
      if (!trimmed) return 'Name is required.'
      if (trimmed.length < 3) return 'Name must be at least 3 characters.'
      return ''
    case 'age': {
      if (value === '' || value === null) return 'Age is required.'
      const num = Number(value)
      if (Number.isNaN(num) || num < 16) return 'Age must be at least 16.'
      return ''
    }
    case 'email':
      if (!trimmed) return 'Email is required.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return 'Enter a valid email address (e.g., you@example.com).'
      }
      return ''
    case 'password':
      if (!value) return 'Password is required.'
      if (value.length < 8) return 'Password must be at least 8 characters.'
      return ''
    case 'height': {
      if (value === '' || value === null) return 'Height is required.'
      const num = Number(value)
      if (Number.isNaN(num) || num <= 0) return 'Enter a valid height.'
      return ''
    }
    case 'weight': {
      if (value === '' || value === null) return 'Weight is required.'
      const num = Number(value)
      if (Number.isNaN(num) || num <= 0) return 'Enter a valid weight.'
      return ''
    }
    default:
      return ''
  }
}

function Register() {
  const [formData, setFormData] = useState(INITIAL_VALUES)
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState({ type: '', text: '' })

  const inputRefs = useRef({})

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))

    if (statusMessage.text) {
      setStatusMessage({ type: '', text: '' })
    }

    if (touched[name]) {
      const nextError = validateField(name, value)
      setErrors((prev) => ({ ...prev, [name]: nextError }))
    }
  }

  const handleBlur = (e) => {
    const { name, value } = e.target
    setTouched((prev) => ({ ...prev, [name]: true }))
    const fieldError = validateField(name, value)
    setErrors((prev) => ({ ...prev, [name]: fieldError }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatusMessage({ type: '', text: '' })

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
      const payload = {
        name: formData.name.trim(),
        age: Number(formData.age),
        email: formData.email.trim(),
        password: formData.password,
        height: Number(formData.height),
        weight: Number(formData.weight),
      }

      const res = await axios.post('https://nutrify-2zs1.onrender.com/api/users/register', payload)
      const message = res.data?.message || 'user created successfully'

      setStatusMessage({ type: 'success', text: message })
      setFormData(INITIAL_VALUES)
      setErrors({})
      setTouched({})
      setShowPassword(false)
    } catch (err) {
      const backendMessage =
        err.response?.data?.message ||
        (typeof err.response?.data === 'string' ? err.response.data : '') ||
        'Registration failed. Please check your details and try again.'

      setStatusMessage({ type: 'error', text: backendMessage })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section id="register" className="register-section" aria-labelledby="register-heading">
      <div className="register-grid">
        <div className="register-intro">
          <span className="register-kicker">05 / CREATE PROFILE</span>
          <h2 id="register-heading" className="register-heading">
            JOIN NUTRIFY
          </h2>
          <p className="register-copy">
            Set up your profile with your baseline metrics to start logging daily meals, calories,
            and essential nutrients.
          </p>

          <ul className="register-spec-list">
            <li>
              <span className="spec-key">ACCOUNT ROLE</span>
              <span className="spec-val">Standard Member</span>
            </li>
            <li>
              <span className="spec-key">DAILY TRACKING</span>
              <span className="spec-val">Macros, Vitamins &amp; Minerals</span>
            </li>
            <li>
              <span className="spec-key">METRICS STORED</span>
              <span className="spec-val">Age, Height &amp; Weight</span>
            </li>
          </ul>
        </div>

        <form className="register-form" onSubmit={handleSubmit} noValidate aria-labelledby="register-heading">
          {statusMessage.text && (
            <div
              className={`register-status ${
                statusMessage.type === 'success' ? 'is-success' : 'is-error'
              }`}
              role="status"
              aria-live="polite"
            >
              <span className="status-tag">
                {statusMessage.type === 'success' ? 'SUCCESS' : 'ERROR'}
              </span>
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="form-row-two">
            <div className="form-field">
              <div className="field-label-row">
                <label htmlFor="reg-name">
                  Full Name <span aria-hidden="true">*</span>
                </label>
                <span id="reg-name-hint" className="field-hint">
                  Min 3 characters
                </span>
              </div>
              <input
                ref={(el) => {
                  inputRefs.current.name = el
                }}
                id="reg-name"
                name="name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                required
                minLength={3}
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'reg-name-hint reg-name-error' : 'reg-name-hint'}
                placeholder="Aarav Sharma"
              />
              {errors.name && (
                <p id="reg-name-error" className="field-error">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="form-field">
              <div className="field-label-row">
                <label htmlFor="reg-age">
                  Age <span aria-hidden="true">*</span>
                </label>
                <span id="reg-age-hint" className="field-hint">
                  16+ years
                </span>
              </div>
              <input
                ref={(el) => {
                  inputRefs.current.age = el
                }}
                id="reg-age"
                name="age"
                type="number"
                inputMode="numeric"
                enterKeyHint="next"
                required
                min={16}
                value={formData.age}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.age)}
                aria-describedby={errors.age ? 'reg-age-hint reg-age-error' : 'reg-age-hint'}
                placeholder="24"
              />
              {errors.age && (
                <p id="reg-age-error" className="field-error">
                  {errors.age}
                </p>
              )}
            </div>
          </div>

          <div className="form-field">
            <div className="field-label-row">
              <label htmlFor="reg-email">
                Email Address <span aria-hidden="true">*</span>
              </label>
              <span id="reg-email-hint" className="field-hint">
                you@example.com
              </span>
            </div>
            <input
              ref={(el) => {
                inputRefs.current.email = el
              }}
              id="reg-email"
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
              aria-describedby={errors.email ? 'reg-email-hint reg-email-error' : 'reg-email-hint'}
              placeholder="you@example.com"
            />
            {errors.email && (
              <p id="reg-email-error" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <div className="field-label-row">
              <label htmlFor="reg-password">
                Password <span aria-hidden="true">*</span>
              </label>
              <span id="reg-password-hint" className="field-hint">
                Min 8 characters
              </span>
            </div>
            <div className="password-wrap">
              <input
                ref={(el) => {
                  inputRefs.current.password = el
                }}
                id="reg-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                enterKeyHint="next"
                required
                minLength={8}
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? 'reg-password-hint reg-password-error' : 'reg-password-hint'
                }
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            {errors.password && (
              <p id="reg-password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="form-row-two">
            <div className="form-field">
              <div className="field-label-row">
                <label htmlFor="reg-height">
                  Height <span aria-hidden="true">*</span>
                </label>
                <span id="reg-height-hint" className="field-hint">
                  in cm
                </span>
              </div>
              <input
                ref={(el) => {
                  inputRefs.current.height = el
                }}
                id="reg-height"
                name="height"
                type="number"
                inputMode="decimal"
                step="any"
                enterKeyHint="next"
                required
                value={formData.height}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.height)}
                aria-describedby={
                  errors.height ? 'reg-height-hint reg-height-error' : 'reg-height-hint'
                }
                placeholder="175"
              />
              {errors.height && (
                <p id="reg-height-error" className="field-error">
                  {errors.height}
                </p>
              )}
            </div>

            <div className="form-field">
              <div className="field-label-row">
                <label htmlFor="reg-weight">
                  Weight <span aria-hidden="true">*</span>
                </label>
                <span id="reg-weight-hint" className="field-hint">
                  in kg
                </span>
              </div>
              <input
                ref={(el) => {
                  inputRefs.current.weight = el
                }}
                id="reg-weight"
                name="weight"
                type="number"
                inputMode="decimal"
                step="any"
                enterKeyHint="done"
                required
                value={formData.weight}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(errors.weight)}
                aria-describedby={
                  errors.weight ? 'reg-weight-hint reg-weight-error' : 'reg-weight-hint'
                }
                placeholder="68"
              />
              {errors.weight && (
                <p id="reg-weight-error" className="field-error">
                  {errors.weight}
                </p>
              )}
            </div>
          </div>

          <button type="submit" className="register-submit" disabled={isSubmitting}>
            {isSubmitting ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}
          </button>

          <p className="field-hint" style={{ margin: 0 }}>
            Already have an account?{' '}
            <Link to="/login" className="auth-alt-link">
              Login →
            </Link>
          </p>
        </form>
      </div>
    </section>
  )
}

export default Register
