import { useState, useEffect } from 'react'
import './Navbar.css'
import { Link } from 'react-router-dom'

function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
      setIsMobileMenuOpen(false)
    }
  }

  const navLinks = [
    { label: 'Accueil', id: 'hero' },
    { label: 'Fonctionnalités', id: 'features' },
    { label: 'Parents', id: 'parents' },
    { label: 'Enseignants', id: 'teachers' },
    { label: 'Partenaires', id: 'equipe' },
  ]

  return (
    <nav className={`navbar ${isScrolled ? 'navbar--scrolled' : ''}`}>
      <div className="navbar__container container">
        <a href="#hero" className="navbar__logo" onClick={(e) => {
          e.preventDefault()
          scrollToSection('hero')
        }}>
          <span className="navbar__logo-icon">م</span>
          <span className="navbar__logo-text">Mo3allim<span className="navbar__logo-ai">AI</span></span>
        </a>

        <div className={`navbar__menu ${isMobileMenuOpen ? 'navbar__menu--open' : ''}`}>
          <ul className="navbar__links">
            {navLinks.map((link) => (
              <li key={link.id}>
                <button
                  className="navbar__link"
                  onClick={() => scrollToSection(link.id)}
                >
                  {link.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="navbar__actions">
            <Link
  to="/login"
  className="navbar__btn navbar__btn--secondary"
>
  Se connecter
</Link>
            <Link
  to="/register"
  className="navbar__btn navbar__btn--primary"
>
  Commencer gratuitement
</Link>
          </div>
        </div>

        <button
          className="navbar__toggle"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label="Menu"
        >
          <span className={`navbar__toggle-bar ${isMobileMenuOpen ? 'navbar__toggle-bar--open' : ''}`}></span>
          <span className={`navbar__toggle-bar ${isMobileMenuOpen ? 'navbar__toggle-bar--open' : ''}`}></span>
          <span className={`navbar__toggle-bar ${isMobileMenuOpen ? 'navbar__toggle-bar--open' : ''}`}></span>
        </button>
      </div>
    </nav>
  )
}

export default Navbar