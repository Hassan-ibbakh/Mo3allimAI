import './Parents.css'
import Icon from './Icon'

const LANGS = ['FR', 'EN', 'ES', 'IT', 'DE', 'NL']
const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé']
const TOPICS = [
  { label: 'Sport', active: true },
  { label: 'Cuisine', active: true },
  { label: 'Famille & Vie quotidienne' },
  { label: 'Voyage & Tourisme' },
]

const BENEFITS = [
  {
    title: 'Des explications dans votre langue',
    text: 'Français, anglais, espagnol, italien, allemand ou néerlandais : vous suivez ce que votre enfant apprend.',
  },
  {
    title: 'Adapté à son niveau',
    text: 'Débutant, intermédiaire ou avancé : la difficulté et la longueur des réponses s’ajustent.',
  },
  {
    title: 'L’arabe écrit, traduit et lu à voix haute',
    text: 'Chaque mot arabe est accompagné de sa traduction, et chaque réponse peut être écoutée.',
  },
  {
    title: 'Un cadre centré sur l’apprentissage',
    text: 'L’assistant ne traite que l’arabe et la culture marocaine, et décline poliment les autres sujets.',
  },
]

function Parents() {
  return (
    <section id="parents" className="parents section-padding">
      <div className="container parents__container">
        <div className="parents__content">
          <span className="eyebrow">Pour les parents</span>
          <h2 className="parents__title">
            Donnez à vos enfants la{' '}
            <span className="text-gradient">passion de l'arabe</span>
          </h2>
          <p className="parents__description">
            Mo3allimAI rend l'apprentissage de l'arabe plus vivant. L'assistant explique
            dans votre langue, s'adapte au niveau de votre enfant et puise ses exemples
            dans les thèmes qu'il aime : sport, cuisine, voyage, vie quotidienne ou
            culture marocaine.
          </p>

          <ul className="parents__list">
            {BENEFITS.map((b) => (
              <li className="parents__item" key={b.title}>
                <span className="parents__item-icon">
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

        <div className="parents__visual">
          <figure className="parents__card" aria-label="Exemple de profil d'apprentissage">
            <div className="parents__card-header">
              <div className="parents__card-avatar"><Icon name="target" /></div>
              <div>
                <div className="parents__card-name">Profil d'apprentissage</div>
                <div className="parents__card-subtitle">Réglé en une minute, modifiable à tout moment</div>
              </div>
              <span className="parents__card-tag">Exemple</span>
            </div>

            <div className="parents__pref">
              <span className="parents__pref-label">Langue des explications</span>
              <div className="parents__langs">
                {LANGS.map((c, i) => (
                  <span key={c} className={`parents__lang${i === 0 ? ' is-active' : ''}`}>{c}</span>
                ))}
              </div>
            </div>

            <div className="parents__pref">
              <span className="parents__pref-label">Niveau</span>
              <div className="parents__levels">
                {LEVELS.map((l, i) => (
                  <span key={l} className={`parents__level${i === 0 ? ' is-active' : ''}`}>
                    <span className="parents__level-dots" aria-hidden="true">
                      {[0, 1, 2].map((d) => <span key={d} className={d <= i ? 'on' : ''} />)}
                    </span>
                    {l}
                  </span>
                ))}
              </div>
            </div>

            <div className="parents__pref">
              <span className="parents__pref-label">Centres d'intérêt</span>
              <div className="parents__topics">
                {TOPICS.map((t) => (
                  <span key={t.label} className={`parents__topic${t.active ? ' is-active' : ''}`}>
                    {t.active && <Icon name="check" strokeWidth={3} />}
                    {t.label}
                  </span>
                ))}
              </div>
            </div>

            <figcaption className="parents__example">
              <span className="parents__example-label">
                <Icon name="sparkles" /> Vocabulaire adapté au thème Sport
              </span>
              <div className="parents__words">
                <p><span className="parents__ar" lang="ar" dir="rtl">كُرَةُ القَدَمِ</span> = le football</p>
                <p><span className="parents__ar" lang="ar" dir="rtl">مَلْعَب</span> = le stade</p>
              </div>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

export default Parents
