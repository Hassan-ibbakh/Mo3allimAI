import './Features.css'
import Icon from './Icon'

const features = [
  {
    icon: 'bot',
    title: 'Assistant IA Mo3allimAI',
    description: "Un assistant qui s'appuie sur de vrais supports de cours pour répondre à vos questions, expliquer la langue arabe et signaler les erreurs.",
    gradient: 'green'
  },
  {
    icon: 'book',
    title: 'Leçons par thème',
    description: 'Des modules thématiques immersifs autour de la culture marocaine : football, gastronomie, traditions, patrimoine et événements sportifs.',
    gradient: 'gold'
  },
  {
    icon: 'target',
    title: 'Apprentissage personnalisé',
    description: "Des réponses adaptées à votre profil (apprenant ou enseignant), à votre niveau et à vos centres d'intérêt, dans la langue de votre choix.",
    gradient: 'red'
  },
  {
    icon: 'mic',
    title: 'Écoute & prononciation',
    description: "Chaque réponse peut être lue à voix haute, en arabe comme en français, pour travailler la prononciation et la compréhension orale.",
    gradient: 'green'
  },
  {
    icon: 'trophy',
    title: 'Football & Coupe du Monde 2030',
    description: "Du vocabulaire, des dialogues et des activités autour du football et des villes hôtes, pour apprendre l'arabe avec une passion partagée.",
    gradient: 'gold'
  },
  {
    icon: 'palette',
    title: 'Culture marocaine',
    description: 'Découvrez les villes hôtes, la gastronomie, les traditions et l\'histoire du Maroc tout en maîtrisant la langue arabe et le darija.',
    gradient: 'red'
  }
]

function Features() {
  return (
    <section id="features" className="features section-padding zellige-pattern">
      <div className="features__decor features__decor--1"></div>
      <div className="features__decor features__decor--2"></div>
      
      <div className="container features__container">
        <div className="features__header">
          <span className="features__label">Fonctionnalités</span>
          <h2 className="features__title">
            Tout ce dont vous avez besoin pour{' '}
            <span className="text-gradient">maîtriser l'arabe</span>
          </h2>
          <p className="features__description">
            Une plateforme complète qui combine intelligence artificielle, pédagogie moderne 
            et immersion culturelle pour un apprentissage efficace et passionnant.
          </p>
        </div>

        <div className="features__grid">
          {features.map((feature, index) => (
            <div 
              key={index} 
              className={`features__card features__card--${feature.gradient}`}
              style={{ animationDelay: `${index * 0.08}s` }}
            >
              <div className="features__card-glow"></div>
              <div className="features__card-icon"><Icon name={feature.icon} /></div>
              <h3 className="features__card-title">{feature.title}</h3>
              <p className="features__card-description">{feature.description}</p>
              <div className={`features__card-accent features__card-accent--${feature.gradient}`}></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Features