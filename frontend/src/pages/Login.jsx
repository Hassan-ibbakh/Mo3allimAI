import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { verifyLogin, startSession } from '../utils/account'
import './Login.css'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const account = await verifyLogin(email, password)
    setSubmitting(false)
    if (!account) {
      setError("Email ou mot de passe incorrect, ou aucun compte trouvé sur cet appareil.")
      return
    }
    startSession()
    // Le profil est definitif une fois choisi : si ce compte en a deja un,
    // on va directement vers son espace verrouille plutot que de repasser
    // par l'ecran de choix (qui se redirigerait de toute facon, mais autant
    // eviter le detour).
    navigate(account.profile ? (account.profile === 'teacher' ? '/teacher' : '/student') : '/profile')
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-logo">
          <span className="login-logo-icon">م</span>
          <span>
            Mo3allim<span className="login-logo-ai">AI</span>
          </span>
        </div>

        <h1>Bienvenue sur Mo3allimAI</h1>

        <p className="login-subtitle">
          Connectez-vous pour continuer votre apprentissage de l'arabe.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Adresse email
            <input
              type="email"
              autoComplete="email"
              placeholder="votre@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Mot de passe
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <p className="login-error" role="alert">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        <p className="login-register">
          Vous n'avez pas encore de compte ?{' '}
          <Link to="/register">
            Créer un compte
          </Link>
        </p>

        <Link to="/" className="login-back">
          ← Retour à l'accueil
        </Link>

      </div>
    </div>
  )
}

export default Login