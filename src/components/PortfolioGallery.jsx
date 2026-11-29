import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Code,
  Trophy,
} from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { awards, certificates, projects } from '../data/site'

const TABS = [
  { id: 'projects', label: 'Projects', icon: Code },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'awards', label: 'Awards', icon: Trophy },
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const pad = value => String(value).padStart(2, '0')

export default function PortfolioGallery() {
  const carouselRef = useRef(null)
  const trackRef = useRef(null)
  const indexRef = useRef(0)
  const swipeRef = useRef(null)
  const { activeTab, goToTab } = usePortfolio()

  const [activeIndex, setActiveIndex] = useState(0)
  const [lastTab, setLastTab] = useState(activeTab)

  if (lastTab !== activeTab) {
    setLastTab(activeTab)
    setActiveIndex(0)
  }

  const items =
    activeTab === 'certificates'
      ? certificates
      : activeTab === 'awards'
        ? awards
        : projects
  const count = items.length

  const goTo = useCallback(
    step => {
      setActiveIndex(current =>
        clamp(current + step, 0, Math.max(0, count - 1)),
      )
    },
    [count],
  )

  const applyTransform = useCallback(() => {
    const carousel = carouselRef.current
    const track = trackRef.current
    if (!carousel || !track) return

    const card = track.firstElementChild
    if (!card) {
      track.style.transform = 'translate3d(0px, 0px, 0px)'
      return
    }

    const cardWidth = card.getBoundingClientRect().width
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0
    const offset = indexRef.current * (cardWidth + gap)
    const x = carousel.clientWidth / 2 - (offset + cardWidth / 2)
    track.style.transform = `translate3d(${x}px, 0px, 0px)`
  }, [])

  useLayoutEffect(() => {
    indexRef.current = activeIndex
    applyTransform()
  }, [activeIndex, activeTab, count, applyTransform])

  useLayoutEffect(() => {
    const carousel = carouselRef.current
    if (!carousel) return undefined

    const observer = new ResizeObserver(applyTransform)
    observer.observe(carousel)
    window.addEventListener('resize', applyTransform)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', applyTransform)
    }
  }, [applyTransform])

  const handleKeyDown = event => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(1)
    }
  }

  const handlePointerDown = event => {
    if (event.pointerType !== 'touch') return
    swipeRef.current = { x: event.clientX, y: event.clientY }
  }

  const handlePointerUp = event => {
    const start = swipeRef.current
    swipeRef.current = null
    if (!start || event.pointerType !== 'touch') return

    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return

    goTo(dx < 0 ? 1 : -1)
  }

  const activeLabel =
    TABS.find(tab => tab.id === activeTab)?.label ?? 'Portofolio'

  return (
    <section id="Portofolio-Gallery" className="pf-gallery">
      <div className="pf-header">
        <h2 className="pf-title">Portofolio</h2>
        <div className="pf-tabs" role="tablist" aria-label="Kategori portofolio">
          {TABS.map(tab => {
            const Icon = tab.icon
            const selected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`pf-tab${selected ? ' is-active' : ''}`}
                onClick={() => goToTab(tab.id)}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="pf-carousel"
        ref={carouselRef}
        role="region"
        aria-roledescription="carousel"
        aria-label={`Galeri ${activeLabel}`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        {count > 0 ? (
          <div className="pf-track" ref={trackRef}>
            {items.map((item, index) =>
              activeTab === 'projects' ? (
                <article
                  className={`pf-card${index === activeIndex ? ' is-active' : ''}`}
                  key={item.slug}
                >
                  <div className="pf-card-media">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                    />
                    {item.tech?.length > 0 ? (
                      <div className="pf-card-tech">
                        {item.tech.slice(0, 3).map(tech => (
                          <span key={tech}>{tech}</span>
                        ))}
                        {item.tech.length > 3 ? (
                          <span className="pf-card-tech-more">
                            +{item.tech.length - 3}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="pf-card-body">
                    <h3>{item.title}</h3>
                    <p>{item.short}</p>
                    <Link className="pf-details" to={`/project/${item.slug}`}>
                      Details
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ) : (
                <article
                  className={`pf-card pf-card--image${index === activeIndex ? ' is-active' : ''}`}
                  key={item.id}
                >
                  <div className="pf-card-media">
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </article>
              ),
            )}
          </div>
        ) : (
          <p className="pf-empty">Belum ada data untuk kategori ini.</p>
        )}
      </div>

      {count > 0 ? (
        <div className="pf-controls">
          <button
            type="button"
            className="pf-control"
            aria-label="Kartu sebelumnya"
            onClick={() => goTo(-1)}
            disabled={activeIndex === 0}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>

          <span className="pf-counter" aria-live="polite">
            <span className="pf-counter-current">{pad(activeIndex + 1)}</span>
            <span className="pf-counter-divider" aria-hidden="true">
              /
            </span>
            <span>{pad(count)}</span>
          </span>

          <button
            type="button"
            className="pf-control"
            aria-label="Kartu berikutnya"
            onClick={() => goTo(1)}
            disabled={activeIndex >= count - 1}
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </section>
  )
}
