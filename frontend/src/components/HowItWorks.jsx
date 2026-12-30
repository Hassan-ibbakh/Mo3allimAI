import { Link } from 'react-router-dom'
import Icon from './Icon'
import './HowItWorks.css'

const steps = [
  {
    icon: 'userCheck',
    title: 'Créez votre compte',
    text: "Inscrivez-vous gratuitement, puis choisissez votre profil : apprenant ou enseignant.",
  },
  {
    icon: 'message',
    title: 'Discutez avec Mo3allimAI',
    text: 'Posez vos questions, demandez une explication ou un exercice, et écoutez les réponses à voix haute.',
  },
  {
    icon: 'target',
    title: 'Progressez à votre rythme',
    text: "Les réponses s'adaptent à votre niveau, à votre langue et à vos centres d'intérêt.",
  },
]

function HowItWorks() {
  return (
    <section id="comment-ca-marche" className="how section-padding">
      <div className="container">
        <div className="how__header">
          <span className="how__label">Comment ça marche</span>
          <h2 className="how__title">
            Trois étapes pour <span className="text-gradient">commencer</span>
          </h2>
        </div>

        <ol className="how__steps">
          {steps.map((step, index) => (
            <li key={step.title} className="how__step">
              <div className="how__step-top">
                <span className="how__step-icon"><Icon name={step.icon} /></span>
                <span className="how__step-number">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="how__step-title">{step.title}</h3>
              <p className="how__step-text">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="how__cta">
          <Link to="/register" className="how__btn">
            Créer mon compte
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
