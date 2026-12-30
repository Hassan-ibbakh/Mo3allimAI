import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAccount, isSessionActive, logoutAccount, deleteAccount } from '../utils/account'
import './ChatbotPage.css'
import Icon from '../components/Icon'
import AuthLayout from '../components/AuthLayout'

// Adresse du serveur du chatbot (FastAPI). Configurable au build via
// VITE_CHATBOT_URL (voir .env.example) pour ne pas dépendre d'une URL ngrok
// codée en dur.
const CHATBOT_URL = (
  import.meta.env.VITE_CHATBOT_URL || 'https://tattoo-trekker-unworldly.ngrok-free.dev'
).replace(/\/+$/, '')
const CHATBOT_ORIGIN = new URL(CHATBOT_URL).origin

function buildChatbotUrl(profile, name, civility) {
  const params = new URLSearchParams()
  if (profile) params.set('profile', profile)
  if (name) params.set('name', name)
  if (civility) params.set('civility', civility)
  const query = params.toString()
  return `${CHATBOT_URL}/${query ? `?${query}` : ''}`
}

// Vérifie que le serveur du chatbot répond avant de l'afficher : sinon le
// visiteur tomberait sur la page d'erreur de ngrok (en anglais) quand le
// tunnel ou le serveur est éteint.
const HEALTH_TIMEOUT_MS = 10000

function useChatbotStatus(enabled, attempt) {
  const [result, setResult] = useState({ attempt: -1, status: 'checking' })

  useEffect(() => {
    if (!enabled) return undefined
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS)
    fetch(`${CHATBOT_URL}/api/health`, {
      signal: controller.signal,
      // Evite la page d'avertissement que ngrok gratuit sert aux navigateurs
      headers: { 'ngrok-skip-browser-warning': 'true' },
    })
      .then((r) => setResult({ attempt, status: r.ok ? 'ok' : 'down' }))
      // Serveur éteint, tunnel ngrok hors ligne ou délai dépassé. Le résultat
      // d'une tentative remplacée est ignoré (comparaison sur `attempt`).
      .catch(() => setResult({ attempt, status: 'down' }))
      .finally(() => clearTimeout(timer))
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [enabled, attempt])

  // Tant que la vérification de la tentative en cours n'a pas répondu
  return result.attempt === attempt ? result.status : 'checking'
}

function ChatbotPage({ profile }) {
  const navigate = useNavigate()
  const account = getAccount()
  const sessionActive = isSessionActive()
  // On continue automatiquement seulement si on arrive avec un profil deja
  // choisi explicitement (routes /student ou /teacher) ; sinon (route
  // /chatbot "nue"), on demande confirmation avant d'entrer dans le chat.
  const [confirmed, setConfirmed] = useState(Boolean(profile))

  const effectiveProfile = profile || account?.profile
  const [attempt, setAttempt] = useState(0)
  const chatbotStatus = useChatbotStatus(Boolean(account && sessionActive && confirmed), attempt)

  // Le chatbot (charge en iframe, sur un autre domaine) ne peut pas lire le
  // localStorage de cette application React (origines differentes) : le
  // menu hamburger du chatbot demande donc, via postMessage, a CETTE page
  // de gerer la deconnexion / suppression de compte a sa place.
  useEffect(() => {
    function handleMessage(event) {
      // On n'accepte que les messages venant du chatbot lui-même : sans ce
      // contrôle, n'importe quelle autre fenêtre pourrait déclencher une
      // déconnexion ou la suppression du compte.
      if (event.origin !== CHATBOT_ORIGIN) return
      if (!event.data || typeof event.data !== 'object') return
      if (event.data.type === 'mo3allimai:logout') {
        logoutAccount()
        navigate('/login', { replace: true })
      } else if (event.data.type === 'mo3allimai:delete_account') {
        deleteAccount()
        navigate('/register', { replace: true })
      }
    }
    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [navigate])

  // Personne n'est inscrit sur cet appareil, ou la session a ete fermee
  // (deconnexion) : impossible de discuter avec le chatbot tant qu'il n'y a
  // pas eu (re)connexion.
  if (!account || !sessionActive) {
    return (
      <AuthLayout
        title="Un compte est nécessaire"
        subtitle="Pour discuter avec Mo3allimAI, créez un compte gratuit ou connectez-vous si vous en avez déjà un sur cet appareil."
      >
        <div className="auth-actions">
          <Link to="/register" className="auth-submit">
            Créer un compte <Icon name="arrowRight" />
          </Link>
          <Link to="/login" className="auth-secondary">Se connecter</Link>
        </div>
      </AuthLayout>
    )
  }

  // Compte trouve mais confirmation pas encore donnee (arrivee directe sur
  // /chatbot) : on demande de confirmer avant de continuer.
  if (!confirmed) {
    return (
      <AuthLayout
        title={`Bon retour, ${account.name || 'parmi nous'}`}
        subtitle={effectiveProfile === 'teacher'
          ? 'Reprendre la conversation avec votre profil enseignant ?'
          : 'Reprendre la conversation avec votre profil apprenant ?'}
      >
        <div className="auth-actions">
          <button type="button" className="auth-submit" onClick={() => setConfirmed(true)}>
            Continuer <Icon name="arrowRight" />
          </button>
          <button
            type="button"
            className="auth-secondary"
            onClick={() => { logoutAccount(); navigate('/login') }}
          >
            Ce n'est pas moi, me déconnecter
          </button>
        </div>
      </AuthLayout>
    )
  }

  if (chatbotStatus === 'checking') {
    return (
      <div className="chatbot-loading" role="status">
        <span className="chatbot-loading__spinner" aria-hidden="true" />
        Connexion à l'assistant…
      </div>
    )
  }

  if (chatbotStatus === 'down') {
    return (
      <AuthLayout
        title="L'assistant est momentanément indisponible"
        subtitle="Le serveur de Mo3allimAI ne répond pas pour le moment. Réessayez dans quelques instants : votre compte et vos préférences sont conservés."
      >
        <div className="auth-actions">
          <button type="button" className="auth-submit" onClick={() => setAttempt((n) => n + 1)}>
            Réessayer
          </button>
          <Link to="/" className="auth-secondary">Retour à l'accueil</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <iframe
      src={buildChatbotUrl(effectiveProfile, account.name, account.civility)}
      title="Mo3allimAI — assistant de conversation"
      allow="autoplay; clipboard-write"
      className="chatbot-frame"
    />
  )
}

export default ChatbotPage