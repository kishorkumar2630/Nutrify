import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import heroBowlImg from '../assets/hero-bowl.jpg'
import nutrientPlateImg from '../assets/nutrient-plate.jpg'
import footerGreensImg from '../assets/footer-greens.jpg'
import './Home.css'

const MACRO_SPECS = [
  { label: 'CALORIES', value: 'Total energy intake (kcal)' },
  { label: 'PROTEIN', value: 'Muscle repair & daily amino support (g)' },
  { label: 'CARBS', value: 'Primary fuel & daily energy (g)' },
  { label: 'FATS', value: 'Essential lipids & energy density (g)' },
  { label: 'FIBER', value: 'Digestive & metabolic balance (g)' },
  { label: 'SUGAR', value: 'Simple carbohydrate tracking (g)' },
  { label: 'SATURATED FAT', value: 'Saturated lipid intake monitoring (g)' },
  { label: 'CHOLESTEROL', value: 'Dietary cholesterol measurement (mg)' },
]

const MINERAL_VITAMIN_SPECS = [
  { label: 'SODIUM', value: 'Electrolyte & hydration balance (mg)' },
  { label: 'POTASSIUM', value: 'Cellular & cardiovascular support (mg)' },
  { label: 'VITAMIN C', value: 'Antioxidant & immune support (mg)' },
  { label: 'CALCIUM', value: 'Bone & structural mineral intake (mg)' },
  { label: 'IRON', value: 'Oxygen transport & vitality (mg)' },
]

const DIET_SPECS = [
  { label: 'VEGETARIAN', value: 'Plant-based & dairy-friendly entries' },
  { label: 'NON-VEGETARIAN', value: 'Poultry, seafood, meat & egg entries' },
]

const WORKFLOW_CARDS = [
  {
    code: '01',
    title: 'SEARCH FOODS',
    accent: 'green',
    desc: 'Look up foods by name with instant macro, vitamin, and mineral profiles.',
  },
  {
    code: '02',
    title: 'LOG DAILY MEALS',
    accent: 'light',
    desc: 'Record exact serving quantities into your personal food track log.',
  },
  {
    code: '03',
    title: 'TRACK BY DATE',
    accent: 'charcoal',
    desc: 'Review everything you ate on any calendar date in one clean view.',
  },
]

const FAQ_ITEMS = [
  {
    num: '01',
    question: 'How Do I Start Tracking My Daily Meals With Nutrify?',
    answer:
      'Create your account on the Register page with your name, age, email, password, height, and weight. Once registered, you can sign in and log foods with exact serving quantities.',
  },
  {
    num: '02',
    question: 'Which Nutrients Are Tracked For Every Food Item?',
    answer:
      'Nutrify tracks macros (Calories, Protein, Carbs, Fats, Fiber, Sugar, Saturated Fat, Cholesterol), minerals and vitamins (Sodium, Potassium, Vitamin C, Calcium, Iron), and diet types (Vegetarian & Non-Vegetarian).',
  },
  {
    num: '03',
    question: 'Can I Review My Food Logs From Previous Dates?',
    answer:
      'Yes. Each meal log is saved with its calendar date so you can inspect your full nutrition log by date or view your complete personal history.',
  },
  {
    num: '04',
    question: 'Do I Need To Enter My Height And Weight During Registration?',
    answer:
      'Yes. Your age, height, and weight are stored in your user profile alongside your credentials so your baseline nutrition metrics stay attached to your account.',
  },
]

const ORBIT_SATELLITES = [
  { key: 'leaf', rx: 168, ry: 40, z0: 66, az: 16, omega: 0.72, phi: 0.25 },
  { key: 'avocado', rx: 178, ry: 46, z0: 62, az: 18, omega: 0.64, phi: 2.35 },
  { key: 'macro', rx: 150, ry: 36, z0: 76, az: 14, omega: 0.58, phi: 4.35 },
]

function Home() {
  const navigate = useNavigate()
  const heroRef = useRef(null)
  const stageRef = useRef(null)
  const bowlScrollRef = useRef(null)
  const bowlTiltRef = useRef(null)
  const shadowRef = useRef(null)
  const circleBadgeRef = useRef(null)
  const leafBadgeRef = useRef(null)
  const pillGreenRef = useRef(null)
  const pillBerryRef = useRef(null)
  const satRefs = useRef([])
  const reducedMotionRef = useRef(false)

  const physicsRef = useRef({
    thetaX: 0,
    thetaY: 0,
    velX: 0,
    velY: 0,
    targetX: 0,
    targetY: 0,
    active: false,
    scrollProgress: 0,
  })

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mediaQuery.matches

    const resetStaticTransforms = () => {
      if (bowlScrollRef.current) bowlScrollRef.current.style.transform = ''
      if (bowlTiltRef.current) bowlTiltRef.current.style.transform = ''
      if (shadowRef.current) {
        shadowRef.current.style.transform = ''
        shadowRef.current.style.opacity = ''
      }
      if (circleBadgeRef.current) circleBadgeRef.current.style.transform = ''
      if (leafBadgeRef.current) leafBadgeRef.current.style.transform = ''
      if (pillGreenRef.current) pillGreenRef.current.style.transform = ''
      if (pillBerryRef.current) pillBerryRef.current.style.transform = ''
      satRefs.current.forEach((el) => {
        if (el) {
          el.style.transform = ''
          el.style.zIndex = ''
        }
      })
    }

    const updateScroll = () => {
      physicsRef.current.scrollProgress = Math.min(Math.max(window.scrollY / 650, 0), 1)
    }

    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })

    let rafId = null
    let lastTime = performance.now()
    const startTime = lastTime

    const step = (now) => {
      if (reducedMotionRef.current) {
        rafId = null
        return
      }

      const dt = Math.min((now - lastTime) / 1000, 0.032)
      lastTime = now
      const t = (now - startTime) / 1000

      const s = physicsRef.current
      const k = 140
      const c = 18

      const ax = -k * (s.thetaX - s.targetX) - c * s.velX
      const ay = -k * (s.thetaY - s.targetY) - c * s.velY
      s.velX += ax * dt
      s.velY += ay * dt
      s.thetaX += s.velX * dt
      s.thetaY += s.velY * dt

      const easedScroll = Math.sin((s.scrollProgress * Math.PI) / 2)
      const hoverScale = s.active ? 1.035 : 1

      if (bowlScrollRef.current) {
        const scrollY = (easedScroll * 34).toFixed(2)
        const scrollYaw = (easedScroll * 8.5).toFixed(2)
        const scrollScale = (1 + easedScroll * 0.035).toFixed(4)
        bowlScrollRef.current.style.transform = `translate3d(0, ${scrollY}px, ${(
          easedScroll * 10
        ).toFixed(2)}px) rotateZ(${scrollYaw}deg) scale(${scrollScale})`
      }

      if (bowlTiltRef.current) {
        bowlTiltRef.current.style.transform = `rotateX(${s.thetaX.toFixed(
          3
        )}deg) rotateY(${s.thetaY.toFixed(3)}deg) scale(${hoverScale})`
      }

      if (shadowRef.current) {
        const shadowX = (-s.thetaY * 1.45).toFixed(2)
        const shadowY = (s.thetaX * 0.65 + easedScroll * 18 * 0.6).toFixed(2)
        const shadowScaleX = Math.max(
          0.76,
          1 - Math.abs(s.thetaY) * 0.008 - easedScroll * 0.08 * 0.6
        ).toFixed(3)
        const shadowOpacity = Math.max(
          0.35,
          0.88 - Math.abs(s.thetaX) * 0.012 - easedScroll * 0.22
        ).toFixed(3)
        shadowRef.current.style.transform = `translate3d(${shadowX}px, ${shadowY}px, -60px) scaleX(${shadowScaleX})`
        shadowRef.current.style.opacity = shadowOpacity
      }

      const normX = s.thetaY / 16
      const normY = -s.thetaX / 16

      if (circleBadgeRef.current) {
        const bx = (normX * 26).toFixed(2)
        const by = (normY * 20 - easedScroll * 22 * 1.35).toFixed(2)
        const bz = (52 + easedScroll * 18 * 1.35).toFixed(2)
        circleBadgeRef.current.style.transform = `translate3d(${bx}px, ${by}px, ${bz}px)`
      }

      if (leafBadgeRef.current) {
        const lx = (-normX * 22).toFixed(2)
        const ly = (-normY * 18 + easedScroll * 16 * 1.35).toFixed(2)
        const lz = (44 + easedScroll * 14 * 1.35).toFixed(2)
        leafBadgeRef.current.style.transform = `translate3d(${lx}px, ${ly}px, ${lz}px)`
      }

      if (pillGreenRef.current) {
        pillGreenRef.current.style.transform = `translate3d(${(normX * 18).toFixed(2)}px, ${(
          normY * 12
        ).toFixed(2)}px, 0)`
      }

      if (pillBerryRef.current) {
        pillBerryRef.current.style.transform = `translate3d(${(normX * 12).toFixed(2)}px, ${(
          normY * 9
        ).toFixed(2)}px, 0)`
      }

      const stageWidth = stageRef.current?.clientWidth || 440
      const orbitScale = Math.min(1, Math.max(0.62, stageWidth / 440))

      ORBIT_SATELLITES.forEach((sat, index) => {
        const el = satRefs.current[index]
        if (!el) return
        const phase = sat.omega * t + sat.phi
        const sinPhase = Math.sin(phase)
        const x = sat.rx * orbitScale * Math.cos(phase) + normX * 14
        const y =
          sat.ry * orbitScale * Math.sin(2 * sat.omega * t + sat.phi) +
          normY * 10 -
          easedScroll * 16 * 1.35
        const z = sat.z0 + sat.az * sinPhase + easedScroll * 20 * 1.35
        const scale = 1 + 0.08 * sinPhase
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(
          2
        )}px) scale(${scale.toFixed(3)})`
        el.style.zIndex = sinPhase >= 0 ? '6' : '2'
      })

      rafId = window.requestAnimationFrame(step)
    }

    const handleMotionChange = (e) => {
      reducedMotionRef.current = e.matches
      if (e.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId)
          rafId = null
        }
        resetStaticTransforms()
      } else if (rafId === null) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(step)
      }
    }

    mediaQuery.addEventListener('change', handleMotionChange)
    if (!reducedMotionRef.current) {
      rafId = window.requestAnimationFrame(step)
    }

    return () => {
      window.removeEventListener('scroll', updateScroll)
      mediaQuery.removeEventListener('change', handleMotionChange)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [])

  const handleHeroMouseMove = (e) => {
    if (reducedMotionRef.current) return
    const el = heroRef.current
    if (!el) return

    const rect = el.getBoundingClientRect()
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))

    physicsRef.current.targetX = Math.max(-16, Math.min(16, -ny * 16))
    physicsRef.current.targetY = Math.max(-16, Math.min(16, nx * 16))
    physicsRef.current.active = true
  }

  const handleHeroMouseLeave = () => {
    physicsRef.current.targetX = 0
    physicsRef.current.targetY = 0
    physicsRef.current.active = false
  }

  const goTo = (path) => {
    navigate(path)
  }

  return (
    <div className="nutrify-page">
      <main>
        {/* Section 1: Hero Split Editorial Grid */}
        <section
          ref={heroRef}
          id="home"
          className="hero-section"
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
        >
          <div className="hero-grid">
            <div className="hero-visual-col">
              <div className="hero-top-tag">
                <span>FRESH STUDIO / DAILY LOG</span>
              </div>

              <div className="hero-badge-parallax" ref={circleBadgeRef} aria-hidden="true">
                <div className="hero-badge-circle">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                    <path
                      d="M19 5C12 5 6.8 9.2 6 17C5.9 17.7 6.5 18.2 7.1 18.1C14.8 17.2 19 12 19 5Z"
                      fill="#FFFFFF"
                    />
                    <path
                      d="M7.5 16.8L16 8.5"
                      stroke="#2E7D32"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span>100%</span>
                </div>
              </div>

              <div className="hero-leaf-parallax" ref={leafBadgeRef} aria-hidden="true">
                <div className="hero-leaf-badge">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                    <path
                      d="M20 4C11.5 4 5.5 9.2 4.5 18.5C4.4 19.2 4.9 19.7 5.6 19.6C14.8 18.6 20 12.6 20 4Z"
                      fill="#2E7D32"
                    />
                  </svg>
                  <span>WHOLE GREENS</span>
                </div>
              </div>

              <div className="hero-bowl-stage" ref={stageRef}>
                {/* Layer 1: Dynamic Ground Contact Shadow (Z = -60px) */}
                <div className="hero-bowl-ground-shadow" ref={shadowRef} aria-hidden="true" />

                {/* Layer 2: Primary 3D Bowl Layer (Z = 20px) */}
                <div className="hero-bowl-scroll" ref={bowlScrollRef}>
                  <div className="hero-bowl-tilt" ref={bowlTiltRef}>
                    <div className="hero-bowl-entrance">
                      <div className="hero-bowl-frame">
                        <div className="hero-bowl-3d-layer">
                          <img
                            src="/hero-bowl-3d.png"
                            alt="3D three-quarter studio bowl overflowing with sliced avocado, baby spinach leaves, edamame beans, cucumber ribbons, roasted chickpeas, and toasted sesame seeds"
                            className="hero-bowl-3d-png"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Layer 3: Trigonometric Satellite Orbitals (Z = 55px to 85px) */}
                <div className="hero-orbit-ring" aria-hidden="true">
                  <div
                    className="hero-satellite sat-leaf"
                    ref={(el) => {
                      satRefs.current[0] = el
                    }}
                  >
                    <img src="/food-spinach.png" alt="" />
                  </div>
                  <div
                    className="hero-satellite sat-avocado"
                    ref={(el) => {
                      satRefs.current[1] = el
                    }}
                  >
                    <img src="/food-avocado.png" alt="" />
                  </div>
                  <div
                    className="hero-satellite sat-macro"
                    ref={(el) => {
                      satRefs.current[2] = el
                    }}
                  >
                    <span className="sat-macro-dot" />
                    <span>420 kcal • 28g P</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hero-copy-col">
              <div className="hero-meta-top">
                <span>PRECISION FOOD TRACKING</span>
                <span>EST. 2026</span>
              </div>

              <div className="hero-headline-wrap">
                <h1 className="hero-headline">
                  <span className="headline-line">SMART</span>
                  <span className="headline-line">NUTRITION</span>
                  <span className="headline-line headline-accent">DAILY TRACKING</span>
                </h1>

                <span className="floating-pill-wrap" ref={pillGreenRef}>
                  <span className="floating-pill pill-green">AVOCADO + GREENS</span>
                </span>
                <span className="floating-pill-wrap" ref={pillBerryRef}>
                  <span className="floating-pill pill-berry">KCAL + MACROS</span>
                </span>
              </div>

              <div className="hero-bottom-split">
                <p className="hero-subtitle">
                  Track every calorie, macro, and micronutrient in your daily meals with a crisp,
                  distraction-free log built around real nutrition data.
                </p>

                <div className="hero-mini-card">
                  <div className="mini-card-head">
                    <span>DAILY OVERVIEW</span>
                    <span className="mini-card-badge">LIVE LOG</span>
                  </div>
                  <p className="mini-card-stat">15+ NUTRIENTS</p>
                  <button
                    type="button"
                    className="mini-card-btn"
                    onClick={() => goTo('/register')}
                  >
                    START LOGGING →
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="hero-footer-bar">
            <span>Nutrify Tracker</span>
            <span>Built For Daily Wellness</span>
            <a href="#goals" className="scroll-link">
              Scroll Down ↓
            </a>
          </div>
        </section>

        {/* Section 2: Bold Typography + Visual Cards */}
        <section id="goals" className="goals-section">
          <div className="goals-top-grid">
            <div className="goals-headline-col">
              <h2 className="goals-headline">
                THE DAILY{' '}
                <span className="inline-thumb-pill" aria-hidden="true">
                  <img src={heroBowlImg} alt="" />
                </span>{' '}
                NUTRITION TRACKER FOR YOUR GOALS.
              </h2>

              <p className="goals-desc">
                Built for everyday consistency. Nutrify keeps your food search, macro breakdown,
                and date-by-date meal logs structured in one straightforward workflow.
              </p>

              <div className="category-pills" aria-label="Tracked Nutrient Categories">
                <span>CALORIES</span>
                <span>PROTEIN</span>
                <span>CARBS</span>
                <span>FATS</span>
                <span className="pill-highlight">VITAMINS &amp; MINERALS</span>
              </div>
            </div>

            <div className="goals-cards-col">
              <div className="editorial-card card-light">
                <div className="card-index">01 / ENERGY &amp; MACROS</div>
                <h3>BALANCED FUEL</h3>
                <p>Monitor Calories, Protein, Carbs, Fats, Fiber, and Sugar across every meal.</p>
              </div>
              <div className="editorial-card card-dark">
                <div className="card-index">02 / ESSENTIAL MICROS</div>
                <h3>VITAMIN &amp; MINERAL CLARITY</h3>
                <p>Keep Sodium, Potassium, Vitamin C, Calcium, and Iron visible every day.</p>
              </div>
            </div>
          </div>

          <div className="goals-pillars-row">
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                ●
              </span>
              <div>
                <h3>CLEAN FOOD DATABASE</h3>
                <p>Structured vegetarian and non-vegetarian food profiles ready to log.</p>
              </div>
            </div>
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                ▲
              </span>
              <div>
                <h3>EXACT SERVING QUANTITIES</h3>
                <p>Record precise meal portions directly into your daily personal track.</p>
              </div>
            </div>
            <div className="pillar-item">
              <span className="pillar-icon" aria-hidden="true">
                ■
              </span>
              <div>
                <h3>DATE-BASED HISTORY</h3>
                <p>Inspect meals logged for today or look back at any specific date.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Nutrient Specs Table */}
        <section id="nutrients" className="specs-section" aria-labelledby="specs-heading">
          <div className="specs-grid">
            <div className="specs-visual-col">
              <div className="specs-badge-row">
                <span className="specs-dark-badge">SCHEMA VERIFIED</span>
                <span className="specs-code">NUTRIENT PROFILE</span>
              </div>
              <div className="specs-plate-frame">
                <img
                  src={nutrientPlateImg}
                  alt="Stoneware dish with sliced avocado, baby kale, chickpeas, roasted sweet potato, and pumpkin seeds"
                  className="specs-plate-img"
                />
              </div>
            </div>

            <div className="specs-table-col">
              <div className="specs-header-row">
                <h2 id="specs-heading" className="specs-title">
                  FOOD NUTRIENT SPECS
                </h2>
                <span className="specs-subtitle">EXACT FOOD SCHEMA FIELDS</span>
              </div>

              <div className="spec-group">
                <div className="spec-group-header">
                  <h3>MACROS</h3>
                  <span className="spec-dot" aria-hidden="true" />
                </div>
                <dl className="spec-rows">
                  {MACRO_SPECS.map((item) => (
                    <div key={item.label} className="spec-row">
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="spec-group">
                <div className="spec-group-header">
                  <h3>MINERALS &amp; VITAMINS</h3>
                  <span className="spec-dot" aria-hidden="true" />
                </div>
                <dl className="spec-rows">
                  {MINERAL_VITAMIN_SPECS.map((item) => (
                    <div key={item.label} className="spec-row">
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="spec-group">
                <div className="spec-group-header">
                  <h3>DIET TYPES</h3>
                  <span className="spec-dot" aria-hidden="true" />
                </div>
                <dl className="spec-rows">
                  {DIET_SPECS.map((item) => (
                    <div key={item.label} className="spec-row">
                      <dt>{item.label}</dt>
                      <dd>{item.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: WHY NUTRIFY? + 3 Feature Cards */}
        <section id="workflow" className="why-section" aria-labelledby="why-heading">
          <div className="why-grid">
            <div className="why-main-col">
              <div className="why-copy-block">
                <h2 id="why-heading" className="why-headline">
                  WHY NUTRIFY<span className="why-qmark">?</span>
                </h2>
                <p className="why-desc">
                  Tracking nutrition should never feel like navigating cluttered spreadsheets. Nutrify
                  focuses on fast food lookup, clean portion logging, and reliable daily history so
                  staying consistent is effortless.
                </p>
              </div>

              <div className="workflow-cards-grid">
                {WORKFLOW_CARDS.map((card) => (
                  <article key={card.code} className={`workflow-card accent-${card.accent}`}>
                    <div className="workflow-card-top">
                      <span className="workflow-code">{card.code}</span>
                      <span className="workflow-tag">NUTRIFY</span>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                  </article>
                ))}
              </div>
            </div>

            <div className="why-side-col">
              <div className="why-side-frame">
                <img
                  src={heroBowlImg}
                  alt="Fresh greens and avocado bowl detail"
                  className="why-side-img"
                />
                <div className="why-side-caption">
                  <span>REAL FOODS</span>
                  <strong>EVERY MEAL LOGGED</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: FAQ Accordion */}
        <section className="faq-section" aria-labelledby="faq-heading">
          <div className="faq-grid">
            <div className="faq-left-col">
              <h2 id="faq-heading" className="faq-title">
                FAQ&apos;S
              </h2>
              <div className="faq-thumb-box">
                <img
                  src={nutrientPlateImg}
                  alt="Balanced meal dish with greens, avocado, and roasted chickpeas"
                  className="faq-thumb-img"
                />
              </div>
            </div>

            <div className="faq-list-col">
              {FAQ_ITEMS.map((item, idx) => (
                <details key={item.num} className="faq-item" open={idx === 0}>
                  <summary className="faq-summary">
                    <span className="faq-num">{item.num}</span>
                    <span className="faq-question">{item.question}</span>
                    <span className="faq-marker" aria-hidden="true" />
                  </summary>
                  <div className="faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>

          <div className="faq-cta-strip">
            <span className="strip-label">READY TO LOG YOUR MEALS?</span>
            <span className="strip-arrows" aria-hidden="true">
              &gt;&gt;
            </span>
            <button
              type="button"
              className="strip-cta-btn"
              onClick={() => goTo('/register')}
            >
              REGISTER NOW
            </button>
          </div>
        </section>
      </main>

      {/* Section 6: Dark Footer CTA Banner */}
      <footer className="footer-cta-banner">
        <div className="footer-banner-inner">
          <div className="footer-banner-top">
            <span className="footer-eyebrow">DAILY NUTRITION &amp; MACRO LOGGING</span>
            <span className="footer-tag">NUTRIFY APP</span>
          </div>

          <h2 className="footer-big-title">START TRACKING TODAY</h2>

          <div className="footer-visual-wrap">
            <img
              src={footerGreensImg}
              alt="Overhead fresh green superfoods including avocado, spinach leaves, green apple, broccoli, and lime on dark charcoal"
              className="footer-greens-img"
            />
          </div>

          <div className="footer-action-row">
            <button
              type="button"
              className="footer-cta-btn"
              onClick={() => goTo('/register')}
            >
              CREATE FREE ACCOUNT
            </button>
          </div>

          <div className="footer-bottom-grid">
            <div className="footer-brand-block">
              <span className="footer-brand-name">NUTRIFY</span>
              <p>Swiss-clean daily calorie, macro, and micronutrient tracking.</p>
            </div>

            <nav className="footer-nav" aria-label="Footer">
              <Link to="/">Home</Link>
              <Link to="/foods">Foods</Link>
              <Link to="/track">My Track</Link>
              <Link to="/register">Register</Link>
            </nav>

            <div className="footer-copy">
              <span>© {new Date().getFullYear()} Nutrify. All rights reserved.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default Home
