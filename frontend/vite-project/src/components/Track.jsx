import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import heroBowlImg from '../assets/hero-bowl.jpg'
import nutrientPlateImg from '../assets/nutrient-plate.jpg'
import footerGreensImg from '../assets/footer-greens.jpg'
import './Track.css'

const API_BASE = 'https://nutrify-2zs1.onrender.com'

function getTodayIsoDate() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isoToDMYYYY(isoDate) {
  if (!isoDate) {
    const d = new Date()
    return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear()
  }
  const [y, m, day] = isoDate.split('-').map(Number)
  const d = new Date(y, m - 1, day)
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

function roundOne(val) {
  const num = Number(val)
  if (Number.isNaN(num)) return 0
  return Math.round(num * 10) / 10
}

const SAMPLE_TRACKS = [
  {
    _id: 'sample-1',
    name: 'Avocado Greens & Edamame Bowl',
    category: 'Salad Bowl',
    foodType: 'Vegetarian',
    image: heroBowlImg,
    quantity: 1,
    calories: 390,
    protein: 16,
    carbs: 32,
    fats: 22,
    fiber: 11,
    sugar: 4,
    saturatedFat: 3.2,
    cholesterol: 0,
    sodium: 310,
    potassium: 780,
    vitaminC: 24,
    calcium: 95,
    iron: 3.4,
  },
  {
    _id: 'sample-2',
    name: 'Roasted Chickpea & Sweet Potato Plate',
    category: 'Power Plate',
    foodType: 'Vegetarian',
    image: nutrientPlateImg,
    quantity: 1.5,
    calories: 340,
    protein: 14,
    carbs: 44,
    fats: 11,
    fiber: 9,
    sugar: 7,
    saturatedFat: 1.6,
    cholesterol: 0,
    sodium: 280,
    potassium: 640,
    vitaminC: 18,
    calcium: 72,
    iron: 3.1,
  },
  {
    _id: 'sample-3',
    name: 'Crisp Spinach, Apple & Broccoli Mix',
    category: 'Snack',
    foodType: 'Vegetarian',
    image: footerGreensImg,
    quantity: 1,
    calories: 165,
    protein: 6,
    carbs: 28,
    fats: 4,
    fiber: 7,
    sugar: 13,
    saturatedFat: 0.5,
    cholesterol: 0,
    sodium: 95,
    potassium: 520,
    vitaminC: 58,
    calcium: 84,
    iron: 2.2,
  },
]

const NUTRIENT_SPECS = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fats', label: 'Fats', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'saturatedFat', label: 'Saturated Fat', unit: 'g' },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
]

function Track() {
  const navigate = useNavigate()
  const [{ token, user }] = useState(getStoredSession)
  const userId = user?.id

  const [selectedIsoDate, setSelectedIsoDate] = useState(getTodayIsoDate)
  const [allTracksMode, setAllTracksMode] = useState(false)
  const [trackSearch, setTrackSearch] = useState('')

  const [allFoods, setAllFoods] = useState([])
  const [trackEntries, setTrackEntries] = useState([])
  const [trackLoading, setTrackLoading] = useState(Boolean(token))
  const [trackError, setTrackError] = useState('')

  const [selectedTrack, setSelectedTrack] = useState(null)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerSearch, setDrawerSearch] = useState('')
  const [drawerFoods, setDrawerFoods] = useState([])
  const [drawerLoading, setDrawerLoading] = useState(false)
  const [quantities, setQuantities] = useState({})
  const [addingFoodId, setAddingFoodId] = useState('')
  const [drawerStatus, setDrawerStatus] = useState({ type: '', text: '' })

  const summaryModalRef = useRef(null)
  const addDrawerRef = useRef(null)
  const hasMountedDrawerSearch = useRef(false)

  const selectedStringDate = useMemo(
    () => isoToDMYYYY(selectedIsoDate),
    [selectedIsoDate]
  )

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

  const fetchAllFoods = useCallback(async () => {
    if (!token) return
    try {
      const res = await axios.get(`${API_BASE}/api/foods/foods`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const list = Array.isArray(res.data) ? res.data : []
      setAllFoods(list)
      setDrawerFoods(list)
    } catch (err) {
      handleAuthFailure(err)
    }
  }, [token, handleAuthFailure])

  const fetchTrack = useCallback(async () => {
    if (!token || !userId) return
    setTrackLoading(true)
    setTrackError('')

    const url = allTracksMode
      ? `${API_BASE}/api/tracks/myTrack/${encodeURIComponent(userId)}`
      : `${API_BASE}/api/tracks/myTrack/${encodeURIComponent(selectedIsoDate)}/${encodeURIComponent(userId)}`

    try {
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setTrackEntries(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      if (handleAuthFailure(err)) return
      setTrackError(
        err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to load your tracked meals.'
      )
    } finally {
      setTrackLoading(false)
    }
  }, [token, userId, allTracksMode, selectedIsoDate, handleAuthFailure])

  const fetchDrawerFoods = useCallback(
    async (query) => {
      if (!token) return
      setDrawerLoading(true)
      const trimmed = query.trim()
      const url = trimmed
        ? `${API_BASE}/api/foods/foods/${encodeURIComponent(trimmed)}`
        : `${API_BASE}/api/foods/foods`

      try {
        const res = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.data === 'Not Found' || res.data === 'Data Not Found') {
          setDrawerFoods([])
        } else if (Array.isArray(res.data)) {
          setDrawerFoods(res.data)
        } else {
          setDrawerFoods([])
        }
      } catch (err) {
        handleAuthFailure(err)
      } finally {
        setDrawerLoading(false)
      }
    },
    [token, handleAuthFailure]
  )

  useEffect(() => {
    if (!token) {
      navigate('/login')
      return
    }

    const timer = setTimeout(() => {
      fetchAllFoods()
    }, 0)
    return () => clearTimeout(timer)
  }, [token, navigate, fetchAllFoods])

  useEffect(() => {
    if (!token) return
    const timer = setTimeout(() => {
      fetchTrack()
    }, 0)
    return () => clearTimeout(timer)
  }, [token, fetchTrack])

  useEffect(() => {
    if (!token || !drawerOpen) return
    if (!hasMountedDrawerSearch.current) {
      hasMountedDrawerSearch.current = true
      return
    }

    const timer = setTimeout(() => {
      fetchDrawerFoods(drawerSearch)
    }, 250)

    return () => clearTimeout(timer)
  }, [token, drawerOpen, drawerSearch, fetchDrawerFoods])

  useEffect(() => {
    const dialog = summaryModalRef.current
    if (!dialog) return

    if (selectedTrack && !dialog.open) {
      dialog.showModal()
    } else if (!selectedTrack && dialog.open) {
      dialog.close()
    }
  }, [selectedTrack])

  useEffect(() => {
    const drawer = addDrawerRef.current
    if (!drawer) return

    if (drawerOpen && !drawer.open) {
      drawer.showModal()
    } else if (!drawerOpen && drawer.open) {
      drawer.close()
    }
  }, [drawerOpen])

  const foodsById = useMemo(() => {
    const map = {}
    for (const item of allFoods) {
      if (item?._id) map[item._id] = item
    }
    return map
  }, [allFoods])

  const isSampleFallback = !trackLoading && !trackError && trackEntries.length === 0

  const hydratedTracks = useMemo(() => {
    if (isSampleFallback) {
      return SAMPLE_TRACKS.map((sample) => {
        const qty = Number(sample.quantity) || 1
        return {
          ...sample,
          date: selectedStringDate,
          quantity: qty,
          scaledCalories: roundOne(sample.calories * qty),
          scaledProtein: roundOne(sample.protein * qty),
          foodDetails: sample,
          isSample: true,
        }
      })
    }

    return trackEntries.map((entry) => {
      const foodId =
        typeof entry.foodId === 'object' && entry.foodId !== null
          ? entry.foodId._id
          : entry.foodId
      const matchedFood =
        typeof entry.foodId === 'object' && entry.foodId !== null
          ? entry.foodId
          : foodsById[foodId]
      const qty = Number(entry.quantity) || 1

      return {
        _id: entry._id,
        name: matchedFood?.name || 'Tracked Food Entry',
        category: matchedFood?.category || '',
        foodType: matchedFood?.foodType || '',
        image: matchedFood?.image || '',
        date: entry.date || selectedStringDate,
        quantity: qty,
        scaledCalories: roundOne((Number(matchedFood?.calories) || 0) * qty),
        scaledProtein: roundOne((Number(matchedFood?.protein) || 0) * qty),
        foodDetails: matchedFood || {},
        isSample: false,
      }
    })
  }, [isSampleFallback, trackEntries, foodsById, selectedStringDate])

  const filteredTracks = useMemo(() => {
    const q = trackSearch.trim().toLowerCase()
    if (!q) return hydratedTracks
    return hydratedTracks.filter((item) => {
      const nameMatch = (item.name || '').toLowerCase().includes(q)
      const catMatch = (item.category || '').toLowerCase().includes(q)
      return nameMatch || catMatch
    })
  }, [hydratedTracks, trackSearch])

  const dailyTotals = useMemo(() => {
    return filteredTracks.reduce(
      (acc, item) => {
        const qty = item.quantity || 1
        const details = item.foodDetails || {}
        return {
          calories: roundOne(acc.calories + (Number(details.calories) || 0) * qty),
          protein: roundOne(acc.protein + (Number(details.protein) || 0) * qty),
          carbs: roundOne(acc.carbs + (Number(details.carbs) || 0) * qty),
          fats: roundOne(acc.fats + (Number(details.fats) || 0) * qty),
          fiber: roundOne(acc.fiber + (Number(details.fiber) || 0) * qty),
        }
      },
      { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 }
    )
  }, [filteredTracks])

  const handleStepQuantity = (foodId, delta) => {
    setQuantities((prev) => {
      const current = Number(prev[foodId] ?? 1)
      const next = Math.max(0.5, roundOne(current + delta))
      return { ...prev, [foodId]: String(next) }
    })
  }

  const handleQuantityInput = (foodId, val) => {
    setQuantities((prev) => ({ ...prev, [foodId]: val }))
  }

  const handleAddToTrack = async (food) => {
    if (!userId || !food?._id) return
    const qty = Number(quantities[food._id] ?? 1)

    if (Number.isNaN(qty) || qty < 0.5) {
      setDrawerStatus({ type: 'error', text: 'Quantity must be at least 0.5.' })
      return
    }

    setAddingFoodId(food._id)
    setDrawerStatus({ type: '', text: '' })

    try {
      await axios.post(
        `${API_BASE}/api/tracks/addFoodTrack`,
        {
          userId,
          foodId: food._id,
          date: selectedStringDate,
          quantity: qty,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      setDrawerStatus({
        type: 'success',
        text: `Added to track! (${food.name} × ${qty})`,
      })
      await fetchTrack()
    } catch (err) {
      if (handleAuthFailure(err)) return
      setDrawerStatus({
        type: 'error',
        text:
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to add to track.',
      })
    } finally {
      setAddingFoodId('')
    }
  }

  const handleBackdropDismiss = (dialogEl, event) => {
    if (!dialogEl || event.target !== dialogEl) return
    const rect = dialogEl.getBoundingClientRect()
    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    if (outside) {
      dialogEl.close()
    }
  }

  const openAddDrawer = () => {
    setDrawerStatus({ type: '', text: '' })
    setDrawerOpen(true)
    if (allFoods.length === 0) {
      fetchDrawerFoods(drawerSearch)
    }
  }

  if (!token) {
    return null
  }

  return (
    <div className="track-page">
      <main className="track-main">
        {/* Top Charcoal Editorial Header + Daily Totals */}
        <section className="track-hero-grid" aria-labelledby="track-page-title">
          <div className="track-hero-left">
            <div className="track-hero-meta">
              <span>MY TRACKS / LOGBOOK</span>
              <span className="track-date-chip">
                {allTracksMode ? 'ALL TRACKS' : selectedStringDate}
              </span>
            </div>

            <h1 id="track-page-title" className="track-hero-title">
              MY TRACKED MEALS
            </h1>

            <p className="track-hero-sub">
              Review your logged meals by date, inspect scaled nutrients for any entry, or add new
              foods from the quick drawer.
            </p>
          </div>

          <div className="track-hero-right">
            <div className="summary-top-row">
              <h2>
                {allTracksMode
                  ? 'ALL-TIME TOTALS'
                  : `DAILY SUMMARY — ${selectedStringDate}`}
              </h2>
              {isSampleFallback && (
                <span className="sample-pill">SAMPLE PREVIEW</span>
              )}
            </div>

            <div className="summary-metrics-grid">
              <div className="summary-tile is-accent">
                <span className="tile-label">CALORIES</span>
                <strong className="tile-val">{dailyTotals.calories}</strong>
                <span className="tile-unit">kcal</span>
              </div>
              <div className="summary-tile">
                <span className="tile-label">PROTEIN</span>
                <strong className="tile-val">{dailyTotals.protein}g</strong>
                <span className="tile-unit">protein</span>
              </div>
              <div className="summary-tile">
                <span className="tile-label">CARBS</span>
                <strong className="tile-val">{dailyTotals.carbs}g</strong>
                <span className="tile-unit">carbs</span>
              </div>
              <div className="summary-tile">
                <span className="tile-label">FATS</span>
                <strong className="tile-val">{dailyTotals.fats}g</strong>
                <span className="tile-unit">fats</span>
              </div>
              <div className="summary-tile">
                <span className="tile-label">FIBER</span>
                <strong className="tile-val">{dailyTotals.fiber}g</strong>
                <span className="tile-unit">fiber</span>
              </div>
            </div>
          </div>
        </section>

        {/* Top Control Bar */}
        <section className="track-controls-bar" aria-label="Track Controls">
          <div className="controls-left">
            <div className="control-date-group">
              <label htmlFor="track-date-input">DATE</label>
              <input
                id="track-date-input"
                type="date"
                value={selectedIsoDate}
                disabled={allTracksMode}
                onChange={(e) => {
                  if (e.target.value) setSelectedIsoDate(e.target.value)
                }}
              />
            </div>

            <button
              type="button"
              className={`all-tracks-btn ${allTracksMode ? 'is-active' : ''}`}
              aria-pressed={allTracksMode}
              onClick={() => setAllTracksMode((prev) => !prev)}
            >
              {allTracksMode ? 'All Tracks ✓' : 'All Tracks'}
            </button>
          </div>

          <search className="controls-search">
            <label htmlFor="tracked-items-search" className="visually-hidden">
              Search tracked items
            </label>
            <input
              id="tracked-items-search"
              type="search"
              value={trackSearch}
              onChange={(e) => setTrackSearch(e.target.value)}
              placeholder="Filter tracked meals by name or category..."
            />
          </search>

          <button type="button" className="open-drawer-btn" onClick={openAddDrawer}>
            + Add Track
          </button>
        </section>

        {/* Tracked Items Grid */}
        <section className="tracks-list-section" aria-label="Tracked Meals">
          <div className="tracks-list-meta">
            <span>
              {filteredTracks.length}{' '}
              {filteredTracks.length === 1 ? 'TRACKED ENTRY' : 'TRACKED ENTRIES'}
            </span>
            <span>CLICK ANY CARD TO VIEW SCALED NUTRIENTS</span>
          </div>

          {trackError && (
            <div className="track-alert is-error" role="alert">
              {trackError}
            </div>
          )}

          {trackLoading ? (
            <div className="track-empty-state" role="status">
              Loading your tracked meals...
            </div>
          ) : filteredTracks.length === 0 ? (
            <div className="track-empty-state" role="status">
              No tracked meals match &ldquo;{trackSearch}&rdquo;.
            </div>
          ) : (
            <div className="track-cards-grid">
              {filteredTracks.map((item, idx) => {
                const isVeg = (item.foodType || '').toLowerCase() === 'vegetarian'
                return (
                  <button
                    key={item._id || `${item.name}-${idx}`}
                    type="button"
                    className={`track-card ${item.isSample ? 'is-sample' : ''}`}
                    style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
                    onClick={() => setSelectedTrack(item)}
                  >
                    <div className="track-card-media">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="track-card-img"
                          loading="lazy"
                        />
                      ) : (
                        <div className="track-card-fallback" aria-hidden="true">
                          MEAL
                        </div>
                      )}
                    </div>

                    <div className="track-card-body">
                      <div className="track-card-top">
                        <span
                          className={`track-type-badge ${
                            isVeg ? 'is-veg' : 'is-nonveg'
                          }`}
                        >
                          {item.foodType || 'Food'}
                        </span>
                        {item.isSample ? (
                          <span className="sample-pill">Sample Preview</span>
                        ) : (
                          <span className="track-card-date">{item.date}</span>
                        )}
                      </div>

                      <h2 className="track-card-title">{item.name}</h2>

                      <div className="track-card-meta-row">
                        <span className="track-qty-label">
                          {item.quantity}{' '}
                          {item.quantity === 1 ? 'serving' : 'servings'}
                        </span>
                        {item.isSample && (
                          <span className="track-card-date">{item.date}</span>
                        )}
                      </div>

                      <div className="track-card-stats">
                        <div>
                          <span className="card-stat-val">{item.scaledCalories}</span>
                          <span className="card-stat-lbl">kcal</span>
                        </div>
                        <div>
                          <span className="card-stat-val">{item.scaledProtein}g</span>
                          <span className="card-stat-lbl">protein</span>
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </main>

      {/* Center Pop-Up / Flip Summary Modal */}
      <dialog
        ref={summaryModalRef}
        className="track-summary-modal"
        closedby="any"
        aria-labelledby="summary-modal-title"
        onClose={() => setSelectedTrack(null)}
        onClick={(e) => handleBackdropDismiss(summaryModalRef.current, e)}
      >
        {selectedTrack && (
          <div className="summary-modal-inner">
            <div className="modal-topbar">
              <span className="modal-kicker">
                {selectedTrack.isSample ? 'SAMPLE PREVIEW SUMMARY' : 'TRACKED MEAL SUMMARY'}
              </span>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Close meal summary"
                onClick={() => summaryModalRef.current?.close()}
              >
                ✕
              </button>
            </div>

            <div className="modal-hero">
              {selectedTrack.image ? (
                <img
                  src={selectedTrack.image}
                  alt={selectedTrack.name}
                  className="modal-food-img"
                />
              ) : (
                <div className="modal-img-fallback" aria-hidden="true">
                  MEAL
                </div>
              )}

              <div className="modal-hero-meta">
                <div className="modal-badges">
                  <span
                    className={`track-type-badge ${
                      (selectedTrack.foodType || '').toLowerCase() === 'vegetarian'
                        ? 'is-veg'
                        : 'is-nonveg'
                    }`}
                  >
                    {selectedTrack.foodType || 'Food'}
                  </span>
                  {selectedTrack.category && (
                    <span className="modal-category-pill">{selectedTrack.category}</span>
                  )}
                </div>

                <h2 id="summary-modal-title" className="modal-food-title">
                  {selectedTrack.name}
                </h2>
                <p className="modal-sub-info">
                  Date: <strong>{selectedTrack.date}</strong> • Quantity:{' '}
                  <strong>
                    {selectedTrack.quantity}{' '}
                    {selectedTrack.quantity === 1 ? 'serving' : 'servings'}
                  </strong>
                </p>
              </div>
            </div>

            <div className="modal-nutrients-wrap">
              <h3 className="modal-section-heading">SCALED NUTRITION SUMMARY</h3>
              <dl className="modal-nutrients-grid">
                {NUTRIENT_SPECS.map((spec) => {
                  const raw = Number(selectedTrack.foodDetails?.[spec.key]) || 0
                  const scaled = roundOne(raw * (selectedTrack.quantity || 1))
                  return (
                    <div key={spec.key} className="modal-nutrient-cell">
                      <dt>{spec.label}</dt>
                      <dd>
                        {scaled} {spec.unit}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          </div>
        )}
      </dialog>

      {/* Bottom Slide-Up Add-Track Drawer */}
      <dialog
        ref={addDrawerRef}
        className="add-track-drawer"
        closedby="any"
        aria-labelledby="add-drawer-title"
        onClose={() => setDrawerOpen(false)}
        onClick={(e) => handleBackdropDismiss(addDrawerRef.current, e)}
      >
        <div className="drawer-drag-handle" aria-hidden="true" />

        <div className="drawer-header">
          <div>
            <span className="drawer-kicker">LOG TO {selectedStringDate}</span>
            <h2 id="add-drawer-title" className="drawer-title">
              ADD FOOD TO TRACK
            </h2>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            aria-label="Close add track drawer"
            onClick={() => addDrawerRef.current?.close()}
          >
            ✕
          </button>
        </div>

        <div className="drawer-search-bar">
          <search className="drawer-search-form-wrap">
            <form
              className="drawer-search-form"
              onSubmit={(e) => {
                e.preventDefault()
                fetchDrawerFoods(drawerSearch)
              }}
            >
              <label htmlFor="drawer-food-search" className="visually-hidden">
                Search foods to add
              </label>
              <input
                id="drawer-food-search"
                type="search"
                value={drawerSearch}
                onChange={(e) => setDrawerSearch(e.target.value)}
                placeholder="Search foods by name (e.g., Paneer, Oats, Chicken)..."
              />
              {drawerSearch && (
                <button
                  type="button"
                  className="drawer-clear-btn"
                  onClick={() => setDrawerSearch('')}
                >
                  CLEAR
                </button>
              )}
              <button type="submit" className="drawer-search-btn">
                SEARCH
              </button>
            </form>
          </search>

          {drawerStatus.text && (
            <div
              className={`drawer-feedback ${
                drawerStatus.type === 'success' ? 'is-success' : 'is-error'
              }`}
              role="status"
              aria-live="polite"
            >
              {drawerStatus.text}
            </div>
          )}
        </div>

        <div className="drawer-scroll-body">
          {drawerLoading ? (
            <div className="drawer-empty" role="status">
              Searching foods...
            </div>
          ) : drawerFoods.length === 0 ? (
            <div className="drawer-empty" role="status">
              No matching foods found.
            </div>
          ) : (
            <div className="mini-foods-grid">
              {drawerFoods.map((food) => {
                const qtyVal = quantities[food._id] ?? '1'
                const isAdding = addingFoodId === food._id

                return (
                  <article key={food._id || food.name} className="mini-food-card">
                    <div className="mini-card-top">
                      {food.image ? (
                        <img
                          src={food.image}
                          alt={food.name}
                          className="mini-card-thumb"
                          loading="lazy"
                        />
                      ) : (
                        <div className="mini-thumb-fallback" aria-hidden="true">
                          FOOD
                        </div>
                      )}

                      <div className="mini-card-info">
                        <h3 className="mini-card-name">{food.name}</h3>
                        <p className="mini-card-meta">
                          <span>{food.calories ?? 0} kcal</span> •{' '}
                          <span>
                            {food.servingSize ?? 100} {food.servingUnit || 'g'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mini-card-controls">
                      <div className="mini-stepper" aria-label={`Quantity for ${food.name}`}>
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`Decrease quantity for ${food.name}`}
                          onClick={() => handleStepQuantity(food._id, -0.5)}
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0.5"
                          step="0.5"
                          inputMode="decimal"
                          value={qtyVal}
                          onChange={(e) => handleQuantityInput(food._id, e.target.value)}
                          className="stepper-input"
                          aria-label={`Quantity value for ${food.name}`}
                        />
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`Increase quantity for ${food.name}`}
                          onClick={() => handleStepQuantity(food._id, 0.5)}
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        className="mini-add-btn"
                        disabled={isAdding}
                        onClick={() => handleAddToTrack(food)}
                      >
                        {isAdding ? 'Adding...' : 'Add to Track'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </dialog>
    </div>
  )
}

export default Track
