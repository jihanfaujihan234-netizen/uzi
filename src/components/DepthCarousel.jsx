import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import gsap from 'gsap'
import './DepthCarousel.css'

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)
const normalizeItem = item =>
  typeof item === 'string' ? { image: item, alt: '' } : item

export default function DepthCarousel({
  items = [],
  cardWidth = 300,
  cardHeight = 380,
  radius = 18,
  tint = '#05060a',
  depth = 220,
  spread = 90,
  tilt = 22,
  tiltDirection = 'right',
  perspective = 1400,
  visibleCards = 4,
  falloff = 0.2,
  blur = 6,
  duration = 700,
  ease = 'power3.out',
  autoplay = false,
  autoplayDelay = 3200,
  loop = true,
  showControls = false,
  showIndicators = false,
  onChange,
  renderItem,
  ariaLabel = 'Depth carousel',
  className = '',
}) {
  const data = useMemo(
    () => (Array.isArray(items) ? items : []).map(normalizeItem),
    [items],
  )
  const count = data.length

  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const cardRefs = useRef([])
  const overlayRefs = useRef([])

  const posRef = useRef(0)
  const focusRef = useRef(0)
  const tweenRef = useRef(null)
  const scaleRef = useRef(1)
  const cfgRef = useRef({})
  const onChangeRef = useRef(onChange)
  const suppressClickUntilRef = useRef(0)

  const dragRef = useRef(null)
  const wheelTimerRef = useRef(null)
  const autoTimerRef = useRef(null)
  const reducedRef = useRef(false)

  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    cfgRef.current = {
      count,
      depth,
      spread,
      tilt,
      tiltDirection,
      visibleCards,
      falloff,
      blur,
      duration,
      ease,
      loop,
      cardWidth,
      autoplayDelay,
    }
    onChangeRef.current = onChange
  })

  const layout = useCallback(pos => {
    const cfg = cfgRef.current
    const n = cfg.count
    if (!n) return
    const dir = cfg.tiltDirection === 'left' ? -1 : 1
    const sc = scaleRef.current

    for (let i = 0; i < n; i += 1) {
      const el = cardRefs.current[i]
      if (!el) continue

      let d = i - pos
      if (cfg.loop && n > 1) {
        d = ((d % n) + n) % n
        if (d > n / 2) d -= n
      }

      const back = Math.max(0, d)
      const az = Math.abs(d)
      const shown = az <= cfg.visibleCards + 0.5

      const tz = -cfg.depth * d
      const tx = dir * cfg.spread * d
      const ry = dir * cfg.tilt * clamp(d, 0, 1)

      let opacity = d < 0 ? Math.max(0, 1 + d) : 1
      if (!shown) opacity = 0

      const brightness = Math.max(0.15, 1 - back * cfg.falloff)
      const blurPx =
        cfg.blur > 0
          ? Math.min(cfg.blur, (back / Math.max(1, cfg.visibleCards)) * cfg.blur)
          : 0
      const zi = Math.round(2000 - d * 20)

      el.style.transform = `translate(-50%, -50%) scale(${sc}) translateX(${tx.toFixed(2)}px) translateZ(${tz.toFixed(2)}px) rotateY(${ry.toFixed(3)}deg)`
      el.style.opacity = opacity.toFixed(3)
      el.style.filter = `brightness(${brightness.toFixed(3)}) blur(${blurPx.toFixed(2)}px)`
      el.style.zIndex = String(zi)
      el.style.pointerEvents = shown && opacity > 0.05 ? 'auto' : 'none'

      const overlay = overlayRefs.current[i]
      if (overlay) {
        overlay.style.opacity = clamp(back * cfg.falloff * 1.25, 0, 0.86).toFixed(3)
      }
    }
  }, [])

  const notify = useCallback(
    index => {
      setActive(index)
      onChangeRef.current?.(index, data[index])
    },
    [data],
  )

  const tweenTo = useCallback(
    (target, animate) => {
      tweenRef.current?.kill()
      const cfg = cfgRef.current
      const proxy = { p: posRef.current }
      const tweenDuration = animate && !reducedRef.current ? cfg.duration / 1000 : 0
      tweenRef.current = gsap.to(proxy, {
        p: target,
        duration: tweenDuration,
        ease: cfg.ease,
        onUpdate: () => {
          posRef.current = proxy.p
          layout(proxy.p)
        },
        onComplete: () => {
          const n = cfg.count
          if (n > 0) posRef.current = ((posRef.current % n) + n) % n
          layout(posRef.current)
        },
      })
    },
    [layout],
  )

  const setFocus = useCallback(
    (rawIndex, animate = true) => {
      const cfg = cfgRef.current
      const n = cfg.count
      if (!n) return
      const index = cfg.loop ? ((rawIndex % n) + n) % n : clamp(rawIndex, 0, n - 1)
      let delta = index - posRef.current
      if (cfg.loop && n > 1) {
        delta = ((delta % n) + n) % n
        if (delta > n / 2) delta -= n
      }
      tweenTo(posRef.current + delta, animate)
      if (index !== focusRef.current) {
        focusRef.current = index
        notify(index)
      }
    },
    [tweenTo, notify],
  )

  const navigateBy = useCallback(
    step => setFocus(focusRef.current + step, true),
    [setFocus],
  )

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cfg = cfgRef.current
    const needed = cfg.cardWidth + Math.abs(cfg.spread) * 2 + 24
    scaleRef.current = clamp(root.clientWidth / needed, 0.4, 1)
    layout(posRef.current)
  }, [
    layout,
    depth,
    spread,
    tilt,
    tiltDirection,
    visibleCards,
    falloff,
    blur,
    cardWidth,
    cardHeight,
    radius,
    count,
  ])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const observer = new ResizeObserver(entries => {
      const cfg = cfgRef.current
      const needed = cfg.cardWidth + Math.abs(cfg.spread) * 2 + 24
      scaleRef.current = clamp(entries[0].contentRect.width / needed, 0.4, 1)
      layout(posRef.current)
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [layout])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const onWheel = event => {
      const cfg = cfgRef.current
      if (cfg.count < 2) return
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.1) return
      event.preventDefault()
      tweenRef.current?.kill()
      const step = clamp(event.deltaX / (cfg.cardWidth * 0.9), -0.6, 0.6)
      posRef.current += step
      layout(posRef.current)
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current)
      wheelTimerRef.current = setTimeout(
        () => setFocus(Math.round(posRef.current), true),
        130,
      )
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      root.removeEventListener('wheel', onWheel)
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current)
    }
  }, [layout, setFocus])

  const onPointerDown = useCallback(event => {
    if (event.button !== 0 || event.isPrimary === false) return
    const cfg = cfgRef.current
    if (cfg.count < 2) return
    tweenRef.current?.kill()
    suppressClickUntilRef.current = 0
    dragRef.current = {
      x: event.clientX,
      startPos: posRef.current,
      lastX: event.clientX,
      lastT: performance.now(),
      v: 0,
      moved: false,
      id: event.pointerId,
    }
  }, [])

  const onPointerMove = useCallback(
    event => {
      const drag = dragRef.current
      if (!drag) return
      const cfg = cfgRef.current
      const stepPx = Math.max(cfg.cardWidth * 0.55 * scaleRef.current, 40)
      const dx = event.clientX - drag.x
      if (!drag.moved && Math.abs(dx) > 4) {
        drag.moved = true
        rootRef.current?.setPointerCapture(drag.id)
      }
      if (!drag.moved) return
      const now = performance.now()
      const dt = Math.max(now - drag.lastT, 1)
      drag.v = (event.clientX - drag.lastX) / dt
      drag.lastX = event.clientX
      drag.lastT = now
      posRef.current = drag.startPos - dx / stepPx
      layout(posRef.current)
    },
    [layout],
  )

  const onPointerEnd = useCallback(() => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    if (!drag.moved) return
    suppressClickUntilRef.current = performance.now() + 420
    const cfg = cfgRef.current
    const stepPx = Math.max(cfg.cardWidth * 0.55 * scaleRef.current, 40)
    const idle = performance.now() - drag.lastT
    const velocity = idle > 120 ? 0 : drag.v
    const projected = posRef.current - (velocity * 180) / stepPx
    setFocus(Math.round(projected), true)
  }, [setFocus])

  const onClickCapture = useCallback(event => {
    if (performance.now() < suppressClickUntilRef.current) {
      event.preventDefault()
      event.stopPropagation()
      suppressClickUntilRef.current = 0
    }
  }, [])

  const onKeyDown = useCallback(
    event => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        navigateBy(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        navigateBy(1)
      }
    },
    [navigateBy],
  )

  const onCardClick = useCallback(
    index => {
      if (dragRef.current?.moved) return
      setFocus(index, true)
    },
    [setFocus],
  )

  useEffect(() => {
    reducedRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!autoplay || reducedRef.current || count < 2) return undefined
    const root = rootRef.current
    if (!root) return undefined
    let hovered = false
    let focused = false
    const stop = () => {
      if (autoTimerRef.current) clearInterval(autoTimerRef.current)
      autoTimerRef.current = null
    }
    const start = () => {
      stop()
      autoTimerRef.current = window.setInterval(
        () => {
          if (!hovered && !focused && !dragRef.current) navigateBy(1)
        },
        Math.max(cfgRef.current.autoplayDelay, 600),
      )
    }
    const onEnter = () => {
      hovered = true
    }
    const onLeave = () => {
      hovered = false
    }
    const onFocusIn = () => {
      focused = true
    }
    const onFocusOut = () => {
      focused = false
    }
    root.addEventListener('mouseenter', onEnter)
    root.addEventListener('mouseleave', onLeave)
    root.addEventListener('focusin', onFocusIn)
    root.addEventListener('focusout', onFocusOut)
    start()
    return () => {
      stop()
      root.removeEventListener('mouseenter', onEnter)
      root.removeEventListener('mouseleave', onLeave)
      root.removeEventListener('focusin', onFocusIn)
      root.removeEventListener('focusout', onFocusOut)
    }
  }, [autoplay, autoplayDelay, count, navigateBy])

  useEffect(
    () => () => {
      tweenRef.current?.kill()
      if (wheelTimerRef.current) clearTimeout(wheelTimerRef.current)
      if (autoTimerRef.current) clearInterval(autoTimerRef.current)
    },
    [],
  )

  return (
    <div
      ref={rootRef}
      className={`depth-carousel ${className}`.trim()}
      style={{ '--dc-perspective': `${perspective}px` }}
      role="group"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
    >
      <div className="depth-carousel__stage" ref={stageRef}>
        {data.map((item, index) => (
          <div
            key={item.id ?? item.slug ?? index}
            className={`depth-carousel__card${active === index ? ' is-active' : ''}`}
            ref={element => {
              cardRefs.current[index] = element
            }}
            style={{ width: cardWidth, height: cardHeight, borderRadius: radius }}
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
            aria-hidden={active !== index}
            onClick={() => onCardClick(index)}
          >
            {renderItem ? (
              renderItem(item, index, active === index)
            ) : (
              <img
                className="depth-carousel__img"
                src={item.image}
                alt={item.alt || ''}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            )}
            <span
              className="depth-carousel__tint"
              ref={element => {
                overlayRefs.current[index] = element
              }}
              style={{ background: tint }}
            />
          </div>
        ))}
      </div>

      {showControls && count > 1 ? (
        <>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--prev"
            aria-label="Previous slide"
            onClick={() => navigateBy(-1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M15 5l-7 7 7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="depth-carousel__arrow depth-carousel__arrow--next"
            aria-label="Next slide"
            onClick={() => navigateBy(1)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M9 5l7 7-7 7"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </>
      ) : null}

      {showIndicators && count > 1 ? (
        <div className="depth-carousel__dots" role="tablist" aria-label="Slides">
          {data.map((item, index) => (
            <button
              key={item.id ?? item.slug ?? index}
              type="button"
              role="tab"
              aria-selected={active === index}
              aria-label={`Go to slide ${index + 1}`}
              className={`depth-carousel__dot${active === index ? ' is-active' : ''}`}
              onClick={() => setFocus(index, true)}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
