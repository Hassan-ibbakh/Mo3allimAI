import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon'
import mascot from '../assets/mascots/mascot-mo3allimai.webp'
import './AuthLayout.css'

const univLogo = `${import.meta.env.BASE_URL}images/univ.jpeg`

const highlights = [
  { icon: 'bot', text: 'Un assistant IA qui explique, corrige et propose des exercices' },
  { icon: 'globe', text: 'Des explications dans 6 langues, à votre niveau' },
  { icon: 'volume', text: 'Chaque réponse peut être écoutée à voix haute' },
]

// Mise en page commune aux écrans de compte (connexion, inscription, choix
// du profil) : panneau de marque à gauche, contenu à droite. Sous 960 px,
// le panneau disparaît et seul le contenu reste, avec le logo au-dessus.
function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <aside className="auth__aside" aria-hidden="true">
        <Link to="/" className="auth__brand" tabIndex={-1}>
          <span className="auth__brand-icon">م</span>
          <span>Mo3allim<span className="auth__brand-ai">AI</span></span>
        </Link>

        <div className="auth__aside-body">
          <img src={mascot} alt="" className="auth__mascot" width="220" height="220" />
          <h2 className="auth__aside-title">
            Apprendre l'arabe <span>autrement</span>, grâce à l'IA
          </h2>
          <ul className="auth__highlights">
            {highlights.map((h) => (
              <li key={h.icon}>
                <span className="auth__highlight-icon"><Icon name={h.icon} /></span>
                {h.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="auth__partner">
          <img src={univLogo} alt="" width="36" height="36" />
          <span>En partenariat avec <strong>l'Université Ibn Tofaïl</strong></span>
        </div>
      </aside>

      <main className="auth__main">
        <div className="auth__topbar">
          <Link to="/" className="auth__brand auth__brand--compact">
            <span className="auth__brand-icon">م</span>
            <span>Mo3allim<span className="auth__brand-ai">AI</span></span>
          </Link>
          <Link to="/" className="auth__back">
            <Icon name="arrowLeft" /> Accueil
          </Link>
        </div>

        <div className="auth__panel">
          <h1 className="auth__title">{title}</h1>
          {subtitle && <p className="auth__subtitle">{subtitle}</p>}
          {children}
          {footer && <p className="auth__footer">{footer}</p>}
        </div>
      </main>
    </div>
  )
}

// Champ de formulaire avec icône à gauche
export function AuthField({ label, icon, hint, children }) {
  return (
    <label className="auth-field">
      <span className="auth-field__label">{label}</span>
      <span className="auth-field__control">
        {icon && <span className="auth-field__icon"><Icon name={icon} /></span>}
        {children}
      </span>
      {hint}
    </label>
  )
}

// Champ mot de passe avec bouton afficher / masquer
export function PasswordField({ label, hint, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  return (
    <AuthField label={label} icon="lock" hint={hint}>
      <input {...inputProps} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="auth-field__toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        aria-pressed={visible}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} />
      </button>
    </AuthField>
  )
}

export default AuthLayout
