import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { verifyLogin, startSession } from '../utils/account'
import AuthLayout, { AuthField, PasswordField } from '../components/AuthLayout'
import Icon from '../components/Icon'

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
    <AuthLayout
      title="Bon retour parmi nous"
      subtitle="Connectez-vous pour reprendre votre apprentissage de l'arabe."
      footer={<>Pas encore de compte ? <Link to="/register">Créer un compte</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <AuthField label="Adresse email" icon="mail">
          <input
            type="email"
            autoComplete="email"
            placeholder="vous@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? 'true' : undefined}
            required
          />
        </AuthField>

        <PasswordField
          label="Mot de passe"
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          required
        />

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Connexion…' : <>Se connecter <Icon name="arrowRight" /></>}
        </button>
      </form>
    </AuthLayout>
  )
}

export default Login
