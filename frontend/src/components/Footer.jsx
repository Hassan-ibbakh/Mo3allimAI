import './Footer.css'
import Icon from './Icon'

function Footer() {
  const currentYear = new Date().getFullYear()

  const footerLinks = {
    produit: [
      { label: 'Fonctionnalités', href: '#features' },
      { label: 'Pour les parents', href: '#parents' },
      { label: 'Pour les enseignants', href: '#teachers' },
      
    ],
    ressources: [
      { label: 'Documentation', href: '#' },
      { label: 'Blog pédagogique', href: '#' },
      { label: 'Guide CAN 2025', href: '#' },
      
    ],
    
  }

return (
  <footer className="footer">
    <div className="container">
      
      <div className="footer__main">

        {/* Brand */}
        <div className="footer__brand">
          <div className="footer__logo">
            <span className="footer__logo-icon">م</span>
            <span>Mo3allim<span className="footer__logo-ai">AI</span></span>
          </div>

          <p className="footer__description">
            La plateforme d'apprentissage de l'arabe par thème, propulsée par
            l'intelligence artificielle et dédiée à la valorisation de la culture marocaine.
          </p>

          
        </div>

        {/* Produit */}
        <div className="footer__column">
          <h4 className="footer__column-title">Produit</h4>
          <ul className="footer__links">
            {footerLinks.produit.map((link, index) => (
              <li key={index}>
                <a href={link.href} className="footer__link">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Ressources */}
        <div className="footer__column">
          <h4 className="footer__column-title">Ressources</h4>
          <ul className="footer__links">
            {footerLinks.ressources.map((link, index) => (
              <li key={index}>
                <a href={link.href} className="footer__link">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        

        {/* Newsletter */}
        <div className="footer__newsletter">
          <div className="footer__newsletter-content">
            <h3>Restez informé</h3>
            <p>
              Recevez nos actualités pédagogiques et les nouveautés de la plateforme.
            </p>
          </div>

          <form
            className="footer__newsletter-form"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              placeholder="Votre adresse email"
              aria-label="Votre adresse email"
              className="footer__newsletter-input"
            />
            <button
              type="submit"
              className="footer__newsletter-btn"
            >
              S'inscrire
            </button>
          </form>
        </div>

      </div>

      {/* Bottom */}
      <div className="footer__team">
  <p className="footer__team-title">Équipe Mo3allimAI</p>

  <div className="footer__team-members">
    <span>LATIFI Noura</span>
    <span>LAAFAR Othman</span>
    <span>LASSANA Kouma</span>
  </div>

  <p className="footer__team-supervisor">
    Encadré par <strong>Nabil EL MOUTAWAKIL EL ALAMI</strong>
  </p>

  <a
    href="https://www.uit.ac.ma/"
    target="_blank"
    rel="noopener noreferrer"
    className="footer__partner"
  >
    <img
      src={`${import.meta.env.BASE_URL}images/univ.jpeg`}
      alt="Logo Université Ibn Tofaïl"
      className="footer__partner-logo"
    />
    <span>En partenariat avec l'Université Ibn Tofaïl</span>
  </a>
</div>
      <div className="footer__bottom">
        <p className="footer__copyright">
          © {currentYear} Mo3allimAI. Tous droits réservés.
        </p>

        <ul className="footer__bottom-links">
          <li>
            <a href="#" className="footer__bottom-link">
              Mentions légales
            </a>
          </li>
          <li>
            <a href="#" className="footer__bottom-link">
              Politique de confidentialité
            </a>
          </li>
          <li>
            <a href="#" className="footer__bottom-link">
              CGU
            </a>
          </li>
        </ul>

        <div className="footer__language">
          <Icon name="globe" />
          <span>Français</span>
        </div>
      </div>

    </div>
  </footer>
)
}

export default Footer