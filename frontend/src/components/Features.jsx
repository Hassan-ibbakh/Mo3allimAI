import './Features.css'
import Icon from './Icon'

const features = [
  {
    icon: 'bot',
    title: 'Chatbot Mo3allimAI',
    description: 'Un assistant IA interactif qui répond à vos questions, explique la langue arabe et vous accompagne dans votre apprentissage de manière personnalisée.',
    gradient: 'green'
  },
  {
    icon: 'book',
    title: 'Leçons par Thème',
    description: 'Des modules thématiques immersifs autour de la culture marocaine : football, gastronomie, traditions, patrimoine et événements sportifs.',
    gradient: 'gold'
  },
  {
    icon: 'target',
    title: 'Apprentissage Personnalisé',
    description: 'Des parcours adaptés à votre âge, votre niveau et vos centres d\'intérêt. Chaque leçon est conçue sur mesure pour maximiser votre progression.',
    gradient: 'red'
  },
  {
    icon: 'mic',
    title: 'Pratique Orale Interactive',
    description: 'Exercez votre prononciation avec des dialogues immersifs, des conversations simulées et des retours instantanés sur votre expression orale.',
    gradient: 'green'
  },
  {
    icon: 'trophy',
    title: 'Événements Sportifs',
    description: 'Apprenez l\'arabe en direct pendant la CAN 2025 et la Coupe du Monde 2030. Des contenus actualisés en temps réel pour une immersion totale.',
    gradient: 'gold'
  },
  {
    icon: 'palette',
    title: 'Culture Marocaine',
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