import { Link } from 'react-router-dom'
import mascot from '../assets/mascots/mascot-mo3allimai.webp'
import Icon, { MoroccoFlag } from './Icon'
import './Hero.css'

const highlights = [
  { value: '6', label: "langues d'explication" },
  { value: '3', label: 'niveaux de difficulté' },
  { value: 'Audio', label: 'lecture des réponses' },
]

function Hero() {
  return (
    <section className="hero" id="hero">
      <div className="hero__background" aria-hidden="true">
        <div className="hero__pattern"></div>
        <div className="hero__gradient"></div>
      </div>

      <div className="hero__container container">
        <div className="hero__content">
          <p className="hero__badge">
            <span className="hero__badge-dot"></span>
            Assistant pédagogique propulsé par l'IA
          </p>

          <h1 className="hero__title">
            Apprendre l'arabe{' '}
            <span className="text-gradient">autrement, grâce à l'IA</span>
          </h1>

          <p className="hero__subtitle">
            Mo3allimAI accompagne apprenants et enseignants avec un assistant
            intelligent, des leçons par thème et des activités adaptées au niveau
            de chacun, au cœur de la culture marocaine.
          </p>

          <div className="hero__cta">
            <Link to="/register" className="hero__btn hero__btn--primary">
              Commencer gratuitement
              <span className="hero__btn-icon" aria-hidden="true">→</span>
            </Link>
            <Link to="/chatbot" className="hero__btn hero__btn--secondary">
              <Icon name="message" />
              Discuter avec Mo3allimAI
            </Link>
          </div>

          <div className="hero__trust">
            <a href="#equipe" className="hero__partner">
              <img
                src={`${import.meta.env.BASE_URL}images/univ.jpeg`}
                alt=""
                className="hero__partner-logo"
                width="40"
                height="40"
              />
              <span>
                <small>En partenariat avec</small>
                <strong>Université Ibn Tofaïl</strong>
              </span>
            </a>
            <p className="hero__morocco">
              <MoroccoFlag className="hero__morocco-flag" />
              Pour les enfants marocains du monde entier
            </p>
          </div>

          <dl className="hero__stats">
            {highlights.map((item) => (
              <div key={item.label} className="hero__stat">
                <dt className="hero__stat-label">{item.label}</dt>
                <dd className="hero__stat-number">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="hero__visual">
          <div className="hero__mascot-wrapper">
            <div className="hero__mascot-glow"></div>
            <div className="hero__mascot-ring"></div>
            <img
              src={mascot}
              alt="Mascotte Mo3allimAI : un lion en tenue marocaine tenant un livre"
              className="hero__mascot"
              width="1024"
              height="1024"
              fetchPriority="high"
            />
          </div>

          <div className="hero__floating-card hero__floating-card--1" aria-hidden="true">
            <span className="hero__floating-icon hero__floating-icon--red"><Icon name="flame" /></span>
            <div>
              <strong>Série de 12 jours</strong>
              <small>Continuez comme ça</small>
            </div>
          </div>

          <div className="hero__floating-card hero__floating-card--2" aria-hidden="true">
            <span className="hero__floating-icon"><Icon name="sparkles" /></span>
            <div>
              <strong>IA adaptative</strong>
              <small>Leçon sur mesure</small>
            </div>
          </div>

          <div className="hero__floating-card hero__floating-card--3" aria-hidden="true">
            <span className="hero__floating-icon hero__floating-icon--gold"><Icon name="trophy" /></span>
            <div>
              <strong>Niveau intermédiaire</strong>
              <small>Objectif atteint</small>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
