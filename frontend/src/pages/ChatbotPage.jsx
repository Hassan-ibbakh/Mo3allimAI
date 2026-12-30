import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAccount, isSessionActive, logoutAccount, deleteAccount } from '../utils/account'
import './ChatbotPage.css'
import Icon from '../components/Icon'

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

function ChatbotPage({ profile }) {
  const navigate = useNavigate()
  const account = getAccount()
  const sessionActive = isSessionActive()
  // On continue automatiquement seulement si on arrive avec un profil deja
  // choisi explicitement (routes /student ou /teacher) ; sinon (route
  // /chatbot "nue"), on demande confirmation avant d'entrer dans le chat.
  const [confirmed, setConfirmed] = useState(Boolean(profile))

  const effectiveProfile = profile || account?.profile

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
      <div className="chatbot-gate">
        <div className="chatbot-gate-card">
          <div className="chatbot-gate-icon"><Icon name="lock" /></div>
          <h1>Inscription requise</h1>
          <p>
            Pour discuter avec Mo3allimAI, inscrivez-vous d'abord (ou connectez-vous
            si vous avez déjà un compte sur cet appareil).
          </p>
          <div className="chatbot-gate-actions">
            <Link to="/register" className="chatbot-gate-btn chatbot-gate-btn--primary">
              S'inscrire
            </Link>
            <Link to="/login" className="chatbot-gate-btn chatbot-gate-btn--secondary">
              Se connecter
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Compte trouve mais confirmation pas encore donnee (arrivee directe sur
  // /chatbot) : on demande de confirmer avant de continuer.
  if (!confirmed) {
    return (
      <div className="chatbot-gate">
        <div className="chatbot-gate-card">
          <div className="chatbot-gate-icon"><Icon name="userCheck" /></div>
          <h1>Bon retour, {account.name || 'parmi nous'} !</h1>
          <p>
            {effectiveProfile === 'teacher'
              ? 'Continuer en tant qu\'enseignant ?'
              : 'Continuer en tant qu\'apprenant ?'}
          </p>
          <div className="chatbot-gate-actions">
            <button
              type="button"
              className="chatbot-gate-btn chatbot-gate-btn--primary"
              onClick={() => setConfirmed(true)}
            >
              Continuer en tant que {account.name || 'moi'}
            </button>
          </div>
          <button
            type="button"
            className="chatbot-gate-link"
            onClick={() => { logoutAccount(); navigate('/login') }}
          >
            Ce n'est pas moi / se déconnecter
          </button>
        </div>
      </div>
    )
  }

  return (
    <iframe
      src={buildChatbotUrl(effectiveProfile, account.name, account.civility)}
      title="Mo3allimAI — assistant de conversation"
      allow="autoplay; clipboard-write"
      style={{
        width: "100%",
        height: "100vh",
        border: "none",
      }}
    />
  )
}

export default ChatbotPage