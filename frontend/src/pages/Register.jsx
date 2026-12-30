import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveAccount, startSession, MIN_PASSWORD_LENGTH } from '../utils/account'
import AuthLayout, { AuthField, PasswordField } from '../components/AuthLayout'
import Icon from '../components/Icon'

function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [civility, setCivility] = useState('M')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const passwordOk = password.length >= MIN_PASSWORD_LENGTH

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!passwordOk) {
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
    <AuthLayout
      title="Créer votre compte"
      subtitle="Gratuit, en moins d'une minute. Vous choisirez ensuite votre profil."
      footer={<>Déjà inscrit ? <Link to="/login">Se connecter</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <span className="auth-field__label" id="civility-label">Civilité</span>
          <div className="auth-segmented" role="radiogroup" aria-labelledby="civility-label">
            {[['M', 'Monsieur'], ['Mme', 'Madame']].map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="civility"
                  value={value}
                  checked={civility === value}
                  onChange={() => setCivility(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <AuthField label="Nom complet" icon="user">
          <input
            type="text"
            autoComplete="name"
            placeholder="Prénom et nom"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </AuthField>

        <AuthField label="Adresse email" icon="mail">
          <input
            type="email"
            autoComplete="email"
            placeholder="vous@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </AuthField>

        <PasswordField
          label="Mot de passe"
          autoComplete="new-password"
          placeholder={`Au moins ${MIN_PASSWORD_LENGTH} caractères`}
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-describedby="password-hint"
          required
          hint={
            <span
              id="password-hint"
              className={`auth-field__hint${passwordOk ? ' auth-field__hint--ok' : ''}`}
            >
              {passwordOk && <Icon name="check" />}
              {MIN_PASSWORD_LENGTH} caractères minimum
            </span>
          }
        />

        {error && <p className="auth-error" role="alert">{error}</p>}

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? 'Création…' : <>Créer mon compte <Icon name="arrowRight" /></>}
        </button>
      </form>
    </AuthLayout>
  )
}

export default Register
