import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAccount, isSessionActive, setAccountProfile } from '../utils/account'
import './ProfileChoice.css'
import Icon from '../components/Icon'

function ProfileChoice() {
  const navigate = useNavigate()

  // Le profil est definitif une fois choisi pour un compte. Si on arrive
  // ici (ex: bouton "precedent" du navigateur) alors qu'un profil est deja
  // enregistre, on ne doit jamais laisser reafficher l'ecran de choix : on
  // renvoie directement vers l'espace deja verrouille. `replace: true` evite
  // d'empiler une nouvelle entree d'historique, donc un nouveau clic sur
  // "precedent" ne repassera pas non plus par cet ecran. De meme, sans
  // compte ou sans session active (ex: apres une deconnexion), on renvoie
  // vers la connexion plutot que d'afficher un choix de profil dans le vide.
  useEffect(() => {
    const account = getAccount()
    if (!account || !isSessionActive()) {
      navigate('/login', { replace: true })
    } else if (account.profile) {
      navigate(account.profile === 'teacher' ? '/teacher' : '/student', { replace: true })
    }
  }, [navigate])

  function choose(profile, path) {
    setAccountProfile(profile)
    navigate(path, { replace: true })
  }

  return (
    <div className="profile-page">
      <div className="profile-container">

        <div className="profile-logo">
          <span className="profile-logo-icon">م</span>
          <span>
            Mo3allim<span>AI</span>
          </span>
        </div>

        <h1>Comment souhaitez-vous utiliser Mo3allimAI ?</h1>

        <p className="profile-subtitle">
          Choisissez votre profil pour accéder à une expérience adaptée à vos besoins.
        </p>

        <div className="profile-cards">

          <button
            type="button"
            className="profile-card"
            onClick={() => choose('learner', '/student')}
          >
            <div className="profile-icon"><Icon name="graduation" /></div>

            <h2>Apprenant</h2>

            <p>
              Apprenez l'arabe à votre rythme avec des leçons personnalisées,
              des exercices et votre assistant IA.
            </p>

            <span className="profile-action">
              Continuer comme apprenant →
            </span>
          </button>

          <button
            type="button"
            className="profile-card profile-card--teacher"
            onClick={() => choose('teacher', '/teacher')}
          >
            <div className="profile-icon"><Icon name="presentation" /></div>

            <h2>Enseignant</h2>

            <p>
              Gérez vos classes, suivez la progression de vos élèves et
              utilisez des ressources pédagogiques adaptées.
            </p>

            <span className="profile-action">
              Continuer comme enseignant →
            </span>
          </button>

        </div>

        <Link to="/" className="profile-back">
          ← Retour à l'accueil
        </Link>

      </div>
    </div>
  )
}

export default ProfileChoice