import { Link } from 'react-router-dom'
import { MoroccoFlag } from './Icon'
import './Footer.css'

const sectionLinks = [
  { label: 'Fonctionnalités', href: '#features' },
  { label: 'Comment ça marche', href: '#comment-ca-marche' },
  { label: 'Pour les parents', href: '#parents' },
  { label: 'Pour les enseignants', href: '#teachers' },
]

const accessLinks = [
  { label: 'Créer un compte', to: '/register' },
  { label: 'Se connecter', to: '/login' },
  { label: 'Discuter avec Mo3allimAI', to: '/chatbot' },
]

const partnerLinks = [
  { label: 'Université Ibn Tofaïl', href: 'https://www.uit.ac.ma/' },
  { label: 'M2N Link Solutions', href: 'https://m2nlinksolutions.com' },
  { label: 'AMIIA', href: 'https://www.amiia.ma/' },
]

const team = ['LATIFI Noura', 'LAAFAR Othman', 'LASSANA Kouma', 'IBBAKH Hassan']

function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="footer">
      <div className="container">
        {/* Appel à l'action */}
        <div className="footer__cta">
          <div>
            <h2 className="footer__cta-title">Prêt à apprendre l'arabe autrement ?</h2>
            <p className="footer__cta-text">
              Créez votre compte gratuitement et commencez à discuter avec Mo3allimAI.
            </p>
          </div>
          <Link to="/register" className="footer__cta-btn">
            Commencer gratuitement
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="footer__main">
          <div className="footer__brand">
            <div className="footer__logo">
              <span className="footer__logo-icon">م</span>
              <span>Mo3allim<span className="footer__logo-ai">AI</span></span>
            </div>
            <p className="footer__description">
              La plateforme d'apprentissage de l'arabe par thème, propulsée par
              l'intelligence artificielle et dédiée à la valorisation de la culture marocaine.
            </p>
            <a
              href="https://www.uit.ac.ma/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer__partner"
            >
              <img
                src={`${import.meta.env.BASE_URL}images/univ.jpeg`}
                alt=""
                className="footer__partner-logo"
                width="36"
                height="36"
              />
              <span>En partenariat avec l'Université Ibn Tofaïl</span>
            </a>
          </div>

          <nav className="footer__column" aria-label="Sections">
            <h3 className="footer__column-title">Plateforme</h3>
            <ul className="footer__links">
              {sectionLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className="footer__link">{link.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer__column" aria-label="Accès">
            <h3 className="footer__column-title">Accès</h3>
            <ul className="footer__links">
              {accessLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="footer__link">{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer__column" aria-label="Partenaires">
            <h3 className="footer__column-title">Partenaires</h3>
            <ul className="footer__links">
              {partnerLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="footer__link">
                    {link.label}
                    <span className="footer__link-external" aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer__team">
          <p>
            <span className="footer__team-label">Conçu par</span>{' '}
            {team.map((name, i) => (
              <span key={name}>
                <strong>{name}</strong>
                {i < team.length - 1 && <span className="footer__team-sep" aria-hidden="true"> · </span>}
              </span>
            ))}
          </p>
          <p>
            <span className="footer__team-label">Encadré par</span>{' '}
            <strong className="footer__team-supervisor">Nabil EL MOUTAWAKIL EL ALAMI</strong>
          </p>
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">© {currentYear} Mo3allimAI. Tous droits réservés.</p>
          <p className="footer__made-in">
            <MoroccoFlag className="footer__flag" />
            Conçu au Maroc
          </p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
