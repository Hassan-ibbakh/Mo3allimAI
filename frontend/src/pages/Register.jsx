import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveAccount, startSession, MIN_PASSWORD_LENGTH } from '../utils/account'
import './Register.css'

function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [civility, setCivility] = useState('M')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`)
      return
    }
    setSubmitting(true)
    const account = await saveAccount({ name: name.trim(), email: email.trim(), password, civility })
    setSubmitting(false)
    if (!account) {
      setError("Un compte existe déjà sur cet appareil, avec un profil définitif. Supprimez-le depuis le chatbot (menu du compte) pour pouvoir en créer un nouveau avec un autre profil.")
      return
    }
    startSession()
    navigate('/profile')
  }

  return (
    <div className="register-page">
      <div className="register-card">

        <div className="register-logo">
          <span className="register-logo-icon">م</span>
          <span>
            Mo3allim<span className="register-logo-ai">AI</span>
          </span>
        </div>

        <h1>Créer votre compte</h1>

        <p className="register-subtitle">
          Rejoignez Mo3allimAI et commencez votre apprentissage.
        </p>

        <form className="register-form" onSubmit={handleSubmit}>

          <label>
            Nom complet
            <input
              type="text"
              autoComplete="name"
              placeholder="Votre nom"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>

          <label>
            Civilité
            <select value={civility} onChange={(e) => setCivility(e.target.value)}>
              <option value="M">Monsieur</option>
              <option value="Mme">Madame</option>
            </select>
          </label>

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
              autoComplete="new-password"
              placeholder={`Au moins ${MIN_PASSWORD_LENGTH} caractères`}
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <p className="register-error" role="alert">{error}</p>}

          <button type="submit" className="register-submit" disabled={submitting}>
            {submitting ? 'Création…' : 'Créer mon compte'}
          </button>

        </form>

        <p className="register-login">
          Vous avez déjà un compte ?{' '}
          <Link to="/login">
            Se connecter
          </Link>
        </p>

        <Link to="/" className="register-back">
          ← Retour à l'accueil
        </Link>

      </div>
    </div>
  )
}

export default Register