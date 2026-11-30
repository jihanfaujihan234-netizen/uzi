import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, Code, Trophy } from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { awards, certificates, projects } from '../data/site'
import CardSwap, { Card } from './CardSwap'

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

  const galleryAreaHeight = clamp(
    isMobile ? 500 : isTablet ? 560 : 600,
    420,
    Math.max(420, Math.round(viewport.height * 0.7)),
  )

  const projectCardWidth = isMobile
    ? Math.min(viewport.width - 56, 300)
    : isTablet
      ? 340
      : 420
  const projectCardHeight = isMobile ? 410 : isTablet ? 430 : 450

  const certCardWidth = isMobile
    ? Math.min(viewport.width - 72, 320)
    : isTablet
      ? 420
      : 500
  const certCardHeight = isMobile ? 280 : isTablet ? 320 : 360

  const cardWidth = isProjects ? projectCardWidth : certCardWidth
  const cardHeight = isProjects ? projectCardHeight : certCardHeight

  const handleDetailsClick = event => {
    const slot = event.currentTarget.closest('.card-swap-slot')
    if (slot && !slot.hasAttribute('data-front')) {
      event.preventDefault()
    }
  }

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

      <div className="pf-depth-wrap" style={{ height: galleryAreaHeight }}>
        {items.length > 0 ? (
          <CardSwap
            key={activeTab}
            className="pf-cardswap"
            width={cardWidth}
            height={cardHeight}
            cardDistance={isMobile ? 40 : isTablet ? 52 : 64}
            verticalDistance={isMobile ? 36 : isTablet ? 46 : 56}
            depth={isMobile ? 70 : 90}
            skewAmount={isMobile ? 4 : 6}
            visibleCards={isMobile ? 3 : isTablet ? 3 : 4}
            delay={4000}
            pauseOnHover
            cardRadius={18}
            theme="light"
          >
            {isProjects
              ? items.map(project => (
                  <Card key={project.slug} className="pf-cardswap-card">
                    <article className="pf-depth-project">
                      <div className="pf-card-media">
                        <img
                          src={project.image}
                          alt={project.title}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                        />
                        {project.tech?.length > 0 ? (
                          <div className="pf-card-tech">
                            {project.tech.slice(0, 3).map(tech => (
                              <span key={tech}>{tech}</span>
                            ))}
                            {project.tech.length > 3 ? (
                              <span className="pf-card-tech-more">
                                +{project.tech.length - 3}
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                      <div className="pf-card-body">
                        <h3>{project.title}</h3>
                        <p>{project.short}</p>
                        <Link
                          className="pf-details"
                          to={`/project/${project.slug}`}
                          onClick={handleDetailsClick}
                        >
                          Details
                          <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  </Card>
                ))
              : items.map((item, index) => (
                  <Card key={item.id ?? index} className="pf-cardswap-card">
                    <div className="pf-depth-cert">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    </div>
                  </Card>
                ))}
          </CardSwap>
        ) : (
          <p className="pf-empty">Belum ada data untuk kategori ini.</p>
        )}
      </div>
    </section>
  )
}
