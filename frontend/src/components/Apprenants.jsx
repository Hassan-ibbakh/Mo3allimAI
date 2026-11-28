import './Apprenants.css'

const learnerFeatures = [
  {
    icon: '🎯',
    title: 'Défis & Missions',
    description: 'Chaque leçon est un défi à relever. Gagne des points, débloque des niveaux et deviens un champion de l\'arabe !',
    color: 'green',
    badge: 'Nouveau'
  },
  {
    icon: '🏆',
    title: 'Badges & Récompenses',
    description: 'Collectionne des badges uniques : Champion du Zellige, Maître du Darija, Explorateur du Sahara...',
    color: 'gold',
    badge: null
  },
  {
    icon: '🔥',
    title: 'Séries & Streaks',
    description: 'Maintiens ta série de jours consécutifs d\'apprentissage. Combien de jours pourras-tu tenir ?',
    color: 'red',
    badge: 'Populaire'
  },
  {
    icon: '⚽',
    title: 'Football & Culture',
    description: 'Apprends l\'arabe à travers tes passions : CAN 2025, Coupe du Monde 2030, gastronomie, musique et traditions marocaines.',
    color: 'green',
    badge: null
  },
  {
    icon: '🤖',
    title: 'Assistant IA Personnel',
    description: 'Pose toutes tes questions à Mo3allimAI. Il t\'explique, te corrige et t\'encourage 24h/24.',
    color: 'gold',
    badge: 'IA'
  },
  {
    icon: '📈',
    title: 'Niveaux A1 → C2',
    description: 'Progresse à ton rythme du débutant à l\'expert. Chaque niveau débloque de nouveaux défis et récompenses.',
    color: 'green',
    badge: null
  }
]

const floatingElements = [
  { emoji: '🏅', style: { top: '10%', left: '5%', animationDelay: '0s' } },
  { emoji: '⭐', style: { top: '20%', right: '8%', animationDelay: '1s' } },
  { emoji: '🎉', style: { bottom: '20%', left: '8%', animationDelay: '2s' } },
  { emoji: '💎', style: { bottom: '15%', right: '5%', animationDelay: '0.5s' } },
  { emoji: '🌟', style: { top: '50%', left: '3%', animationDelay: '1.5s' } },
  { emoji: '🎮', style: { top: '60%', right: '3%', animationDelay: '2.5s' } },
]

function Apprenants() {
  return (
    <section id="apprenants" className="apprenants section-padding">
      {/* Floating decorative elements */}
      <div className="apprenants__floating">
        {floatingElements.map((el, i) => (
          <span
            key={i}
            className="apprenants__floating-emoji animate-float"
            style={el.style}
          >
            {el.emoji}
          </span>
        ))}
      </div>

      {/* Decorative shapes */}
      <div className="float-shape float-shape--green apprenants__shape apprenants__shape--1"></div>
      <div className="float-shape float-shape--gold apprenants__shape apprenants__shape--2"></div>
      <div className="float-shape float-shape--red apprenants__shape apprenants__shape--3"></div>

      <div className="container apprenants__container">
        <div className="apprenants__header">
          <span className="apprenants__label">Pour les apprenants</span>
          <h2 className="apprenants__title">
            L'apprentissage devient un{' '}
            <span className="text-gradient-gold">jeu passionnant</span>
          </h2>
          <p className="apprenants__description">
            Avec Mo3allimAI, apprendre l'arabe n'est plus une corvée. C'est une aventure 
            où chaque leçon est une victoire, chaque mot appris une récompense, et chaque 
            jour une nouvelle opportunité de briller !
          </p>
        </div>

        <div className="apprenants__grid">
          {learnerFeatures.map((feature, index) => (
            <div
              key={index}
              className={`apprenants__card apprenants__card--${feature.color}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              {feature.badge && (
                <span className={`apprenants__card-badge apprenants__card-badge--${feature.color}`}>
                  {feature.badge}
                </span>
              )}
              <div className="apprenants__card-icon">{feature.icon}</div>
              <h3 className="apprenants__card-title">{feature.title}</h3>
              <p className="apprenants__card-description">{feature.description}</p>
            </div>
          ))}
        </div>

        {/* Progress preview */}
        <div className="apprenants__preview">
          <div className="apprenants__preview-card">
            <div className="apprenants__preview-header">
              <span className="apprenants__preview-avatar">👦</span>
              <div>
                <div className="apprenants__preview-name">Ton parcours</div>
                <div className="apprenants__preview-level">Niveau : Explorateur 🌟</div>
              </div>
              <div className="apprenants__preview-streak">
                <span>🔥</span>
                <span>12 jours</span>
              </div>
            </div>
            <div className="apprenants__preview-progress">
              <div className="apprenants__preview-bar">
                <div className="apprenants__preview-fill" style={{ width: '68%' }}></div>
              </div>
              <span>68% vers le niveau suivant</span>
            </div>
            <div className="apprenants__preview-badges">
              <span className="apprenants__preview-badge">🏅</span>
              <span className="apprenants__preview-badge">⭐</span>
              <span className="apprenants__preview-badge">🎯</span>
              <span className="apprenants__preview-badge apprenants__preview-badge--locked">🔒</span>
              <span className="apprenants__preview-badge apprenants__preview-badge--locked">🔒</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Apprenants