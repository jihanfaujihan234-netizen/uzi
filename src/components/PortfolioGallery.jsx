import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, Code, Trophy } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { awards, certificates, projects } from '../data/site'
import DepthCarousel from './DepthCarousel'

const TABS = [
  { id: 'projects', label: 'Projects', icon: Code },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'awards', label: 'Awards', icon: Trophy },
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

const getViewport = () =>
  typeof window === 'undefined'
    ? { width: 1440, height: 900 }
    : { width: window.innerWidth, height: window.innerHeight }

export default function PortfolioGallery() {
  const { activeTab, goToTab } = usePortfolio()
  const [viewport, setViewport] = useState(getViewport)

  useEffect(() => {
    let frame = 0
    const handleResize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setViewport(getViewport()))
    }
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(frame)
    }
  }, [])

  const items =
    activeTab === 'certificates'
      ? certificates
      : activeTab === 'awards'
        ? awards
        : projects

  const isProjects = activeTab === 'projects'
  const isMobile = viewport.width < 640
  const isTablet = viewport.width < 1024

  const carouselHeight = clamp(
    isMobile ? 480 : isTablet ? 500 : 520,
    360,
    Math.max(360, Math.round(viewport.height * 0.62)),
  )

  const projectCardWidth = isMobile
    ? Math.min(viewport.width - 56, 300)
    : isTablet
      ? 340
      : 420
  const projectCardHeight = Math.min(
    isMobile ? 410 : isTablet ? 430 : 450,
    carouselHeight - 48,
  )

  const baseCertWidth = isMobile
    ? Math.min(viewport.width - 48, 360)
    : isTablet
      ? 440
      : 500
  const certHeightFromWidth = Math.round((baseCertWidth - 24) / 1.4 + 24)
  const certCardHeight = Math.min(certHeightFromWidth, carouselHeight - 40)
  const certCardWidth =
    certCardHeight < certHeightFromWidth
      ? Math.round((certCardHeight - 24) * 1.4 + 24)
      : baseCertWidth

  const cardWidth = isProjects ? projectCardWidth : certCardWidth
  const cardHeight = isProjects ? projectCardHeight : certCardHeight
  const depth = isMobile ? 120 : isTablet ? 180 : 220
  const spread = isMobile ? 28 : isTablet ? 64 : 90
  const tilt = isMobile ? 14 : isTablet ? 20 : 22
  const visibleCards = isMobile ? 1 : isTablet ? 2 : 4
  const blur = isMobile ? 4 : 6

  const renderItem = useCallback(
    (item, index, isActive) => {
      if (!isProjects) {
        return (
          <div className="pf-depth-cert" data-slide-index={index}>
            <img
              src={item.image}
              alt={item.alt}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        )
      }

      return (
        <article className="pf-depth-project" data-slide-index={index}>
          <div className="pf-card-media">
            <img
              src={item.image}
              alt={item.title}
              loading="lazy"
              decoding="async"
              draggable={false}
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
            <Link
              className={`pf-details${isActive ? '' : ' is-inactive'}`}
              to={`/project/${item.slug}`}
              tabIndex={isActive ? 0 : -1}
              onClick={event => event.stopPropagation()}
            >
              Details
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </article>
      )
    },
    [isProjects],
  )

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

      <div className="pf-depth-wrap" style={{ height: carouselHeight }}>
        {items.length > 0 ? (
          <DepthCarousel
            key={activeTab}
            items={items}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            radius={18}
            tint="#0b1220"
            depth={depth}
            spread={spread}
            tilt={tilt}
            tiltDirection="right"
            perspective={1400}
            visibleCards={visibleCards}
            falloff={0.2}
            blur={blur}
            autoplay
            autoplayDelay={4200}
            loop
            renderItem={renderItem}
            ariaLabel={`Galeri ${activeLabel}`}
            className="pf-depth-carousel"
          />
        ) : (
          <p className="pf-empty">Belum ada data untuk kategori ini.</p>
        )}
      </div>
    </section>
  )
}
