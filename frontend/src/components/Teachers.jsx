import './Teachers.css'
import Icon from './Icon'

function Teachers() {
  return (
    <section id="teachers" className="teachers section-padding">
      <div className="teachers__shape teachers__shape--1"></div>
      <div className="teachers__shape teachers__shape--2"></div>
      
      <div className="container teachers__container">
        <div className="teachers__visual">
          <div className="teachers__card">
            <div className="teachers__card-header">
              <span className="teachers__card-icon"><Icon name="presentation" /></span>
              <div>
                <div className="teachers__card-title">Espace Enseignant</div>
                <div className="teachers__card-subtitle">Gérez vos classes</div>
              </div>
            </div>

            <div className="teachers__class-list">
              <div className="teachers__class-item teachers__class-item--active">
                <div className="teachers__class-color" style={{ background: '#1a5f4a' }}></div>
                <div className="teachers__class-info">
                  <span className="teachers__class-name">Classe 6ème A</span>
                  <span className="teachers__class-count">28 élèves</span>
                </div>
                <span className="teachers__class-progress">85%</span>
              </div>
              <div className="teachers__class-item">
                <div className="teachers__class-color" style={{ background: '#c9a227' }}></div>
                <div className="teachers__class-info">
                  <span className="teachers__class-name">Classe 5ème B</span>
                  <span className="teachers__class-count">24 élèves</span>
                </div>
                <span className="teachers__class-progress">72%</span>
              </div>
              <div className="teachers__class-item">
                <div className="teachers__class-color" style={{ background: '#c41e3a' }}></div>
                <div className="teachers__class-info">
                  <span className="teachers__class-name">Classe 4ème C</span>
                  <span className="teachers__class-count">30 élèves</span>
                </div>
                <span className="teachers__class-progress">68%</span>
              </div>
            </div>

            <div className="teachers__tools">
              <div className="teachers__tool">
                <Icon name="chart" />
                <span>Statistiques</span>
              </div>
              <div className="teachers__tool">
                <Icon name="file" />
                <span>Exercices</span>
              </div>
              <div className="teachers__tool">
                <Icon name="calendar" />
                <span>Planning</span>
              </div>
              <div className="teachers__tool">
                <Icon name="message" />
                <span>Messages</span>
              </div>
            </div>
          </div>
        </div>

        <div className="teachers__content">
          <span className="eyebrow">Pour les enseignants</span>
          <h2 className="teachers__title">
            Des outils puissants pour{' '}
            <span className="text-gradient">enseigner l'arabe</span>
          </h2>
          <p className="teachers__description">
            Mo3allimAI accompagne les enseignants avec des ressources pédagogiques riches,
            des outils de suivi de classe et des contenus thématiques actualisés.
            Préparez vos élèves à la Coupe du Monde 2030 avec des leçons captivantes
            et ancrées dans l'actualité.
          </p>

          <ul className="teachers__list">
            <li className="teachers__item">
              <span className="teachers__item-icon">
                <Icon name="check" strokeWidth={3} />
              </span>
              <div>
                <strong>Tableau de bord de classe</strong>
                <span>Suivez la progression de chaque élève et identifiez les points à renforcer</span>
              </div>
            </li>
            <li className="teachers__item">
              <span className="teachers__item-icon">
                <Icon name="check" strokeWidth={3} />
              </span>
              <div>
                <strong>Ressources pédagogiques prêtes à l'emploi</strong>
                <span>Des leçons structurées, des exercices et des évaluations sur les événements sportifs</span>
              </div>
            </li>
            <li className="teachers__item">
              <span className="teachers__item-icon">
                <Icon name="check" strokeWidth={3} />
              </span>
              <div>
                <strong>Contenus thématiques actualisés</strong>
                <span>Des modules autour du football, de la Coupe du Monde 2030 et des villes hôtes marocaines</span>
              </div>
            </li>
            <li className="teachers__item">
              <span className="teachers__item-icon">
                <Icon name="check" strokeWidth={3} />
              </span>
              <div>
                <strong>Personnalisation par niveau</strong>
                <span>Adaptez les contenus du primaire au lycée selon les besoins de vos classes</span>
              </div>
            </li>
          </ul>

          
        </div>
      </div>
    </section>
  )
}

export default Teachers