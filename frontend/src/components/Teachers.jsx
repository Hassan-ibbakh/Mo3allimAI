import './Teachers.css'
import Icon from './Icon'

const STEPS = [
  { time: '5 min', title: 'Découvrir', text: 'Observer la forme des trois lettres et compter leurs points.' },
  { time: '5 min', title: 'Écrire', text: 'Tracer chaque lettre seule, puis attachée à une autre.' },
  { time: '5 min', title: 'S’exercer', text: 'Lire et recopier trois mots qui commencent par ces lettres.' },
]

const WORDS = [
  { ar: 'بَاب', fr: 'porte' },
  { ar: 'تُفَّاح', fr: 'pommes' },
  { ar: 'ثَعْلَب', fr: 'renard' },
]

const BENEFITS = [
  {
    title: 'Des activités de classe structurées',
    text: 'Objectif, déroulé et exercice, avec des variantes selon l’âge et le rythme de vos élèves.',
  },
  {
    title: 'Des exercices écrits en arabe',
    text: 'Vocabulaire, grammaire, phrases à compléter : chaque mot est en écriture arabe, avec sa traduction.',
  },
  {
    title: 'Appuyé sur vos supports de cours',
    text: 'Les réponses s’appuient en priorité sur les guides et livrets pédagogiques chargés dans la plateforme.',
  },
  {
    title: 'Trois niveaux de difficulté',
    text: 'Débutant, intermédiaire ou avancé, pour différencier selon vos groupes.',
  },
]

function Teachers() {
  return (
    <section id="teachers" className="teachers section-padding">
      <div className="container teachers__container">
        <div className="teachers__visual">
          <figure className="teachers__card" aria-label="Exemple d'activité préparée par l'assistant">
            <div className="teachers__card-header">
              <span className="teachers__card-icon"><Icon name="presentation" /></span>
              <div>
                <div className="teachers__card-title">Activité de classe</div>
                <div className="teachers__card-subtitle">Préparée par l'assistant, mode enseignant</div>
              </div>
              <span className="teachers__card-tag">Exemple</span>
            </div>

            <div className="teachers__request">
              <Icon name="message" />
              <p>
                « Une activité de 15 minutes sur les lettres{' '}
                <bdi lang="ar">ب</bdi>, <bdi lang="ar">ت</bdi> et <bdi lang="ar">ث</bdi>{' '}
                pour des débutants. »
              </p>
            </div>

            <ol className="teachers__steps">
              {STEPS.map((s) => (
                <li key={s.title} className="teachers__step">
                  <span className="teachers__step-time">{s.time}</span>
                  <div>
                    <strong>{s.title}</strong>
                    <span>{s.text}</span>
                  </div>
                </li>
              ))}
            </ol>

            <div className="teachers__words">
              {WORDS.map((w) => (
                <div key={w.fr} className="teachers__word">
                  <span className="teachers__word-ar" lang="ar" dir="rtl">{w.ar}</span>
                  <span className="teachers__word-fr">{w.fr}</span>
                </div>
              ))}
            </div>

            <div className="teachers__meta">
              <span>Écrit</span>
              <span>Niveau débutant</span>
              <span><Icon name="volume" /> Lecture audio</span>
            </div>
          </figure>
        </div>

        <div className="teachers__content">
          <span className="eyebrow">Pour les enseignants</span>
          <h2 className="teachers__title">
            Un assistant pour{' '}
            <span className="text-gradient">préparer vos cours d'arabe</span>
          </h2>
          <p className="teachers__description">
            Décrivez ce dont vous avez besoin : Mo3allimAI propose des activités de classe,
            des exercices écrits et des explications prêtes à présenter, toujours en écriture
            arabe avec leur traduction.
          </p>

          <ul className="teachers__list">
            {BENEFITS.map((b) => (
              <li className="teachers__item" key={b.title}>
                <span className="teachers__item-icon">
                  <Icon name="check" strokeWidth={3} />
                </span>
                <div>
                  <strong>{b.title}</strong>
                  <span>{b.text}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Teachers
