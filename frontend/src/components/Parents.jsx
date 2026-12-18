import './Parents.css'
import Icon from './Icon'

function Parents() {
  return (
    <section id="parents" className="parents section-padding">
      <div className="parents__shape parents__shape--1"></div>
      <div className="parents__shape parents__shape--2"></div>
      
      <div className="container parents__container">
        <div className="parents__content">
          <span className="parents__label">Pour les parents</span>
          <h2 className="parents__title">
            Donnez à vos enfants la{' '}
            <span className="text-gradient">passion de l'arabe</span>
          </h2>
          <p className="parents__description">
            Mo3allimAI transforme l'apprentissage de l'arabe en une aventure passionnante 
            pour vos enfants. Grâce à l'intelligence artificielle et à des thèmes captivants 
            comme le sport, la cuisine, la culture marocaine, la musique,etc..., vos enfants apprennent naturellement 
            tout en s'amusant.
            Avec Mo3allimAI, vous pouvez notamment :
          </p>
          
          <ul className="parents__list">
            <li className="parents__item">
              <span className="parents__item-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
              <div>
                <strong>Suivi de progression en temps réel</strong>
                <span>Visualisez les progrès de votre enfant avec des tableaux de bord détaillés</span>
              </div>
            </li>
            <li className="parents__item">
              <span className="parents__item-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
              <div>
                <strong>Création de contenus adaptés à chaque âge</strong>
                <span>Des contenus pédagogiques adaptés au niveau et à l’âge de chaque apprenant.</span>
              </div>
            </li>
            <li className="parents__item">
              <span className="parents__item-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
              <div>
                <strong>Immersion culturelle authentique</strong>
                <span>Découverte du Maroc, de sa culture, de ses traditions et de sa richesse linguistique</span>
              </div>
            </li>
            <li className="parents__item">
              <span className="parents__item-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </span>
              <div>
                <strong>Pratique sécurisée avec l'IA</strong>
                <span>Un environnement d'apprentissage sûr et encadré pour vos enfants</span>
              </div>
            </li>
          </ul>

    
        </div>

        <div className="parents__visual">
          <div className="parents__card">
            <div className="parents__card-header">
              <div className="parents__card-avatar"><Icon name="users" /></div>
              <div>
                <div className="parents__card-name">Tableau de bord parent</div>
                <div className="parents__card-subtitle">Progression de Youssef</div>
              </div>
            </div>
            
            <div className="parents__stats">
              <div className="parents__stat">
                <div className="parents__stat-circle">
                  <svg viewBox="0 0 36 36">
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#e5e7eb" strokeWidth="3" />
                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="url(#gradientGreen)" strokeWidth="3" strokeDasharray="75, 100" />
                    <defs>
                      <linearGradient id="gradientGreen" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#1a5f4a" />
                        <stop offset="100%" stopColor="#2d8b6f" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span>75%</span>
                </div>
                <span className="parents__stat-label">Niveau atteint</span>
              </div>
              
              <div className="parents__progress-list">
                <div className="parents__progress-item">
                  <div className="parents__progress-header">
                    <span>Vocabulaire</span>
                    <span>320 mots</span>
                  </div>
                  <div className="parents__progress-bar">
                    <div className="parents__progress-fill" style={{ width: '80%' }}></div>
                  </div>
                </div>
                <div className="parents__progress-item">
                  <div className="parents__progress-header">
                    <span>Grammaire</span>
                    <span>24 leçons</span>
                  </div>
                  <div className="parents__progress-bar">
                    <div className="parents__progress-fill" style={{ width: '65%' }}></div>
                  </div>
                </div>
                <div className="parents__progress-item">
                  <div className="parents__progress-header">
                    <span>Expression orale</span>
                    <span>18 dialogues</span>
                  </div>
                  <div className="parents__progress-bar">
                    <div className="parents__progress-fill" style={{ width: '70%' }}></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="parents__badge-row">
              <div className="parents__badge">
                <Icon name="trophy" />
                <span>Champion</span>
              </div>
              <div className="parents__badge">
                <Icon name="flame" />
                <span>Série 7j</span>
              </div>
              <div className="parents__badge">
                <Icon name="star" />
                <span>50 leçons</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Parents