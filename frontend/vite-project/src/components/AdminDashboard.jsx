import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import './AdminDashboard.css'

const API_BASE = 'https://nutrify-2zs1.onrender.com'

const INITIAL_FOOD_FORM = {
  name: '',
  category: '',
  image: '',
  servingSize: '100',
  servingUnit: 'g',
  foodType: 'Vegetarian',
  calories: '',
  protein: '',
  carbs: '',
  fats: '',
  fiber: '',
  sugar: '',
  saturatedFat: '',
  cholesterol: '',
  sodium: '',
  potassium: '',
  vitaminC: '',
  calcium: '',
  iron: '',
}

const INITIAL_USER_FORM = {
  name: '',
  age: '',
  email: '',
  password: '',
  height: '',
  weight: '',
}

const MACRO_FIELDS = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fats', label: 'Fats', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'saturatedFat', label: 'Saturated Fat', unit: 'g' },
  { key: 'cholesterol', label: 'Cholesterol', unit: 'mg' },
]

const MINERAL_FIELDS = [
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
]

function getStoredSession() {
  const token = localStorage.getItem('nutrify_token')
  if (!token) return { token: null, user: null }

  const rawUser = localStorage.getItem('nutrify_user')
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser)
      if (parsed && parsed.role) return { token, user: parsed }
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

function formatDateLabel(dateValue) {
  if (!dateValue) return '—'
  const parsed = new Date(dateValue)
  if (Number.isNaN(parsed.getTime())) return String(dateValue)
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function AdminDashboard() {
  const navigate = useNavigate()
  const [{ token, user }] = useState(getStoredSession)
  const currentUserId = user?.id
  const isAdmin = Boolean(token && user?.role === 'admin')

  const [activeTab, setActiveTab] = useState('overview')

  // System connectivity & data state
  const [connectivity, setConnectivity] = useState({
    status: 'checking',
    latencyMs: null,
    checkedAt: '',
  })
  const [users, setUsers] = useState([])
  const [foods, setFoods] = useState([])
  const [allTracks, setAllTracks] = useState([])
  const [dashboardLoading, setDashboardLoading] = useState(isAdmin)
  const [globalNotice, setGlobalNotice] = useState({ type: '', text: '' })

  // Tab 2: Foods state
  const [foodSearch, setFoodSearch] = useState('')
  const [foodCatalogResults, setFoodCatalogResults] = useState([])
  const [foodSearchLoading, setFoodSearchLoading] = useState(false)
  const [dietFilter, setDietFilter] = useState('All')
  const [selectedFood, setSelectedFood] = useState(null)
  const [addFoodOpen, setAddFoodOpen] = useState(false)
  const [foodForm, setFoodForm] = useState(INITIAL_FOOD_FORM)
  const [foodFormError, setFoodFormError] = useState('')
  const [foodSubmitting, setFoodSubmitting] = useState(false)

  // Tab 3: Users state
  const [userSearch, setUserSearch] = useState('')
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM)
  const [userFormError, setUserFormError] = useState('')
  const [userSubmitting, setUserSubmitting] = useState(false)
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [deletingUser, setDeletingUser] = useState(false)

  const foodDetailsDialogRef = useRef(null)
  const addFoodDialogRef = useRef(null)
  const addUserDialogRef = useRef(null)
  const deleteDialogRef = useRef(null)
  const hasMountedFoodSearch = useRef(false)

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

  const refreshDashboard = useCallback(async () => {
    if (!isAdmin) return
    setDashboardLoading(true)

    const headers = { Authorization: `Bearer ${token}` }
    const startTime = performance.now()

    try {
      const [foodsRes, usersRes, tracksRes] = await Promise.all([
        axios.get(`${API_BASE}/api/foods/foods`, { headers }),
        axios.get(`${API_BASE}/api/users/users`, { headers }),
        axios.get(`${API_BASE}/allTracks`, { headers }).catch((err) => {
          if (err.response?.status === 401) throw err
          return { data: [] }
        }),
      ])

      const elapsed = Math.round(performance.now() - startTime)
      const foodsList = Array.isArray(foodsRes.data) ? foodsRes.data : []
      const usersList = Array.isArray(usersRes.data) ? usersRes.data : []
      const tracksList = Array.isArray(tracksRes.data) ? tracksRes.data : []

      setFoods(foodsList)
      setFoodCatalogResults(foodsList)
      setUsers(usersList)
      setAllTracks(tracksList)
      setConnectivity({
        status: 'online',
        latencyMs: elapsed,
        checkedAt: new Date().toLocaleTimeString(),
      })
    } catch (err) {
      if (handleAuthFailure(err)) return
      setConnectivity({
        status: 'offline',
        latencyMs: null,
        checkedAt: new Date().toLocaleTimeString(),
      })
    } finally {
      setDashboardLoading(false)
    }
  }, [isAdmin, token, handleAuthFailure])

  const searchCatalogFoods = useCallback(
    async (query) => {
      if (!isAdmin) return
      setFoodSearchLoading(true)
      const trimmed = query.trim()
      const url = trimmed
        ? `${API_BASE}/api/foods/foods/${encodeURIComponent(trimmed)}`
        : `${API_BASE}/api/foods/foods`

      try {
        const res = await axios.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.data === 'Not Found' || res.data === 'Data Not Found') {
          setFoodCatalogResults([])
        } else if (Array.isArray(res.data)) {
          setFoodCatalogResults(res.data)
        } else {
          setFoodCatalogResults([])
        }
      } catch (err) {
        handleAuthFailure(err)
      } finally {
        setFoodSearchLoading(false)
      }
    },
    [isAdmin, token, handleAuthFailure]
  )

  useEffect(() => {
    if (!isAdmin) {
      navigate('/')
      return
    }
    const timer = setTimeout(() => {
      refreshDashboard()
    }, 0)
    return () => clearTimeout(timer)
  }, [isAdmin, navigate, refreshDashboard])

  useEffect(() => {
    if (!isAdmin) return
    if (!hasMountedFoodSearch.current) {
      hasMountedFoodSearch.current = true
      return
    }
    const timer = setTimeout(() => {
      searchCatalogFoods(foodSearch)
    }, 250)
    return () => clearTimeout(timer)
  }, [isAdmin, foodSearch, searchCatalogFoods])

  // Dialog sync effects
  useEffect(() => {
    const el = foodDetailsDialogRef.current
    if (!el) return
    if (selectedFood && !el.open) el.showModal()
    else if (!selectedFood && el.open) el.close()
  }, [selectedFood])

  useEffect(() => {
    const el = addFoodDialogRef.current
    if (!el) return
    if (addFoodOpen && !el.open) el.showModal()
    else if (!addFoodOpen && el.open) el.close()
  }, [addFoodOpen])

  useEffect(() => {
    const el = addUserDialogRef.current
    if (!el) return
    if (addUserOpen && !el.open) el.showModal()
    else if (!addUserOpen && el.open) el.close()
  }, [addUserOpen])

  useEffect(() => {
    const el = deleteDialogRef.current
    if (!el) return
    if (deleteCandidate && !el.open) el.showModal()
    else if (!deleteCandidate && el.open) el.close()
  }, [deleteCandidate])

  // Lookups & Derived Analytics
  const usersById = useMemo(() => {
    const map = {}
    for (const u of users) {
      if (u?._id) map[u._id] = u
    }
    return map
  }, [users])

  const foodsById = useMemo(() => {
    const map = {}
    for (const f of foods) {
      if (f?._id) map[f._id] = f
    }
    return map
  }, [foods])

  const trackCountByUserId = useMemo(() => {
    const counts = {}
    for (const tr of allTracks) {
      const uid =
        typeof tr.userId === 'object' && tr.userId !== null ? tr.userId._id : tr.userId
      if (uid) counts[uid] = (counts[uid] || 0) + 1
    }
    return counts
  }, [allTracks])

  const kpis = useMemo(() => {
    const adminCount = users.filter((u) => u.role === 'admin').length
    const regularCount = users.length - adminCount
    const vegCount = foods.filter(
      (f) => (f.foodType || '').toLowerCase() === 'vegetarian'
    ).length
    const nonVegCount = foods.length - vegCount
    const totalServings = roundOne(
      allTracks.reduce((sum, tr) => sum + (Number(tr.quantity) || 0), 0)
    )

    return {
      totalUsers: users.length,
      adminCount,
      regularCount,
      totalFoods: foods.length,
      vegCount,
      nonVegCount,
      totalTracks: allTracks.length,
      totalServings,
    }
  }, [users, foods, allTracks])

  const recentUsers = useMemo(() => {
    const copy = [...users]
    copy.sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return db - da
    })
    return copy.slice(0, 5)
  }, [users])

  const recentTracks = useMemo(() => {
    const copy = [...allTracks]
    copy.sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0
      return db - da
    })
    return copy.slice(0, 5)
  }, [allTracks])

  const filteredCatalogFoods = useMemo(() => {
    if (dietFilter === 'All') return foodCatalogResults
    return foodCatalogResults.filter(
      (item) => (item.foodType || '').toLowerCase() === dietFilter.toLowerCase()
    )
  }, [foodCatalogResults, dietFilter])

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => {
      const nameMatch = (u.name || '').toLowerCase().includes(q)
      const emailMatch = (u.email || '').toLowerCase().includes(q)
      return nameMatch || emailMatch
    })
  }, [users, userSearch])

  const handleBackdropDismiss = (dialogEl, event) => {
    if (!dialogEl || event.target !== dialogEl) return
    const rect = dialogEl.getBoundingClientRect()
    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    if (outside) dialogEl.close()
  }

  // Add New Food handler
  const handleFoodInputChange = (e) => {
    const { name, value } = e.target
    setFoodForm((prev) => ({ ...prev, [name]: value }))
    if (foodFormError) setFoodFormError('')
  }

  const handleCreateFood = async (e) => {
    e.preventDefault()
    setFoodFormError('')

    if (foodForm.name.trim().length < 2) {
      setFoodFormError('Food name must be at least 2 characters.')
      return
    }
    if (!foodForm.category.trim() || !foodForm.image.trim() || !foodForm.servingUnit.trim()) {
      setFoodFormError('Category, image URL, and serving unit are required.')
      return
    }

    const servingSizeNum = Number(foodForm.servingSize)
    if (Number.isNaN(servingSizeNum) || servingSizeNum < 1) {
      setFoodFormError('Serving size must be at least 1.')
      return
    }

    if (foodForm.foodType !== 'Vegetarian' && foodForm.foodType !== 'Non-Vegetarian') {
      setFoodFormError('Food type must be Vegetarian or Non-Vegetarian.')
      return
    }

    const numericFields = [...MACRO_FIELDS, ...MINERAL_FIELDS].map((f) => f.key)
    for (const key of numericFields) {
      if (foodForm[key] === '' || foodForm[key] === null) {
        setFoodFormError(`Please enter a value for ${key}.`)
        return
      }
      const val = Number(foodForm[key])
      if (Number.isNaN(val) || val < 0) {
        setFoodFormError(`${key} must be 0 or greater.`)
        return
      }
    }

    setFoodSubmitting(true)
    try {
      const payload = {
        name: foodForm.name.trim(),
        category: foodForm.category.trim(),
        image: foodForm.image.trim(),
        servingSize: servingSizeNum,
        servingUnit: foodForm.servingUnit.trim(),
        foodType: foodForm.foodType,
        calories: Number(foodForm.calories),
        protein: Number(foodForm.protein),
        carbs: Number(foodForm.carbs),
        fats: Number(foodForm.fats),
        fiber: Number(foodForm.fiber),
        sugar: Number(foodForm.sugar),
        saturatedFat: Number(foodForm.saturatedFat),
        cholesterol: Number(foodForm.cholesterol),
        sodium: Number(foodForm.sodium),
        potassium: Number(foodForm.potassium),
        vitaminC: Number(foodForm.vitaminC),
        calcium: Number(foodForm.calcium),
        iron: Number(foodForm.iron),
      }

      const res = await axios.post(`${API_BASE}/api/foods/addnewfood`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      })

      setGlobalNotice({
        type: 'success',
        text: res.data?.message || 'food created',
      })
      setFoodForm(INITIAL_FOOD_FORM)
      setAddFoodOpen(false)
      await refreshDashboard()
      if (foodSearch.trim()) {
        await searchCatalogFoods(foodSearch)
      }
    } catch (err) {
      if (handleAuthFailure(err)) return
      setFoodFormError(
        err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to create food.'
      )
    } finally {
      setFoodSubmitting(false)
    }
  }

  // Add User handler
  const handleUserInputChange = (e) => {
    const { name, value } = e.target
    setUserForm((prev) => ({ ...prev, [name]: value }))
    if (userFormError) setUserFormError('')
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    setUserFormError('')

    if (userForm.name.trim().length < 3) {
      setUserFormError('Name must be at least 3 characters.')
      return
    }
    const ageNum = Number(userForm.age)
    if (Number.isNaN(ageNum) || ageNum < 16) {
      setUserFormError('Age must be at least 16.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userForm.email.trim())) {
      setUserFormError('Enter a valid email address.')
      return
    }
    if (userForm.password.length < 8) {
      setUserFormError('Password must be at least 8 characters.')
      return
    }
    const heightNum = Number(userForm.height)
    const weightNum = Number(userForm.weight)
    if (Number.isNaN(heightNum) || heightNum <= 0 || Number.isNaN(weightNum) || weightNum <= 0) {
      setUserFormError('Height and weight must be valid positive numbers.')
      return
    }

    setUserSubmitting(true)
    try {
      const res = await axios.post(`${API_BASE}/api/users/register`, {
        name: userForm.name.trim(),
        age: ageNum,
        email: userForm.email.trim(),
        password: userForm.password,
        height: heightNum,
        weight: weightNum,
      })

      setGlobalNotice({
        type: 'success',
        text: res.data?.message || 'user created successfully',
      })
      setUserForm(INITIAL_USER_FORM)
      setAddUserOpen(false)
      await refreshDashboard()
    } catch (err) {
      setUserFormError(
        err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to create user.'
      )
    } finally {
      setUserSubmitting(false)
    }
  }

  // Delete User handler
  const handleConfirmDeleteUser = async () => {
    if (!deleteCandidate?._id) return
    setDeletingUser(true)
    try {
      const res = await axios.delete(`${API_BASE}/users/${deleteCandidate._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      setUsers((prev) => prev.filter((u) => u._id !== deleteCandidate._id))
      setGlobalNotice({
        type: 'success',
        text: res.data?.message || 'user deleted successfully',
      })
      setDeleteCandidate(null)
    } catch (err) {
      if (handleAuthFailure(err)) return
      setGlobalNotice({
        type: 'error',
        text:
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' ? err.response.data : '') ||
          'Failed to delete user.',
      })
      setDeleteCandidate(null)
    } finally {
      setDeletingUser(false)
    }
  }

  if (!isAdmin) {
    return null
  }

  const resolveUserEmail = (track) => {
    if (typeof track.userId === 'object' && track.userId !== null) {
      return track.userId.email || track.userId.name || track.userId._id || '—'
    }
    return usersById[track.userId]?.email || track.userId || '—'
  }

  const resolveFoodName = (track) => {
    if (typeof track.foodId === 'object' && track.foodId !== null) {
      return track.foodId.name || track.foodId._id || '—'
    }
    return foodsById[track.foodId]?.name || track.foodId || '—'
  }

  return (
    <div className="admin-page">
      <div className="admin-shell">
        {/* Editorial Admin Sidebar */}
        <aside className="admin-sidebar" aria-label="Admin Navigation">
          <div className="admin-sidebar-top">
            <span className="admin-eyebrow">NUTRIFY CONTROL</span>
            <h1 className="admin-sidebar-title">ADMIN PANEL</h1>

            <div className="admin-live-chip">
              <span
                className={`live-dot ${
                  connectivity.status === 'online'
                    ? 'is-online'
                    : connectivity.status === 'offline'
                    ? 'is-offline'
                    : ''
                }`}
                aria-hidden="true"
              />
              <span>
                {connectivity.status === 'online'
                  ? `ONLINE • ${connectivity.latencyMs} ms`
                  : connectivity.status === 'offline'
                  ? 'OFFLINE'
                  : 'CHECKING...'}
              </span>
            </div>
          </div>

          <div className="admin-tabs" role="tablist" aria-label="Admin Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              className={`admin-tab-btn ${activeTab === 'overview' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <span>01</span>
              <strong>Overview &amp; Analytics</strong>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'foods'}
              className={`admin-tab-btn ${activeTab === 'foods' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('foods')}
            >
              <span>02</span>
              <strong>Foods Catalog</strong>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              className={`admin-tab-btn ${activeTab === 'users' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('users')}
            >
              <span>03</span>
              <strong>Manage Users</strong>
            </button>
          </div>

          <div className="admin-sidebar-foot">
            <span className="foot-label">SIGNED IN AS ADMIN</span>
            <span className="foot-email">{user?.email}</span>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="admin-workspace">
          {globalNotice.text && (
            <div
              className={`admin-notice ${
                globalNotice.type === 'success' ? 'is-success' : 'is-error'
              }`}
              role="status"
              aria-live="polite"
            >
              <span>{globalNotice.text}</span>
              <button
                type="button"
                className="notice-close"
                aria-label="Dismiss message"
                onClick={() => setGlobalNotice({ type: '', text: '' })}
              >
                ✕
              </button>
            </div>
          )}

          {/* TAB 1: Overview & System Analytics */}
          {activeTab === 'overview' && (
            <section className="admin-view" aria-labelledby="overview-heading">
              <div className="view-header">
                <div>
                  <span className="view-kicker">01 / SYSTEM TELEMETRY</span>
                  <h2 id="overview-heading" className="view-title">
                    OVERVIEW &amp; ANALYTICS
                  </h2>
                </div>
                <button
                  type="button"
                  className="admin-secondary-btn"
                  disabled={dashboardLoading}
                  onClick={refreshDashboard}
                >
                  {dashboardLoading ? 'REFRESHING...' : 'Refresh Status'}
                </button>
              </div>

              {/* Live Connectivity Card */}
              <div
                className={`connectivity-card ${
                  connectivity.status === 'online'
                    ? 'is-online'
                    : connectivity.status === 'offline'
                    ? 'is-offline'
                    : ''
                }`}
              >
                <div className="connectivity-status-row">
                  <span className="connectivity-badge">
                    {connectivity.status === 'online'
                      ? `ONLINE — Connected to API & MongoDB (${connectivity.latencyMs} ms)`
                      : connectivity.status === 'offline'
                      ? 'OFFLINE — Server Unreachable'
                      : 'CHECKING — Pinging API & MongoDB...'}
                  </span>
                  {connectivity.checkedAt && (
                    <span className="connectivity-time">
                      Last checked: {connectivity.checkedAt}
                    </span>
                  )}
                </div>
                <p className="connectivity-sub">
                  Verified live ping against <code>GET /api/foods/foods</code> and <code>GET /api/users/users</code>.
                </p>
              </div>

              {/* KPI Metric Cards */}
              <div className="admin-kpi-grid">
                <article className="kpi-card">
                  <span className="kpi-label">TOTAL REGISTERED USERS</span>
                  <strong className="kpi-value">{kpis.totalUsers}</strong>
                  <span className="kpi-meta">
                    {kpis.regularCount} Users • {kpis.adminCount} Admins
                  </span>
                </article>

                <article className="kpi-card is-green">
                  <span className="kpi-label">TOTAL FOODS IN DATABASE</span>
                  <strong className="kpi-value">{kpis.totalFoods}</strong>
                  <span className="kpi-meta">
                    {kpis.vegCount} Vegetarian • {kpis.nonVegCount} Non-Vegetarian
                  </span>
                </article>

                <article className="kpi-card">
                  <span className="kpi-label">TOTAL TRACKS LOGGED</span>
                  <strong className="kpi-value">{kpis.totalTracks}</strong>
                  <span className="kpi-meta">
                    {kpis.totalServings} Total Servings Across Platform
                  </span>
                </article>
              </div>

              {/* Recent Platform Activity */}
              <div className="activity-grid">
                <div className="activity-card">
                  <div className="activity-card-head">
                    <h3>5 MOST RECENTLY REGISTERED USERS</h3>
                    <span>{recentUsers.length} SHOWN</span>
                  </div>
                  {recentUsers.length === 0 ? (
                    <p className="activity-empty">No registered users found.</p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Joined</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentUsers.map((u) => (
                            <tr key={u._id || u.email}>
                              <td>{u.name}</td>
                              <td className="mono-cell">{u.email}</td>
                              <td>
                                <span
                                  className={`role-pill ${
                                    u.role === 'admin' ? 'is-admin' : 'is-user'
                                  }`}
                                >
                                  {u.role || 'user'}
                                </span>
                              </td>
                              <td className="mono-cell">{formatDateLabel(u.createdAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="activity-card">
                  <div className="activity-card-head">
                    <h3>5 LATEST FOOD TRACKS</h3>
                    <span>{recentTracks.length} SHOWN</span>
                  </div>
                  {recentTracks.length === 0 ? (
                    <p className="activity-empty">No meal tracks logged yet.</p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Food</th>
                            <th>Date</th>
                            <th>Qty</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentTracks.map((tr, idx) => (
                            <tr key={tr._id || idx}>
                              <td className="mono-cell">{resolveUserEmail(tr)}</td>
                              <td>{resolveFoodName(tr)}</td>
                              <td className="mono-cell">{tr.date || '—'}</td>
                              <td className="mono-cell">{tr.quantity}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: Foods Catalog & Add New Food */}
          {activeTab === 'foods' && (
            <section className="admin-view" aria-labelledby="foods-tab-heading">
              <div className="view-header">
                <div>
                  <span className="view-kicker">02 / NUTRITION CATALOG</span>
                  <h2 id="foods-tab-heading" className="view-title">
                    FOODS CATALOG ({filteredCatalogFoods.length})
                  </h2>
                </div>
                <button
                  type="button"
                  className="admin-primary-btn"
                  onClick={() => {
                    setFoodFormError('')
                    setAddFoodOpen(true)
                  }}
                >
                  + Add New Food
                </button>
              </div>

              <div className="admin-filter-bar">
                <search className="admin-search-wrap">
                  <form
                    className="admin-search-form"
                    onSubmit={(e) => {
                      e.preventDefault()
                      searchCatalogFoods(foodSearch)
                    }}
                  >
                    <label htmlFor="admin-food-search" className="visually-hidden">
                      Search foods catalog
                    </label>
                    <input
                      id="admin-food-search"
                      type="search"
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      placeholder="Search foods by name..."
                    />
                    {foodSearch && (
                      <button
                        type="button"
                        className="admin-clear-btn"
                        onClick={() => setFoodSearch('')}
                      >
                        CLEAR
                      </button>
                    )}
                    <button type="submit" className="admin-secondary-btn">
                      SEARCH
                    </button>
                  </form>
                </search>

                <div className="admin-diet-pills" role="group" aria-label="Diet Filter">
                  {['All', 'Vegetarian', 'Non-Vegetarian'].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={`diet-pill ${dietFilter === opt ? 'is-active' : ''}`}
                      aria-pressed={dietFilter === opt}
                      onClick={() => setDietFilter(opt)}
                    >
                      {opt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {foodSearchLoading ? (
                <div className="admin-empty-box" role="status">
                  Loading foods catalog...
                </div>
              ) : filteredCatalogFoods.length === 0 ? (
                <div className="admin-empty-box" role="status">
                  No foods found matching your filter.
                </div>
              ) : (
                <div className="admin-foods-grid">
                  {filteredCatalogFoods.map((food) => {
                    const isVeg = (food.foodType || '').toLowerCase() === 'vegetarian'
                    return (
                      <button
                        key={food._id || food.name}
                        type="button"
                        className="admin-food-card"
                        onClick={() => setSelectedFood(food)}
                      >
                        <div className="admin-food-left">
                          <div className="admin-food-badges">
                            <span className={`diet-badge ${isVeg ? 'is-veg' : 'is-nonveg'}`}>
                              {food.foodType || 'Food'}
                            </span>
                            {food.category && (
                              <span className="cat-badge">{food.category}</span>
                            )}
                          </div>
                          <h3>{food.name}</h3>
                          <div className="admin-food-metrics">
                            <span>
                              {food.servingSize ?? 100} {food.servingUnit || 'g'}
                            </span>
                            <span>{food.calories ?? 0} kcal</span>
                            <span>{food.protein ?? 0}g protein</span>
                          </div>
                        </div>
                        <div className="admin-food-right">
                          {food.image ? (
                            <img src={food.image} alt={food.name} loading="lazy" />
                          ) : (
                            <div className="admin-img-fallback" aria-hidden="true">
                              FOOD
                            </div>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: Manage Users */}
          {activeTab === 'users' && (
            <section className="admin-view" aria-labelledby="users-tab-heading">
              <div className="view-header">
                <div>
                  <span className="view-kicker">03 / MEMBER DIRECTORY</span>
                  <h2 id="users-tab-heading" className="view-title">
                    MANAGE USERS ({filteredUsers.length})
                  </h2>
                </div>
                <button
                  type="button"
                  className="admin-primary-btn"
                  onClick={() => {
                    setUserFormError('')
                    setAddUserOpen(true)
                  }}
                >
                  + Add User
                </button>
              </div>

              <div className="admin-filter-bar">
                <search className="admin-search-wrap">
                  <label htmlFor="admin-user-search" className="visually-hidden">
                    Filter users by name or email
                  </label>
                  <input
                    id="admin-user-search"
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter users by name or email..."
                    className="admin-full-search"
                  />
                </search>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="admin-empty-box" role="status">
                  No users match your search.
                </div>
              ) : (
                <div className="activity-card">
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Age</th>
                          <th>Height</th>
                          <th>Weight</th>
                          <th>Role</th>
                          <th>Tracks</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => {
                          const isSelf = u._id === currentUserId
                          const trackCount = trackCountByUserId[u._id] || 0
                          return (
                            <tr key={u._id || u.email}>
                              <td>
                                <strong>{u.name}</strong>
                              </td>
                              <td className="mono-cell">{u.email}</td>
                              <td className="mono-cell">{u.age ?? '—'}</td>
                              <td className="mono-cell">
                                {u.height ? `${u.height} cm` : '—'}
                              </td>
                              <td className="mono-cell">
                                {u.weight ? `${u.weight} kg` : '—'}
                              </td>
                              <td>
                                <span
                                  className={`role-pill ${
                                    u.role === 'admin' ? 'is-admin' : 'is-user'
                                  }`}
                                >
                                  {u.role || 'user'}
                                </span>
                              </td>
                              <td className="mono-cell">{trackCount}</td>
                              <td>
                                <button
                                  type="button"
                                  className="admin-delete-btn"
                                  disabled={isSelf}
                                  title={
                                    isSelf
                                      ? 'You cannot delete your own active admin account'
                                      : `Delete ${u.email}`
                                  }
                                  onClick={() => setDeleteCandidate(u)}
                                >
                                  {isSelf ? 'Current Admin' : 'Delete'}
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {/* Slide-Over Food Details Drawer (All 18 foodSchema.js Fields) */}
      <dialog
        ref={foodDetailsDialogRef}
        className="admin-drawer"
        closedby="any"
        aria-labelledby="admin-food-detail-title"
        onClose={() => setSelectedFood(null)}
        onClick={(e) => handleBackdropDismiss(foodDetailsDialogRef.current, e)}
      >
        {selectedFood && (
          <div className="drawer-body">
            <div className="drawer-top">
              <span className="drawer-kicker">ALL 18 SCHEMA FIELDS</span>
              <button
                type="button"
                className="drawer-close"
                aria-label="Close food details"
                onClick={() => foodDetailsDialogRef.current?.close()}
              >
                ✕
              </button>
            </div>

            <div className="drawer-food-head">
              {selectedFood.image ? (
                <img src={selectedFood.image} alt={selectedFood.name} />
              ) : (
                <div className="admin-img-fallback" aria-hidden="true">
                  FOOD
                </div>
              )}
              <div>
                <span
                  className={`diet-badge ${
                    (selectedFood.foodType || '').toLowerCase() === 'vegetarian'
                      ? 'is-veg'
                      : 'is-nonveg'
                  }`}
                >
                  {selectedFood.foodType}
                </span>
                <h2 id="admin-food-detail-title">{selectedFood.name}</h2>
                <p>
                  Category: <strong>{selectedFood.category}</strong> • Serving:{' '}
                  <strong>
                    {selectedFood.servingSize} {selectedFood.servingUnit}
                  </strong>
                </p>
              </div>
            </div>

            <div className="drawer-group">
              <h3>MACROS</h3>
              <dl className="drawer-nutrient-grid">
                {MACRO_FIELDS.map((f) => (
                  <div key={f.key} className="drawer-nutrient-cell">
                    <dt>{f.label}</dt>
                    <dd>
                      {selectedFood[f.key] ?? 0} {f.unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="drawer-group">
              <h3>MINERALS &amp; VITAMINS</h3>
              <dl className="drawer-nutrient-grid">
                {MINERAL_FIELDS.map((f) => (
                  <div key={f.key} className="drawer-nutrient-cell">
                    <dt>{f.label}</dt>
                    <dd>
                      {selectedFood[f.key] ?? 0} {f.unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </dialog>

      {/* Slide-Over Add New Food Drawer */}
      <dialog
        ref={addFoodDialogRef}
        className="admin-drawer"
        closedby="any"
        aria-labelledby="add-food-title"
        onClose={() => setAddFoodOpen(false)}
        onClick={(e) => handleBackdropDismiss(addFoodDialogRef.current, e)}
      >
        <div className="drawer-body">
          <div className="drawer-top">
            <span className="drawer-kicker">POST /ADDFOOD</span>
            <button
              type="button"
              className="drawer-close"
              aria-label="Close add food form"
              onClick={() => addFoodDialogRef.current?.close()}
            >
              ✕
            </button>
          </div>

          <h2 id="add-food-title" className="drawer-heading">
            ADD NEW FOOD
          </h2>

          <form className="admin-modal-form" onSubmit={handleCreateFood} noValidate>
            {foodFormError && (
              <div className="form-alert is-error" role="alert">
                {foodFormError}
              </div>
            )}

            <div className="form-grid-two">
              <div className="admin-field">
                <label htmlFor="food-name">Food Name *</label>
                <input
                  id="food-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  value={foodForm.name}
                  onChange={handleFoodInputChange}
                  placeholder="Grilled Paneer Bowl"
                />
              </div>
              <div className="admin-field">
                <label htmlFor="food-category">Category *</label>
                <input
                  id="food-category"
                  name="category"
                  type="text"
                  required
                  value={foodForm.category}
                  onChange={handleFoodInputChange}
                  placeholder="Protein / Main"
                />
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="food-image">Image URL *</label>
              <input
                id="food-image"
                name="image"
                type="url"
                required
                value={foodForm.image}
                onChange={handleFoodInputChange}
                placeholder="https://example.com/food.jpg"
              />
            </div>

            <div className="form-grid-three">
              <div className="admin-field">
                <label htmlFor="food-serving-size">Serving Size *</label>
                <input
                  id="food-serving-size"
                  name="servingSize"
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={foodForm.servingSize}
                  onChange={handleFoodInputChange}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="food-serving-unit">Serving Unit *</label>
                <input
                  id="food-serving-unit"
                  name="servingUnit"
                  type="text"
                  required
                  value={foodForm.servingUnit}
                  onChange={handleFoodInputChange}
                  placeholder="g / ml / piece"
                />
              </div>
              <div className="admin-field">
                <label htmlFor="food-type">Food Type *</label>
                <select
                  id="food-type"
                  name="foodType"
                  required
                  value={foodForm.foodType}
                  onChange={handleFoodInputChange}
                >
                  <option value="Vegetarian">Vegetarian</option>
                  <option value="Non-Vegetarian">Non-Vegetarian</option>
                </select>
              </div>
            </div>

            <h3 className="form-group-title">MACROS (MIN 0)</h3>
            <div className="form-grid-two">
              {MACRO_FIELDS.map((field) => (
                <div key={field.key} className="admin-field">
                  <label htmlFor={`food-${field.key}`}>
                    {field.label} ({field.unit}) *
                  </label>
                  <input
                    id={`food-${field.key}`}
                    name={field.key}
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={foodForm[field.key]}
                    onChange={handleFoodInputChange}
                  />
                </div>
              ))}
            </div>

            <h3 className="form-group-title">MINERALS &amp; VITAMINS (MIN 0)</h3>
            <div className="form-grid-two">
              {MINERAL_FIELDS.map((field) => (
                <div key={field.key} className="admin-field">
                  <label htmlFor={`food-${field.key}`}>
                    {field.label} ({field.unit}) *
                  </label>
                  <input
                    id={`food-${field.key}`}
                    name={field.key}
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={foodForm[field.key]}
                    onChange={handleFoodInputChange}
                  />
                </div>
              ))}
            </div>

            <button type="submit" className="admin-submit-btn" disabled={foodSubmitting}>
              {foodSubmitting ? 'SAVING FOOD...' : 'SAVE NEW FOOD'}
            </button>
          </form>
        </div>
      </dialog>

      {/* Add User Modal */}
      <dialog
        ref={addUserDialogRef}
        className="admin-modal"
        closedby="any"
        aria-labelledby="add-user-title"
        onClose={() => setAddUserOpen(false)}
        onClick={(e) => handleBackdropDismiss(addUserDialogRef.current, e)}
      >
        <div className="modal-body">
          <div className="drawer-top">
            <span className="drawer-kicker">POST /REGISTER</span>
            <button
              type="button"
              className="drawer-close"
              aria-label="Close add user form"
              onClick={() => addUserDialogRef.current?.close()}
            >
              ✕
            </button>
          </div>

          <h2 id="add-user-title" className="drawer-heading">
            ADD NEW USER
          </h2>

          <form className="admin-modal-form" onSubmit={handleCreateUser} noValidate>
            {userFormError && (
              <div className="form-alert is-error" role="alert">
                {userFormError}
              </div>
            )}

            <div className="form-grid-two">
              <div className="admin-field">
                <label htmlFor="admin-user-name">Full Name (min 3) *</label>
                <input
                  id="admin-user-name"
                  name="name"
                  type="text"
                  minLength={3}
                  required
                  value={userForm.name}
                  onChange={handleUserInputChange}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="admin-user-age">Age (min 16) *</label>
                <input
                  id="admin-user-age"
                  name="age"
                  type="number"
                  min="16"
                  required
                  value={userForm.age}
                  onChange={handleUserInputChange}
                />
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="admin-user-email">Email *</label>
              <input
                id="admin-user-email"
                name="email"
                type="email"
                required
                value={userForm.email}
                onChange={handleUserInputChange}
              />
            </div>

            <div className="admin-field">
              <label htmlFor="admin-user-password">Password (min 8) *</label>
              <input
                id="admin-user-password"
                name="password"
                type="password"
                minLength={8}
                required
                value={userForm.password}
                onChange={handleUserInputChange}
              />
            </div>

            <div className="form-grid-two">
              <div className="admin-field">
                <label htmlFor="admin-user-height">Height (cm) *</label>
                <input
                  id="admin-user-height"
                  name="height"
                  type="number"
                  step="any"
                  required
                  value={userForm.height}
                  onChange={handleUserInputChange}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="admin-user-weight">Weight (kg) *</label>
                <input
                  id="admin-user-weight"
                  name="weight"
                  type="number"
                  step="any"
                  required
                  value={userForm.weight}
                  onChange={handleUserInputChange}
                />
              </div>
            </div>

            <button type="submit" className="admin-submit-btn" disabled={userSubmitting}>
              {userSubmitting ? 'CREATING USER...' : 'CREATE USER'}
            </button>
          </form>
        </div>
      </dialog>

      {/* Delete User Confirmation Modal */}
      <dialog
        ref={deleteDialogRef}
        className="admin-modal"
        closedby="any"
        aria-labelledby="delete-user-title"
        onClose={() => setDeleteCandidate(null)}
        onClick={(e) => handleBackdropDismiss(deleteDialogRef.current, e)}
      >
        {deleteCandidate && (
          <div className="modal-body">
            <div className="drawer-top">
              <span className="drawer-kicker">CONFIRM DELETION</span>
              <button
                type="button"
                className="drawer-close"
                aria-label="Cancel deletion"
                onClick={() => deleteDialogRef.current?.close()}
              >
                ✕
              </button>
            </div>

            <h2 id="delete-user-title" className="drawer-heading">
              DELETE USER ACCOUNT?
            </h2>
            <p className="confirm-copy">
              Are you sure you want to permanently remove{' '}
              <strong>{deleteCandidate.name}</strong> ({deleteCandidate.email})?
            </p>

            <div className="confirm-actions">
              <button
                type="button"
                className="admin-secondary-btn"
                autoFocus
                onClick={() => deleteDialogRef.current?.close()}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-danger-btn"
                disabled={deletingUser}
                onClick={handleConfirmDeleteUser}
              >
                {deletingUser ? 'DELETING...' : 'Delete User'}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  )
}

export default AdminDashboard
