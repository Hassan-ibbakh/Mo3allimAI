import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAccount, isSessionActive, setAccountProfile } from '../utils/account'
import AuthLayout from '../components/AuthLayout'
import Icon from '../components/Icon'

const choices = [
  {
    profile: 'learner',
    path: '/student',
    icon: 'graduation',
    title: 'Apprenant',
    text: "Apprendre l'arabe à votre rythme, avec des explications et des exercices adaptés.",
  },
  {
    profile: 'teacher',
    path: '/teacher',
    icon: 'presentation',
    title: 'Enseignant',
    text: 'Préparer vos cours et trouver des activités et des supports pour vos élèves.',
    variant: 'gold',
  },
]

function ProfileChoice() {
  const navigate = useNavigate()
  const account = getAccount()

  // Le profil est definitif une fois choisi pour un compte. Si on arrive
  // ici (ex: bouton "precedent" du navigateur) alors qu'un profil est deja
  // enregistre, on ne doit jamais laisser reafficher l'ecran de choix : on
  // renvoie directement vers l'espace deja verrouille. `replace: true` evite
  // d'empiler une nouvelle entree d'historique, donc un nouveau clic sur
  // "precedent" ne repassera pas non plus par cet ecran. De meme, sans
  // compte ou sans session active (ex: apres une deconnexion), on renvoie
  // vers la connexion plutot que d'afficher un choix de profil dans le vide.
  useEffect(() => {
    const current = getAccount()
    if (!current || !isSessionActive()) {
      navigate('/login', { replace: true })
    } else if (current.profile) {
      navigate(current.profile === 'teacher' ? '/teacher' : '/student', { replace: true })
    }
  }, [navigate])

  function choose(profile, path) {
    setAccountProfile(profile)
    navigate(path, { replace: true })
  }

  const firstName = account?.name ? account.name.split(' ')[0] : ''

  return (
    <AuthLayout
      title={firstName ? `Bienvenue, ${firstName}` : 'Bienvenue'}
      subtitle="Comment souhaitez-vous utiliser Mo3allimAI ? L'assistant adaptera ses réponses à votre profil."
    >
      <div className="auth-choices">
        {choices.map((c) => (
          <button
            key={c.profile}
            type="button"
            className={`auth-choice${c.variant ? ` auth-choice--${c.variant}` : ''}`}
            onClick={() => choose(c.profile, c.path)}
          >
            <span className="auth-choice__icon"><Icon name={c.icon} /></span>
            <span>
              <span className="auth-choice__title">{c.title}</span>
              <span className="auth-choice__text">{c.text}</span>
            </span>
            <span className="auth-choice__arrow"><Icon name="arrowRight" /></span>
          </button>
        ))}
      </div>

      <p className="auth-note">
        <Icon name="lock" />
        Ce choix est définitif pour ce compte : il garde vos préférences et votre historique cohérents.
      </p>
    </AuthLayout>
  )
}

export default ProfileChoice
