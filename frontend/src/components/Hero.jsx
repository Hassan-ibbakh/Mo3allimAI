import './Hero.css'
import mascot from '../assets/mascots/mascot-mo3allimai.webp'
import { Link } from 'react-router-dom'
import Icon, { MoroccoFlag } from './Icon'

function Hero() {
  return (
    <section className="hero" id="hero">
      <div className="hero__background">
        <div className="hero__pattern"></div>
        <div className="hero__gradient"></div>
      </div>

      <div className="hero__container container">

        {/* LEFT — CONTENT */}
        <div className="hero__content">

          <div className="hero__badge">
            <span className="hero__badge-dot"></span>
            Propulsé par l'Intelligence Artificielle
          </div>

          <h1 className="hero__title">
            Mo3allimAI
            <br />
            <span className="text-gradient">
              Apprendre l’arabe autrement grâce à l’IA
            </span>
          </h1>

          <p className="hero__subtitle">
            Mo3allimAI révolutionne l’apprentissage de la langue arabe grâce à l’Intelligence Artificielle, en proposant des contenus personnalisés, des activités interactives et un assistant IA adapté aux besoins des apprenants et des enseignants.
          </p>

          {/* BUTTONS */}
          <div className="hero__cta">
            <Link
  to="/register"
  className="hero__btn hero__btn--primary"
>
  Essayer gratuitement
  <span className="hero__btn-icon">→</span>
</Link>

            <button
  className="hero__btn hero__btn--secondary"
  onClick={() => {
    document.getElementById('features')?.scrollIntoView({
      behavior: 'smooth'
    })
  }}
>
  Voir les fonctionnalités
  <span className="hero__btn-icon">→</span>
</button>
          </div>
<div className="hero__chatbot-cta">
  <Link
    to="/chatbot"
    className="hero__btn hero__btn--secondary"
  >
    Discuter avec Mo3allimAI
    <span className="hero__btn-icon">→</span>
  </Link>
</div>

{/* GUIDE */}
<div className="hero__guide">

  <div className="hero__guide-title">
    Comment ça marche
  </div>

  <div className="hero__guide-step">
    <span className="hero__guide-step-icon">1</span>
    <span>Choisis ton profil (apprenant ou enseignant) à l'ouverture du chat</span>
  </div>

  <div className="hero__guide-step">
    <span className="hero__guide-step-icon">2</span>
    <span>Discute avec Mo3allimAI, ton assistant IA</span>
  </div>

  <div className="hero__guide-step">
    <span className="hero__guide-step-icon">3</span>
    <span>Progresse à ton rythme, avec des contenus adaptés</span>
  </div>

</div>

          {/* MOROCCAN MESSAGE */}
          <div className="hero__morocco">
            <MoroccoFlag className="hero__morocco-flag" />
            <span>Pour les enfants marocains du monde entier</span>
          </div>

          {/* PARTENAIRE */}
          <a href="#equipe" className="hero__partner">
            <img
              src={`${import.meta.env.BASE_URL}images/univ.jpeg`}
              alt="Logo Université Ibn Tofaïl"
              className="hero__partner-logo"
            />
            <span>
              <small>En partenariat avec</small>
              <strong>Université Ibn Tofaïl</strong>
            </span>
          </a>

          {/* STATS */}
          <div className="hero__stats">

            <div className="hero__stat">
              <span className="hero__stat-number">15 000+</span>
              <span className="hero__stat-label">Élèves actifs</span>
            </div>

            <div className="hero__stat-divider"></div>

            <div className="hero__stat">
              <span className="hero__stat-number">98%</span>
              <span className="hero__stat-label">Satisfaction parents</span>
            </div>

            <div className="hero__stat-divider"></div>

            <div className="hero__stat">
              <span className="hero__stat-number">50+</span>
              <span className="hero__stat-label">Pays couverts</span>
            </div>

          </div>

        </div>

        {/* RIGHT — MASCOT */}
        <div className="hero__visual">

          <div className="hero__mascot-wrapper">

            <div className="hero__mascot-glow"></div>

            <div className="hero__mascot-ring"></div>

            <img
  src={mascot}
  alt="Mascotte Mo3allimAI"
  className="hero__mascot"
/>

          </div>

          {/* FLOATING CARDS */}
          <div className="hero__floating-card hero__floating-card--1">
            <span className="hero__floating-icon hero__floating-icon--red"><Icon name="flame" /></span>
            <div>
              <strong>Série de 12 jours !</strong>
              <small>Continue comme ça</small>
            </div>
          </div>

          <div className="hero__floating-card hero__floating-card--2">
            <span className="hero__floating-icon"><Icon name="sparkles" /></span>
            <div>
              <strong>IA adaptative</strong>
              <small>Leçon sur mesure</small>
            </div>
          </div>

          <div className="hero__floating-card hero__floating-card--3">
            <span className="hero__floating-icon hero__floating-icon--gold"><Icon name="trophy" /></span>
            <div>
              <strong>Niveau B1 atteint</strong>
              <small>Félicitations !</small>
            </div>
          </div>

        </div>

      </div>
    </section>
  )
}

export default Hero