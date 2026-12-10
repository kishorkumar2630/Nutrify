import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './Header.css'

function getStoredUser() {
  const token = localStorage.getItem('nutrify_token')
  if (!token) return null

  const rawUser = localStorage.getItem('nutrify_user')
  if (rawUser) {
    try {
      const parsed = JSON.parse(rawUser)
      if (parsed && parsed.email) return parsed
    } catch {
      // Fallback to JWT decode
    }
  }

  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = JSON.parse(atob(base64))
    return { id: decoded.id, email: decoded.email, role: decoded.role }
  } catch {
    return null
  }
}

function Header() {
  const location = useLocation()
  const navigate = useNavigate()

  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [, setAuthTick] = useState(0)
  const profileMenuRef = useRef(null)

  const user = getStoredUser()
  const isAdmin = Boolean(user && user.role === 'admin')
  const userInitial = user?.email?.[0]?.toUpperCase() || 'U'

  useEffect(() => {
    const handleStorage = () => {
      setAuthTick((tick) => tick + 1)
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  useEffect(() => {
    if (!profileOpen) return

    const handlePointerDown = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setProfileOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [profileOpen])

  const closeMenus = () => {
    setMenuOpen(false)
    setProfileOpen(false)
  }

  const handleLogout = () => {
    localStorage.removeItem('nutrify_token')
    localStorage.removeItem('nutrify_user')
    closeMenus()
    setAuthTick((tick) => tick + 1)
    navigate('/login')
  }

  const isCurrent = (path) => (location.pathname === path ? 'page' : undefined)

  return (
    <header className="site-header-wrap">
      <div className="site-header">
        <Link to="/" className="site-brand-logo" aria-label="Nutrify Home" onClick={closeMenus}>
          <span className="site-brand-leaf" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
              <path
                d="M20 4C11.5 4 5.5 9.2 4.5 18.5C4.4 19.2 4.9 19.7 5.6 19.6C14.8 18.6 20 12.6 20 4Z"
                fill="#2E7D32"
              />
              <path
                d="M6 18.5C9.5 14 13.5 10.5 18 7"
                stroke="#F6F7F4"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="site-brand-wordmark">NUTRIFY</span>
        </Link>

        <nav className="site-nav-links" aria-label="Primary">
          <Link to="/" aria-current={isCurrent('/')} onClick={closeMenus}>
            Home
          </Link>
          <Link to="/foods" aria-current={isCurrent('/foods')} onClick={closeMenus}>
            Foods
          </Link>
          <Link to="/track" aria-current={isCurrent('/track')} onClick={closeMenus}>
            My Track
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="site-nav-admin-link"
              aria-current={isCurrent('/admin')}
              onClick={closeMenus}
            >
              Admin Dashboard
            </Link>
          )}
        </nav>

        <div className="site-nav-actions">
          {user ? (
            <div className="site-profile-wrap" ref={profileMenuRef}>
              <button
                type="button"
                className="site-profile-btn"
                aria-expanded={profileOpen}
                aria-controls="site-profile-dropdown"
                aria-label="Account profile"
                onClick={() => setProfileOpen((prev) => !prev)}
              >
                <span aria-hidden="true">{userInitial}</span>
              </button>

              {profileOpen && (
                <div
                  id="site-profile-dropdown"
                  className="site-profile-dropdown"
                  role="region"
                  aria-label="Profile Details"
                >
                  <div className="site-profile-head">
                    <span>SIGNED IN</span>
                    <span className="site-profile-role-badge">{user.role || 'user'}</span>
                  </div>

                  <dl className="site-profile-details">
                    <div className="site-profile-row">
                      <dt>EMAIL</dt>
                      <dd>{user.email}</dd>
                    </div>
                    <div className="site-profile-row">
                      <dt>USER ID</dt>
                      <dd className="site-profile-id">{user.id}</dd>
                    </div>
                    <div className="site-profile-row">
                      <dt>ROLE</dt>
                      <dd>{user.role}</dd>
                    </div>
                  </dl>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      className="site-profile-admin-link"
                      onClick={closeMenus}
                    >
                      Admin Dashboard →
                    </Link>
                  )}

                  <button type="button" className="site-logout-btn" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="site-login-link" onClick={closeMenus}>
                Login
              </Link>
              <Link to="/register" className="site-cta-btn" onClick={closeMenus}>
                Get Started
              </Link>
            </>
          )}

          <button
            type="button"
            className="site-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="site-mobile-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? 'CLOSE' : 'MENU'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="site-mobile-drawer" className="site-mobile-drawer" aria-label="Mobile Primary">
          <Link to="/" aria-current={isCurrent('/')} onClick={closeMenus}>
            Home
          </Link>
          <Link to="/foods" aria-current={isCurrent('/foods')} onClick={closeMenus}>
            Foods
          </Link>
          <Link to="/track" aria-current={isCurrent('/track')} onClick={closeMenus}>
            My Track
          </Link>
          {isAdmin && (
            <Link to="/admin" aria-current={isCurrent('/admin')} onClick={closeMenus}>
              Admin Dashboard
            </Link>
          )}
          {user ? (
            <button type="button" className="site-mobile-logout" onClick={handleLogout}>
              Logout ({user.email})
            </button>
          ) : (
            <>
              <Link to="/login" onClick={closeMenus}>
                Login
              </Link>
              <Link to="/register" onClick={closeMenus}>
                Get Started
              </Link>
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export default Header
