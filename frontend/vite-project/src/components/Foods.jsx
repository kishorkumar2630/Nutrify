import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import './Foods.css'

const API_BASE = 'https://nutrify-2zs1.onrender.com'

const DIET_FILTERS = ['All', 'Vegetarian', 'Non-Vegetarian']

function getTodayDMYYYY() {
  const d = new Date()
  return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()
}

function getStoredSession() {
  const token = localStorage.getItem('nutrify_token')
  if (!token) return { token: null, user: null }

  const rawUser = localStorage.getItem('nutrify_user')
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser)
      if (parsed && parsed.id) return { token, user: parsed }
    } catch {
      // Fallback to JWT decode
    }
  }

  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(base64))
    return {
      token,
      user: { id: decoded.id, email: decoded.email, role: decoded.role },
    }
  } catch {
    return { token, user: null }
  }
}

function formatScaledValue(value, multiplier) {
  const num = Number(value)
  if (Number.isNaN(num)) return 0
  const scaled = num * multiplier
  return Math.round(scaled * 10) / 10
}

function Foods() {
  const navigate = useNavigate()
  const [{ token, user }] = useState(getStoredSession)

  const [foods, setFoods] = useState([])
  const [loading, setLoading] = useState(Boolean(token))
  const [fetchError, setFetchError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [dietFilter, setDietFilter] = useState('All')

  const [selectedFood, setSelectedFood] = useState(null)
  const [quantity, setQuantity] = useState('1')
  const [trackDate, setTrackDate] = useState(getTodayDMYYYY)
  const [trackSubmitting, setTrackSubmitting] = useState(false)
  const [trackStatus, setTrackStatus] = useState({ type: '', text: '' })

  const dialogRef = useRef(null)
  const hasMountedRef = useRef(false)

  const handleAuthFailure = useCallback(
    (err) => {
      if (err.response?.status === 401) {
        localStorage.removeItem('nutrify_token')
        localStorage.removeItem('nutrify_user')
        navigate('/login')
        return true
      }
      return false
    },
    [navigate]
  )

  const fetchFoods = useCallback(
    async (query) => {
      if (!token) return
      setLoading(true)
      setFetchError('')

      const trimmed = query.trim()
      const url = trimmed
        ? `${API_BASE}/api/foods/foods/${encodeURIComponent(trimmed)}`
        : `${API_BASE}/api/foods/foods`

      try {
        const res = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (res.data === 'Not Found' || res.data === 'Data Not Found') {
          setFoods([])
        } else if (Array.isArray(res.data)) {
          setFoods(res.data)
        } else {
          setFoods([])
        }
      } catch (err) {
        if (handleAuthFailure(err)) return
        setFetchError(
          err.response?.data?.message ||
            (typeof err.response?.data === 'string' ? err.response.data : '') ||
            'Failed to load foods. Please try again.'
        )
      } finally {
        setLoading(false)
      }
    },
    [token, handleAuthFailure]
  )

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }

    const delay = hasMountedRef.current ? 250 : 0
    hasMountedRef.current = true

    const timer = setTimeout(() => {
      fetchFoods(searchTerm)
    }, delay)

    return () => clearTimeout(timer)
  }, [token, searchTerm, navigate, fetchFoods])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (selectedFood && !dialog.open) {
      dialog.showModal()
    } else if (!selectedFood && dialog.open) {
      dialog.close()
    }
  }, [selectedFood])

  const filteredFoods = useMemo(() => {
    if (dietFilter === 'All') return foods
    return foods.filter(
      (item) => (item.foodType || '').toLowerCase() === dietFilter.toLowerCase()
    )
  }, [foods, dietFilter])

  const openFoodDrawer = (food) => {
    setSelectedFood(food)
    setQuantity('1')
    setTrackDate(getTodayDMYYYY())
    setTrackStatus({ type: '', text: '' })
  }

  const closeFoodDrawer = () => {
    if (dialogRef.current?.open) {
      dialogRef.current.close()
    } else {
      setSelectedFood(null)
    }
  }

  const handleDialogClose = () => {
    setSelectedFood(null)
    setTrackStatus({ type: '', text: '' })
  }

  const handleDialogClick = (event) => {
    const dialog = dialogRef.current
    if (!dialog || event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    const clickedOutside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    if (clickedOutside) {
      dialog.close()
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchFoods(searchTerm)
  }

  const handleAddToTrack = async (e) => {
    e.preventDefault()
    setTrackStatus({ type: '', text: '' })

    if (!selectedFood?._id || !user?.id) {
      setTrackStatus({ type: 'error', text: 'Missing user or food details. Please re-login.' })
      return
    }

    const qtyNum = Number(quantity)
    if (Number.isNaN(qtyNum) || qtyNum < 0.1) {
      setTrackStatus({ type: 'error', text: 'Quantity must be at least 0.1.' })
      return
    }

    const trimmedDate = trackDate.trim()
    if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmedDate)) {
      setTrackStatus({ type: 'error', text: 'Enter date in D/M/YYYY format (e.g., 9/12/2026).' })
      return
    }

    setTrackSubmitting(true)
    try {
      const payload = {
        userId: user.id,
        foodId: selectedFood._id,
        date: trimmedDate,
        quantity: qtyNum,
      }

      const res = await axios.post(`${API_BASE}/api/tracks/addFoodTrack`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })

      setTrackStatus({
        type: 'success',
        text: res.data?.message || 'track added successfully',
      })
    } catch (err) {
      if (handleAuthFailure(err)) return
      setTrackStatus({
        type: 'error',
        text:
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to add food to track.',
      })
    } finally {
      setTrackSubmitting(false)
    }
  }

  if (!token) {
    return null
  }

  const qtyMultiplier = Number(quantity) > 0 ? Number(quantity) : 1

  const macroRows = selectedFood
    ? [
        { label: 'Calories', val: formatScaledValue(selectedFood.calories, qtyMultiplier), unit: 'kcal' },
        { label: 'Protein', val: formatScaledValue(selectedFood.protein, qtyMultiplier), unit: 'g' },
        { label: 'Carbs', val: formatScaledValue(selectedFood.carbs, qtyMultiplier), unit: 'g' },
        { label: 'Fats', val: formatScaledValue(selectedFood.fats, qtyMultiplier), unit: 'g' },
        { label: 'Fiber', val: formatScaledValue(selectedFood.fiber, qtyMultiplier), unit: 'g' },
        { label: 'Sugar', val: formatScaledValue(selectedFood.sugar, qtyMultiplier), unit: 'g' },
        { label: 'Saturated Fat', val: formatScaledValue(selectedFood.saturatedFat, qtyMultiplier), unit: 'g' },
        { label: 'Cholesterol', val: formatScaledValue(selectedFood.cholesterol, qtyMultiplier), unit: 'mg' },
      ]
    : []

  const microRows = selectedFood
    ? [
        { label: 'Sodium', val: formatScaledValue(selectedFood.sodium, qtyMultiplier), unit: 'mg' },
        { label: 'Potassium', val: formatScaledValue(selectedFood.potassium, qtyMultiplier), unit: 'mg' },
        { label: 'Vitamin C', val: formatScaledValue(selectedFood.vitaminC, qtyMultiplier), unit: 'mg' },
        { label: 'Calcium', val: formatScaledValue(selectedFood.calcium, qtyMultiplier), unit: 'mg' },
        { label: 'Iron', val: formatScaledValue(selectedFood.iron, qtyMultiplier), unit: 'mg' },
      ]
    : []

  return (
    <div className="foods-page">
      <main className="foods-main">
        <section className="foods-controls-bar" aria-label="Foods Database Header">
          <h1 className="foods-page-title">FOODS DATABASE</h1>
          <div className="foods-header-actions">
            {user?.role === 'admin' && (
              <button
                type="button"
                className="foods-admin-btn"
                onClick={() => navigate('/admin')}
              >
                + Add Food
              </button>
            )}
          </div>
        </section>

        <section className="foods-controls-bar" aria-label="Search and Filter Foods">
          <search className="foods-search-wrap">
            <form className="foods-search-form" onSubmit={handleSearchSubmit}>
              <label htmlFor="food-search-input" className="visually-hidden">
                Search foods by name
              </label>
              <input
                id="food-search-input"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search foods by name (e.g., Paneer, Oats, Chicken)..."
                enterKeyHint="search"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="foods-search-clear"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  CLEAR
                </button>
              )}
              <button type="submit" className="foods-search-btn">
                SEARCH
              </button>
            </form>
          </search>

          <div className="foods-filter-group" role="group" aria-label="Filter by diet type">
            {DIET_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`foods-filter-pill ${dietFilter === filter ? 'is-active' : ''}`}
                aria-pressed={dietFilter === filter}
                onClick={() => setDietFilter(filter)}
              >
                {filter.toUpperCase()}
              </button>
            ))}
          </div>
        </section>

        <section className="foods-results-section" aria-label="Food Items">
          <div className="foods-results-meta">
            <span>
              SHOWING {filteredFoods.length} {filteredFoods.length === 1 ? 'ITEM' : 'ITEMS'}
            </span>
            <span>CLICK ANY CARD FOR FULL NUTRIENTS &amp; LOGGING</span>
          </div>

          {fetchError && (
            <div className="foods-feedback is-error" role="alert">
              {fetchError}
            </div>
          )}

          {loading ? (
            <div className="foods-empty-state" role="status" aria-live="polite">
              Loading foods database...
            </div>
          ) : filteredFoods.length === 0 ? (
            <div className="foods-empty-state" role="status" aria-live="polite">
              No foods found. Try another search term or diet filter.
            </div>
          ) : (
            <div className="foods-cards-grid">
              {filteredFoods.map((food) => {
                const isVeg = (food.foodType || '').toLowerCase() === 'vegetarian'
                return (
                  <button
                    key={food._id || food.name}
                    type="button"
                    className="food-card"
                    onClick={() => openFoodDrawer(food)}
                  >
                    <div className="food-card-left">
                      <div className="food-card-badges">
                        <span className={`food-type-pill ${isVeg ? 'is-veg' : 'is-nonveg'}`}>
                          {food.foodType || 'Food'}
                        </span>
                        {food.category && (
                          <span className="food-category-pill">{food.category}</span>
                        )}
                      </div>

                      <h2 className="food-card-name">{food.name}</h2>

                      <div className="food-card-metrics">
                        <div className="food-metric">
                          <span className="metric-value">
                            {food.servingSize ?? 100} {food.servingUnit || 'g'}
                          </span>
                          <span className="metric-label">serving</span>
                        </div>
                        <div className="food-metric">
                          <span className="metric-value">{food.calories ?? 0}</span>
                          <span className="metric-label">kcal</span>
                        </div>
                        <div className="food-metric">
                          <span className="metric-value">{food.protein ?? 0}g</span>
                          <span className="metric-label">protein</span>
                        </div>
                      </div>
                    </div>

                    <div className="food-card-right">
                      {food.image ? (
                        <img
                          src={food.image}
                          alt={food.name}
                          className="food-card-img"
                          loading="lazy"
                        />
                      ) : (
                        <div className="food-card-img-fallback" aria-hidden="true">
                          NUTRIFY
                        </div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Slide-Over Animated Nutrition & Track Drawer */}
      <dialog
        ref={dialogRef}
        className="food-drawer"
        closedby="any"
        aria-labelledby="drawer-food-title"
        onClose={handleDialogClose}
        onClick={handleDialogClick}
      >
        {selectedFood && (
          <div className="drawer-inner">
            <div className="drawer-topbar">
              <span className="drawer-kicker">NUTRITION BREAKDOWN</span>
              <button
                type="button"
                className="drawer-close-btn"
                aria-label="Close nutrition drawer"
                onClick={closeFoodDrawer}
              >
                ✕
              </button>
            </div>

            <div className="drawer-hero">
              {selectedFood.image ? (
                <img
                  src={selectedFood.image}
                  alt={selectedFood.name}
                  className="drawer-food-img"
                />
              ) : (
                <div className="drawer-img-fallback" aria-hidden="true">
                  NUTRIFY
                </div>
              )}

              <div className="drawer-hero-info">
                <div className="drawer-badges">
                  <span
                    className={`food-type-pill ${
                      (selectedFood.foodType || '').toLowerCase() === 'vegetarian'
                        ? 'is-veg'
                        : 'is-nonveg'
                    }`}
                  >
                    {selectedFood.foodType || 'Food'}
                  </span>
                  {selectedFood.category && (
                    <span className="food-category-pill">{selectedFood.category}</span>
                  )}
                </div>

                <h2 id="drawer-food-title" className="drawer-food-name">
                  {selectedFood.name}
                </h2>
                <p className="drawer-serving-meta">
                  Base serving: {selectedFood.servingSize ?? 100}{' '}
                  {selectedFood.servingUnit || 'g'}
                  {qtyMultiplier !== 1 && ` • Showing ×${qtyMultiplier} preview`}
                </p>
              </div>
            </div>

            <div className="drawer-section">
              <h3 className="drawer-section-title">MACROS</h3>
              <dl className="drawer-nutrient-grid">
                {macroRows.map((row) => (
                  <div key={row.label} className="drawer-nutrient-cell">
                    <dt>{row.label}</dt>
                    <dd>
                      {row.val} {row.unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="drawer-section">
              <h3 className="drawer-section-title">MINERALS &amp; VITAMINS</h3>
              <dl className="drawer-nutrient-grid">
                {microRows.map((row) => (
                  <div key={row.label} className="drawer-nutrient-cell">
                    <dt>{row.label}</dt>
                    <dd>
                      {row.val} {row.unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <form className="drawer-track-form" onSubmit={handleAddToTrack} noValidate>
              <h3 className="drawer-section-title">LOG TO DAILY TRACK</h3>

              {trackStatus.text && (
                <div
                  className={`drawer-track-status ${
                    trackStatus.type === 'success' ? 'is-success' : 'is-error'
                  }`}
                  role="status"
                  aria-live="polite"
                >
                  {trackStatus.text}
                </div>
              )}

              <div className="drawer-form-row">
                <div className="drawer-field">
                  <label htmlFor="track-quantity">Quantity (servings)</label>
                  <input
                    id="track-quantity"
                    name="quantity"
                    type="number"
                    min="0.1"
                    step="0.1"
                    inputMode="decimal"
                    required
                    value={quantity}
                    onChange={(e) => {
                      setQuantity(e.target.value)
                      if (trackStatus.text) setTrackStatus({ type: '', text: '' })
                    }}
                  />
                </div>

                <div className="drawer-field">
                  <label htmlFor="track-date">Date (D/M/YYYY)</label>
                  <input
                    id="track-date"
                    name="date"
                    type="text"
                    required
                    value={trackDate}
                    onChange={(e) => {
                      setTrackDate(e.target.value)
                      if (trackStatus.text) setTrackStatus({ type: '', text: '' })
                    }}
                    placeholder="9/12/2026"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="drawer-submit-btn"
                disabled={trackSubmitting}
              >
                {trackSubmitting ? 'ADDING TO TRACK...' : 'ADD TO TRACK'}
              </button>
            </form>
          </div>
        )}
      </dialog>
    </div>
  )
}

export default Foods
